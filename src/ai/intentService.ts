import type {
  AIResultMetadata,
  AISettings,
  AIWidgetPayload,
  CanvasWidget,
} from '../types/widget';
import { generateWidgetLocally, refineWidgetLocally } from './localEngine';
import {
  buildCreatePrompt,
  buildRefinePrompt,
  callGeminiApi,
  callOpenRouterApi,
} from './llmClient';
import { parseAndValidateWidgetPayload } from './schema';

export interface IntentResponse {
  payload: AIWidgetPayload;
  meta: AIResultMetadata;
}

export async function generateWidgetFromIntent(
  intent: string,
  settings: AISettings,
): Promise<IntentResponse> {
  const started = performance.now();
  const trimmed = intent.trim();
  if (!trimmed) {
    throw new Error('Lütfen ne istediğinizi yazın veya mikrofon ile söyleyin.');
  }

  if (settings.provider === 'gemini') {
    const payload = await callGeminiApi(buildCreatePrompt(trimmed), settings);
    return {
      payload,
      meta: {
        providerUsed: 'gemini',
        modelUsed: settings.model || 'gemini-2.0-flash',
        latencyMs: Math.round(performance.now() - started),
        estimatedCostUsd: 0.0001,
      },
    };
  }

  if (settings.provider === 'openrouter') {
    const payload = await callOpenRouterApi(buildCreatePrompt(trimmed), settings);
    return {
      payload,
      meta: {
        providerUsed: 'openrouter',
        modelUsed: settings.model || 'qwen/qwen-2.5-72b-instruct:free',
        latencyMs: Math.round(performance.now() - started),
        estimatedCostUsd: 0,
      },
    };
  }

  const raw = generateWidgetLocally(trimmed);
  const payload = parseAndValidateWidgetPayload(raw);
  return {
    payload,
    meta: {
      providerUsed: 'local',
      modelUsed: 'niyettuval-local-nlu-v1',
      latencyMs: Math.round(performance.now() - started),
      estimatedCostUsd: 0,
    },
  };
}

export async function refineWidgetFromIntent(
  widget: CanvasWidget,
  instruction: string,
  settings: AISettings,
): Promise<IntentResponse> {
  const started = performance.now();
  const trimmed = instruction.trim();
  if (!trimmed) {
    throw new Error('Lütfen kutuyu nasıl iyileştirmek istediğinizi yazın.');
  }

  if (settings.provider === 'gemini') {
    const payload = await callGeminiApi(buildRefinePrompt(widget, trimmed), settings);
    return {
      payload,
      meta: {
        providerUsed: 'gemini',
        modelUsed: settings.model || 'gemini-2.0-flash',
        latencyMs: Math.round(performance.now() - started),
        estimatedCostUsd: 0.0001,
      },
    };
  }

  if (settings.provider === 'openrouter') {
    const payload = await callOpenRouterApi(buildRefinePrompt(widget, trimmed), settings);
    return {
      payload,
      meta: {
        providerUsed: 'openrouter',
        modelUsed: settings.model || 'qwen/qwen-2.5-72b-instruct:free',
        latencyMs: Math.round(performance.now() - started),
        estimatedCostUsd: 0,
      },
    };
  }

  const raw = refineWidgetLocally(widget, trimmed);
  const payload = parseAndValidateWidgetPayload(raw);
  return {
    payload,
    meta: {
      providerUsed: 'local',
      modelUsed: 'niyettuval-local-nlu-v1',
      latencyMs: Math.round(performance.now() - started),
      estimatedCostUsd: 0,
    },
  };
}
