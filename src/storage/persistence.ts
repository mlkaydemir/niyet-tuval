import type { AISettings, CanvasWidget } from '../types/widget';

const SESSION_KEY = 'niyettuval_session_v1';
const CANVAS_PREFIX = 'niyettuval_canvas_v1_';
const SETTINGS_PREFIX = 'niyettuval_settings_v1_';

function normalizeUser(username: string): string {
  return username.trim().toLocaleLowerCase('tr-TR').replace(/[^a-z0-9çğıöşü_-]/gi, '_');
}

export function loadSessionUser(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function saveSessionUser(username: string | null): void {
  try {
    if (!username) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, username.trim());
    }
  } catch {
    // localStorage erişilemiyorsa sessizce geç
  }
}

export function loadUserWidgets(username: string): CanvasWidget[] {
  try {
    const key = `${CANVAS_PREFIX}${normalizeUser(username)}`;
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserWidgets(username: string, widgets: CanvasWidget[]): void {
  try {
    const key = `${CANVAS_PREFIX}${normalizeUser(username)}`;
    localStorage.setItem(key, JSON.stringify(widgets));
  } catch {
    // ignore quota errors gracefully
  }
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'local',
  geminiApiKey: '',
  openrouterApiKey: '',
  model: 'gemini-2.0-flash',
  temperature: 0,
};

export function loadUserSettings(username: string): AISettings {
  try {
    const key = `${SETTINGS_PREFIX}${normalizeUser(username)}`;
    const raw = localStorage.getItem(key);
    if (!raw) return { ...DEFAULT_AI_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_AI_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_AI_SETTINGS };
  }
}

export function saveUserSettings(username: string, settings: AISettings): void {
  try {
    const key = `${SETTINGS_PREFIX}${normalizeUser(username)}`;
    localStorage.setItem(key, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
