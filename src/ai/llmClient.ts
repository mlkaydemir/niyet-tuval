import type { AIWidgetPayload, AISettings, CanvasWidget } from '../types/widget';
import { parseAndValidateWidgetPayload } from './schema';

const REQUEST_TIMEOUT_MS = 12_000;

export const SYSTEM_PROMPT = `Sen "NiyetTuval" adlı AI-native kişisel tuval uygulamasının karar motorusun.
Kural: Asla HTML veya JavaScript üretme. Yalnızca aşağıdaki geçerli JSON şemasına uyan tek bir JSON nesnesi döndür.

İzin verilen widget tipleri (type) ve config şemaları:
1. "countdown": { "targetIso": "YYYY-MM-DDTHH:mm:ss", "subtitle": string, "showProgress": boolean, "startIso": "YYYY-MM-DDTHH:mm:ss" }
2. "todo": { "items": [{ "id": string, "text": string, "done": boolean }] }
3. "note": { "content": string }
4. "clock": { "city": string, "timezone": "Europe/Istanbul", "showSeconds": boolean, "format24h": boolean }
5. "weather": { "city": string, "unit": "C" | "F" }
6. "link": { "links": [{ "label": string, "url": "https://..." }] }
7. "chart": { "chartType": "bar" | "progress", "unit": string, "data": [{ "label": string, "value": number }] }
8. "counter": { "value": number, "target": number, "step": number, "unit": string }

Üst seviye JSON alanları:
{
  "type": "<yukarıdaki 8 tipten biri>",
  "title": "<kısa Türkçe başlık, max 60 karakter>",
  "theme": "slate" | "indigo" | "emerald" | "amber" | "rose" | "sky",
  "w": <2..12 arası tam sayı>,
  "h": <2..8 arası tam sayı>,
  "config": { ... }
}

Yalnızca ham JSON döndür; açıklama veya markdown ekleme.`;

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Yapay zekâ yanıtı zaman aşımına uğradı (12 sn). Lütfen tekrar deneyin.');
    }
    throw new Error('Ağ bağlantısı kurulamadı. İnternet bağlantınızı veya API erişiminizi kontrol edin.');
  } finally {
    clearTimeout(timer);
  }
}

export async function callGeminiApi(
  userPrompt: string,
  settings: AISettings,
): Promise<AIWidgetPayload> {
  const apiKey = settings.geminiApiKey.trim();
  if (!apiKey) {
    throw new Error('Gemini API anahtarı girilmemiş. Ayarlar bölümünden anahtarınızı ekleyin veya Yerel AI Modu kullanın.');
  }

  const model = settings.model || 'gemini-2.0-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: settings.temperature ?? 0,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new Error('Gemini API anahtarı geçersiz veya yetkisiz. Lütfen anahtarınızı kontrol edin.');
    }
    if (res.status === 429) {
      throw new Error('Gemini API hız sınırına (kota) ulaşıldı. Biraz bekleyip tekrar deneyin.');
    }
    throw new Error(`Gemini API hatası (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Gemini API boş veya beklenmeyen bir yanıt döndürdü.');
  }

  return parseAndValidateWidgetPayload(text);
}

export async function callOpenRouterApi(
  userPrompt: string,
  settings: AISettings,
): Promise<AIWidgetPayload> {
  const apiKey = settings.openrouterApiKey.trim();
  if (!apiKey) {
    throw new Error('OpenRouter API anahtarı girilmemiş. Ayarlar bölümünden anahtarınızı ekleyin.');
  }

  const model = settings.model || 'qwen/qwen-2.5-72b-instruct:free';
  const res = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: settings.temperature ?? 0,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error('OpenRouter API anahtarı geçersiz.');
    }
    if (res.status === 429) {
      throw new Error('OpenRouter hız sınırına ulaşıldı.');
    }
    throw new Error(`OpenRouter API hatası (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('OpenRouter boş veya geçersiz bir yanıt döndürdü.');
  }

  return parseAndValidateWidgetPayload(text);
}

export function buildCreatePrompt(intent: string, now = new Date()): string {
  return `Bugünün tarihi ve saati: ${now.toISOString()}\nKullanıcı niyeti: "${intent}"\nBu niyete en uygun kutuyu JSON olarak üret.`;
}

export function buildRefinePrompt(widget: CanvasWidget, instruction: string): string {
  const currentJson = JSON.stringify({
    type: widget.type,
    title: widget.title,
    theme: widget.theme,
    w: widget.w,
    h: widget.h,
    config: widget.config,
  });
  return `Mevcut kutu JSON:\n${currentJson}\n\nKullanıcının iyileştirme isteği: "${instruction}"\nKutuyu bu isteğe göre güncelleyip yeni JSON döndür.`;
}
