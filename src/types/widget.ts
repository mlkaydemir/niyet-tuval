export type WidgetType =
  | 'countdown'
  | 'todo'
  | 'note'
  | 'clock'
  | 'weather'
  | 'link'
  | 'chart'
  | 'counter';

export type WidgetTheme = 'slate' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface LinkItem {
  label: string;
  url: string;
}

export interface ChartPoint {
  label: string;
  value: number;
}

export interface CountdownConfig {
  targetIso: string;
  subtitle?: string;
  showProgress?: boolean;
  startIso?: string;
}

export interface TodoConfig {
  items: TodoItem[];
}

export interface NoteConfig {
  content: string;
}

export interface ClockConfig {
  city: string;
  timezone: string;
  showSeconds?: boolean;
  format24h?: boolean;
}

export interface WeatherConfig {
  city: string;
  unit?: 'C' | 'F';
}

export interface LinkConfig {
  links: LinkItem[];
}

export interface ChartConfig {
  chartType: 'bar' | 'progress';
  unit?: string;
  data: ChartPoint[];
}

export interface CounterConfig {
  value: number;
  target?: number;
  step?: number;
  unit?: string;
}

export type WidgetConfig =
  | CountdownConfig
  | TodoConfig
  | NoteConfig
  | ClockConfig
  | WeatherConfig
  | LinkConfig
  | ChartConfig
  | CounterConfig;

export interface AIWidgetPayload {
  type: WidgetType;
  title: string;
  theme: WidgetTheme;
  w: number;
  h: number;
  config: WidgetConfig;
}

export interface CanvasWidget extends AIWidgetPayload {
  id: string;
  x: number;
  y: number;
  createdAt: string;
  updatedAt: string;
}

export type LLMProvider = 'local' | 'gemini' | 'openrouter';

export interface AISettings {
  provider: LLMProvider;
  geminiApiKey: string;
  openrouterApiKey: string;
  model: string;
  temperature: number;
}

export interface AIResultMetadata {
  providerUsed: LLMProvider;
  modelUsed: string;
  latencyMs: number;
  estimatedCostUsd: number;
  fallbackReason?: string;
}
