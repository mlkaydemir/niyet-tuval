import type {
  AIWidgetPayload,
  CanvasWidget,
  ChartConfig,
  ClockConfig,
  CountdownConfig,
  CounterConfig,
  LinkConfig,
  NoteConfig,
  TodoConfig,
  WeatherConfig,
  WidgetTheme,
} from '../types/widget';

const CITY_TIMEZONES: Array<{ keywords: string[]; city: string; timezone: string }> = [
  { keywords: ['istanbul', 'i̇stanbul', 'türkiye', 'ankara', 'izmir'], city: 'İstanbul', timezone: 'Europe/Istanbul' },
  { keywords: ['tokyo', 'japonya'], city: 'Tokyo', timezone: 'Asia/Tokyo' },
  { keywords: ['londra', 'london', 'ingiltere'], city: 'Londra', timezone: 'Europe/London' },
  { keywords: ['new york', 'nyc', 'amerika'], city: 'New York', timezone: 'America/New_York' },
  { keywords: ['berlin', 'almanya'], city: 'Berlin', timezone: 'Europe/Berlin' },
  { keywords: ['paris', 'fransa'], city: 'Paris', timezone: 'Europe/Paris' },
  { keywords: ['dublin', 'irlanda'], city: 'Dublin', timezone: 'Europe/Dublin' },
  { keywords: ['san francisco', 'sf', 'silikon'], city: 'San Francisco', timezone: 'America/Los_Angeles' },
];

const THEME_KEYWORDS: Array<{ keywords: string[]; theme: WidgetTheme }> = [
  { keywords: ['mor', 'indigo', 'eflatun', 'lila'], theme: 'indigo' },
  { keywords: ['yeşil', 'emerald', 'doğa'], theme: 'emerald' },
  { keywords: ['sarı', 'turuncu', 'amber', 'altın'], theme: 'amber' },
  { keywords: ['kırmızı', 'pembe', 'rose', 'gül'], theme: 'rose' },
  { keywords: ['mavi', 'gök', 'sky', 'turkuaz'], theme: 'sky' },
  { keywords: ['gri', 'koyu', 'siyah', 'slate', 'varsayılan'], theme: 'slate' },
];

function detectTheme(text: string, fallback: WidgetTheme = 'slate'): WidgetTheme {
  const lower = text.toLocaleLowerCase('tr-TR');
  for (const entry of THEME_KEYWORDS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.theme;
    }
  }
  return fallback;
}

function extractCity(text: string, defaultCity = 'İstanbul'): string {
  const lower = text.toLocaleLowerCase('tr-TR');
  for (const c of CITY_TIMEZONES) {
    if (c.keywords.some((kw) => lower.includes(kw))) {
      return c.city;
    }
  }
  const match = text.match(/([A-ZÇĞİÖŞÜ][a-zçğıöşü]+)\s+(?:hava|saat|saati|weather|clock)/i);
  if (match?.[1]) {
    return match[1];
  }
  return defaultCity;
}

function extractIsoDate(text: string, now: Date): string {
  const isoMatch = text.match(/(\d{4}-\d{2}-\d{2})(?:[T\s](\d{2}:\d{2}))?/);
  if (isoMatch) {
    const time = isoMatch[2] || '09:00';
    return `${isoMatch[1]}T${time}:00`;
  }

  const trDateMatch = text.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (trDateMatch) {
    const d = trDateMatch[1].padStart(2, '0');
    const m = trDateMatch[2].padStart(2, '0');
    const y = trDateMatch[3];
    return `${y}-${m}-${d}T09:00:00`;
  }

  const daysMatch = text.match(/(\d+)\s*gün/i);
  if (daysMatch) {
    const target = new Date(now.getTime() + Number(daysMatch[1]) * 86400_000);
    return target.toISOString().slice(0, 19);
  }

  // Varsayılan: 14 gün sonrası saat 09:00
  const fallback = new Date(now.getTime() + 14 * 86400_000);
  fallback.setHours(9, 0, 0, 0);
  return fallback.toISOString().slice(0, 19);
}

function extractListItems(text: string): string[] {
  const colonIdx = text.indexOf(':');
  const rawPart = colonIdx >= 0 ? text.slice(colonIdx + 1) : '';
  if (rawPart.trim()) {
    const split = rawPart
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (split.length > 0) return split;
  }
  return [];
}

function makeTitle(prompt: string, fallback: string): string {
  const cleaned = prompt
    .replace(/\b(ekle|koy|oluştur|yap|göster|hazırla|istiyorum|lütfen)\b/gi, '')
    .trim();
  if (!cleaned || cleaned.length < 3) return fallback;
  const capitalized = cleaned.charAt(0).toLocaleUpperCase('tr-TR') + cleaned.slice(1);
  return capitalized.length > 48 ? `${capitalized.slice(0, 45)}...` : capitalized;
}

export function generateWidgetLocally(prompt: string, now = new Date()): AIWidgetPayload {
  const trimmed = prompt.trim();
  if (!trimmed) {
    throw new Error('Lütfen ne istediğinizi yazın veya söyleyin.');
  }

  const lower = trimmed.toLocaleLowerCase('tr-TR');
  const theme = detectTheme(trimmed);

  // 1. Geri sayım (Countdown)
  if (
    lower.includes('geri sayım') ||
    lower.includes('countdown') ||
    lower.includes('sınav') ||
    lower.includes('teslim') ||
    lower.includes('kalan gün') ||
    lower.includes('kalan süre')
  ) {
    const showProgress =
      lower.includes('ilerleme') || lower.includes('progress') || lower.includes('çubuk');
    const title = lower.includes('final')
      ? 'Final Sınavı'
      : lower.includes('ödev')
        ? 'Ödev Teslimi'
        : makeTitle(trimmed, 'Geri Sayım');
    const config: CountdownConfig = {
      targetIso: extractIsoDate(trimmed, now),
      subtitle: 'Hedefe kalan süre',
      showProgress,
      startIso: now.toISOString().slice(0, 19),
    };
    return {
      type: 'countdown',
      title,
      theme: theme === 'slate' ? 'indigo' : theme,
      w: 4,
      h: 3,
      config,
    };
  }

  // 2. Hava durumu (Weather)
  if (lower.includes('hava') || lower.includes('sıcaklık') || lower.includes('weather')) {
    const city = extractCity(trimmed, 'İstanbul');
    const config: WeatherConfig = {
      city,
      unit: lower.includes('fahrenheit') ? 'F' : 'C',
    };
    return {
      type: 'weather',
      title: `${city} Hava Durumu`,
      theme: theme === 'slate' ? 'sky' : theme,
      w: 4,
      h: 3,
      config,
    };
  }

  // 3. Grafik / İstatistik (Chart) — "çalışma saatleri" gibi ifadeler saatten önce yakalanmalı
  if (
    lower.includes('grafik') ||
    lower.includes('chart') ||
    lower.includes('istatistik') ||
    lower.includes('çalışma saat') ||
    lower.includes('harcama')
  ) {
    const config: ChartConfig = {
      chartType: 'bar',
      unit: lower.includes('saat') ? 'sa' : lower.includes('tl') ? '₺' : '',
      data: [
        { label: 'Pzt', value: 4 },
        { label: 'Sal', value: 6 },
        { label: 'Çar', value: 5 },
        { label: 'Per', value: 7 },
        { label: 'Cum', value: 8 },
      ],
    };
    return {
      type: 'chart',
      title: makeTitle(trimmed, 'Haftalık Özet'),
      theme: theme === 'slate' ? 'indigo' : theme,
      w: 5,
      h: 3,
      config,
    };
  }

  // 4. Saat / Dünya saati (Clock) — "saat 10:00'da toplantı" gibi notlardan ayırt edilir
  const isReminderNote =
    lower.includes('unutma') ||
    lower.includes('toplantı') ||
    lower.includes('hatırlat') ||
    /\bsaat\s+\d{1,2}[:.]\d{2}/i.test(lower);

  if (
    !isReminderNote &&
    (lower.includes('saati') ||
      lower.includes('clock') ||
      /\bsaat\b/.test(lower) ||
      lower.includes('zaman'))
  ) {
    let matchedCity = CITY_TIMEZONES[0];
    for (const c of CITY_TIMEZONES) {
      if (c.keywords.some((kw) => lower.includes(kw))) {
        matchedCity = c;
        break;
      }
    }
    const config: ClockConfig = {
      city: matchedCity.city,
      timezone: matchedCity.timezone,
      showSeconds: true,
      format24h: true,
    };
    return {
      type: 'clock',
      title: `${matchedCity.city} Saati`,
      theme: theme === 'slate' ? 'slate' : theme,
      w: 3,
      h: 2,
      config,
    };
  }

  // 5. Yapılacaklar (Todo)
  if (
    lower.includes('yapılacak') ||
    lower.includes('todo') ||
    lower.includes('görev') ||
    lower.includes('liste') ||
    lower.includes('alışveriş')
  ) {
    const extracted = extractListItems(trimmed);
    const items =
      extracted.length > 0
        ? extracted.map((text, idx) => ({ id: `t-${idx + 1}`, text, done: false }))
        : [
            { id: 't-1', text: 'Öncelikli görevi belirle', done: false },
            { id: 't-2', text: 'Odaklanma oturumu başlat', done: false },
            { id: 't-3', text: 'Gün sonu değerlendirmesi yap', done: false },
          ];
    const config: TodoConfig = { items };
    return {
      type: 'todo',
      title: lower.includes('alışveriş')
        ? 'Alışveriş Listesi'
        : lower.includes('bugün')
          ? 'Bugünkü Yapılacaklar'
          : makeTitle(trimmed, 'Yapılacaklar'),
      theme: theme === 'slate' ? 'emerald' : theme,
      w: 4,
      h: 4,
      config,
    };
  }

  // 6. Sayaç / Alışkanlık (Counter)
  if (
    lower.includes('sayaç') ||
    lower.includes('counter') ||
    lower.includes('su') ||
    lower.includes('pomodoro') ||
    lower.includes('tekrar') ||
    lower.includes('takip')
  ) {
    const isWater = lower.includes('su') || lower.includes('bardak');
    const config: CounterConfig = {
      value: 0,
      target: isWater ? 8 : 5,
      step: 1,
      unit: isWater ? 'bardak' : 'adet',
    };
    return {
      type: 'counter',
      title: isWater ? 'Günlük Su Takibi' : makeTitle(trimmed, 'Sayaç'),
      theme: theme === 'slate' ? 'sky' : theme,
      w: 3,
      h: 3,
      config,
    };
  }

  // 7. Linkler / Yer İmleri (Link)
  if (
    lower.includes('link') ||
    lower.includes('bağlantı') ||
    lower.includes('bookmark') ||
    lower.includes('site') ||
    lower.includes('kısayol')
  ) {
    const config: LinkConfig = {
      links: [
        { label: 'GitHub', url: 'https://github.com' },
        { label: 'Google Scholar', url: 'https://scholar.google.com' },
        { label: 'Claude', url: 'https://claude.ai' },
      ],
    };
    return {
      type: 'link',
      title: makeTitle(trimmed, 'Hızlı Bağlantılar'),
      theme: theme === 'slate' ? 'amber' : theme,
      w: 4,
      h: 3,
      config,
    };
  }

  // 8. Varsayılan: Not (Note)
  const config: NoteConfig = {
    content: trimmed,
  };
  return {
    type: 'note',
    title: makeTitle(trimmed, 'Hızlı Not'),
    theme: theme === 'slate' ? 'amber' : theme,
    w: 4,
    h: 3,
    config,
  };
}

export function refineWidgetLocally(
  current: CanvasWidget,
  instruction: string,
): AIWidgetPayload {
  const lower = instruction.toLocaleLowerCase('tr-TR').trim();
  if (!lower) {
    throw new Error('İyileştirme için bir komut yazın.');
  }

  let nextTheme = detectTheme(lower, current.theme);
  let nextW = current.w;
  let nextH = current.h;
  let nextTitle = current.title;
  let nextConfig = structuredClone(current.config);

  if (lower.includes('büyüt') || lower.includes('genişlet')) {
    nextW = Math.min(12, current.w + 2);
    nextH = Math.min(8, current.h + 1);
  } else if (lower.includes('küçült') || lower.includes('daralt')) {
    nextW = Math.max(2, current.w - 1);
    nextH = Math.max(2, current.h - 1);
  }

  const titleMatch = instruction.match(/başlığı?\s+["']([^"']+)["']/i);
  if (titleMatch?.[1]) {
    nextTitle = titleMatch[1].trim();
  }

  if (current.type === 'countdown') {
    const cfg = nextConfig as CountdownConfig;
    if (lower.includes('ilerleme') || lower.includes('progress') || lower.includes('çubuk')) {
      cfg.showProgress = !lower.includes('kaldır') && !lower.includes('gizle');
    }
    if (lower.includes('alt başlık')) {
      cfg.subtitle = instruction.replace(/.*alt başlık[:\s]*/i, '').trim() || cfg.subtitle;
    }
  } else if (current.type === 'todo') {
    const cfg = nextConfig as TodoConfig;
    const extra = extractListItems(instruction);
    if (extra.length > 0) {
      for (const text of extra) {
        cfg.items.push({ id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text, done: false });
      }
    } else if (lower.includes('ekle')) {
      const cleaned = instruction.replace(/\b(ekle|madde|yeni|lütfen)\b/gi, '').trim();
      if (cleaned) {
        cfg.items.push({ id: `t-${Date.now()}`, text: cleaned, done: false });
      }
    }
    if (lower.includes('temizle') || lower.includes('tamamlananları sil')) {
      const remaining = cfg.items.filter((i) => !i.done);
      if (remaining.length > 0) cfg.items = remaining;
    }
  } else if (current.type === 'note') {
    const cfg = nextConfig as NoteConfig;
    if (lower.includes('ekle')) {
      const extraText = instruction.replace(/\b(ekle|not|altına|sonuna)\b/gi, '').trim();
      if (extraText) cfg.content = `${cfg.content}\n• ${extraText}`;
    } else if (nextTheme === current.theme && nextW === current.w && nextH === current.h) {
      cfg.content = instruction.trim();
    }
  } else if (current.type === 'clock') {
    const cfg = nextConfig as ClockConfig;
    if (lower.includes('saniye')) {
      cfg.showSeconds = !lower.includes('gizle') && !lower.includes('kapat');
    }
    for (const c of CITY_TIMEZONES) {
      if (c.keywords.some((kw) => lower.includes(kw))) {
        cfg.city = c.city;
        cfg.timezone = c.timezone;
        nextTitle = `${c.city} Saati`;
        break;
      }
    }
  } else if (current.type === 'counter') {
    const cfg = nextConfig as CounterConfig;
    const targetMatch = instruction.match(/hedef[i]?\s*(\d+)/i);
    if (targetMatch?.[1]) {
      cfg.target = Number(targetMatch[1]);
    }
  }

  return {
    type: current.type,
    title: nextTitle,
    theme: nextTheme,
    w: nextW,
    h: nextH,
    config: nextConfig,
  };
}
