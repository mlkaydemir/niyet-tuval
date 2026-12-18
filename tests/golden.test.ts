import { describe, expect, it } from 'vitest';
import goldenCases from './golden.json';
import { generateWidgetLocally, refineWidgetLocally } from '../src/ai/localEngine';
import { parseAndValidateWidgetPayload } from '../src/ai/schema';
import type { CanvasWidget, CountdownConfig, TodoConfig } from '../src/types/widget';

const FIXED_NOW = new Date('2026-12-18T10:00:00.000Z');

describe('Golden Set — Niyetten Kutu Doğrulaması', () => {
  it('golden.json içinde tam 10 örnek bulunmalı', () => {
    expect(goldenCases).toHaveLength(10);
  });

  for (const tc of goldenCases) {
    it(`[${tc.id}] "${tc.intent}" -> ${tc.expectedType}`, () => {
      const raw = generateWidgetLocally(tc.intent, FIXED_NOW);
      const validated = parseAndValidateWidgetPayload(raw);

      expect(validated.type).toBe(tc.expectedType);
      expect(validated.theme).toBe(tc.expectedTheme);
      expect(validated.title.length).toBeGreaterThan(0);
      expect(validated.w).toBeGreaterThanOrEqual(2);
      expect(validated.h).toBeGreaterThanOrEqual(2);
    });
  }
});

describe('Z6 — Kutu İyileştirme (Refine) Determinizmi', () => {
  it('geri sayım kutusuna ilerleme çubuğu ekler ve rengi günceller', () => {
    const base: CanvasWidget = {
      id: 'w1',
      type: 'countdown',
      title: 'Final Sınavı',
      theme: 'indigo',
      w: 4,
      h: 3,
      x: 0,
      y: 0,
      createdAt: FIXED_NOW.toISOString(),
      updatedAt: FIXED_NOW.toISOString(),
      config: {
        targetIso: '2027-01-15T09:00:00',
        showProgress: false,
      },
    };

    const refined = refineWidgetLocally(base, 'ilerleme çubuğu ekle ve yeşil yap');
    const validated = parseAndValidateWidgetPayload(refined);

    expect(validated.type).toBe('countdown');
    expect(validated.theme).toBe('emerald');
    expect((validated.config as CountdownConfig).showProgress).toBe(true);
  });

  it('yapılacaklar kutusuna yeni madde ekler', () => {
    const base: CanvasWidget = {
      id: 'w2',
      type: 'todo',
      title: 'Görevler',
      theme: 'emerald',
      w: 4,
      h: 4,
      x: 0,
      y: 0,
      createdAt: FIXED_NOW.toISOString(),
      updatedAt: FIXED_NOW.toISOString(),
      config: {
        items: [{ id: '1', text: 'Kod yaz', done: false }],
      },
    };

    const refined = refineWidgetLocally(base, 'Yeni madde: Demo videosu çek');
    expect((refined.config as TodoConfig).items).toHaveLength(2);
  });
});

describe('Z9 — Güvenli Hata Yönetimi ve XSS Koruması', () => {
  it('bozuk JSON çıktısını reddeder', () => {
    expect(() => parseAndValidateWidgetPayload('{ bozuk json')).toThrow();
  });

  it('bilinmeyen widget tipini reddeder', () => {
    expect(() =>
      parseAndValidateWidgetPayload({
        type: 'html_injection',
        title: 'Kötü',
        theme: 'slate',
        w: 4,
        h: 3,
        config: { html: '<script>alert(1)</script>' },
      }),
    ).toThrow(/Geçersiz kutu şeması/);
  });

  it('javascript: protokolüne sahip linki reddeder (XSS koruması)', () => {
    expect(() =>
      parseAndValidateWidgetPayload({
        type: 'link',
        title: 'Zararlı Link',
        theme: 'amber',
        w: 4,
        h: 3,
        config: {
          links: [{ label: 'Tıkla', url: 'javascript:alert(1)' }],
        },
      }),
    ).toThrow(/Geçersiz kutu şeması/);
  });

  it('boş niyet girdisinde anlaşılır hata fırlatır', () => {
    expect(() => generateWidgetLocally('   ')).toThrow(/Lütfen/);
  });
});
