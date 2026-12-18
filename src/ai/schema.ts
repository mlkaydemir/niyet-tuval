import { z } from 'zod';
import type { AIWidgetPayload } from '../types/widget';

export const WidgetThemeSchema = z.enum([
  'slate',
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
]);

export const WidgetTypeSchema = z.enum([
  'countdown',
  'todo',
  'note',
  'clock',
  'weather',
  'link',
  'chart',
  'counter',
]);

const SafeHttpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((val) => /^https?:\/\//i.test(val), {
    message: 'Yalnızca http:// veya https:// bağlantıları kabul edilir.',
  });

export const CountdownConfigSchema = z.object({
  targetIso: z.string().min(4),
  subtitle: z.string().max(100).optional(),
  showProgress: z.boolean().optional(),
  startIso: z.string().optional(),
});

export const TodoConfigSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        text: z.string().min(1).max(160),
        done: z.boolean(),
      }),
    )
    .min(1)
    .max(20),
});

export const NoteConfigSchema = z.object({
  content: z.string().min(1).max(1500),
});

export const ClockConfigSchema = z.object({
  city: z.string().min(1).max(60),
  timezone: z.string().min(1).max(60),
  showSeconds: z.boolean().optional(),
  format24h: z.boolean().optional(),
});

export const WeatherConfigSchema = z.object({
  city: z.string().min(1).max(60),
  unit: z.enum(['C', 'F']).optional(),
});

export const LinkConfigSchema = z.object({
  links: z
    .array(
      z.object({
        label: z.string().min(1).max(60),
        url: SafeHttpUrlSchema,
      }),
    )
    .min(1)
    .max(12),
});

export const ChartConfigSchema = z.object({
  chartType: z.enum(['bar', 'progress']),
  unit: z.string().max(20).optional(),
  data: z
    .array(
      z.object({
        label: z.string().min(1).max(40),
        value: z.number().finite().min(0),
      }),
    )
    .min(1)
    .max(12),
});

export const CounterConfigSchema = z.object({
  value: z.number().finite(),
  target: z.number().finite().positive().optional(),
  step: z.number().finite().positive().optional(),
  unit: z.string().max(20).optional(),
});

const BaseWidgetFields = {
  title: z.string().trim().min(1).max(60),
  theme: WidgetThemeSchema.default('slate'),
  w: z.number().int().min(2).max(12).default(4),
  h: z.number().int().min(2).max(8).default(3),
};

export const AIWidgetPayloadSchema = z.discriminatedUnion('type', [
  z.object({ ...BaseWidgetFields, type: z.literal('countdown'), config: CountdownConfigSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('todo'), config: TodoConfigSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('note'), config: NoteConfigSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('clock'), config: ClockConfigSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('weather'), config: WeatherConfigSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('link'), config: LinkConfigSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('chart'), config: ChartConfigSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('counter'), config: CounterConfigSchema }),
]);

export function parseAndValidateWidgetPayload(raw: unknown): AIWidgetPayload {
  let parsedJson: unknown = raw;
  if (typeof raw === 'string') {
    const cleaned = raw
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    parsedJson = JSON.parse(cleaned);
  }
  const result = AIWidgetPayloadSchema.safeParse(parsedJson);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(
      `Geçersiz kutu şeması (${issue?.path.join('.') || 'root'}): ${issue?.message || 'Doğrulama hatası'}`,
    );
  }
  return result.data;
}
