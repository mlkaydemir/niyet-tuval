import React, { useState } from 'react';
import { Check, Code2, Pin, X } from 'lucide-react';
import type { AIResultMetadata, AIWidgetPayload, CanvasWidget } from '../types/widget';
import { WidgetRenderer } from './widgets/WidgetRenderer';

interface PreviewModalProps {
  payload: AIWidgetPayload;
  meta: AIResultMetadata | null;
  onAccept: () => void;
  onReject: () => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  payload,
  meta,
  onAccept,
  onReject,
}) => {
  const [showJson, setShowJson] = useState(false);

  const previewWidget: CanvasWidget = {
    ...payload,
    id: 'preview-widget',
    x: 0,
    y: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return (
    <div
      data-testid="preview-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
              Önizleme • {payload.type}
            </span>
            <h2 className="mt-1.5 text-lg font-bold text-white">
              Saklayayım mı?
            </h2>
            <p className="text-xs text-slate-400">
              “Evet, Sabitle” dersen kutu tuvaline eklenecek. “Hayır” dersen kaybolacak.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowJson((v) => !v)}
            className="flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            <Code2 className="h-3.5 w-3.5" />
            JSON
          </button>
        </div>

        <div className="mb-5 rounded-2xl border border-slate-700/80 bg-gradient-to-br from-slate-800 to-slate-900 p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">{payload.title}</h3>
            <span className="font-mono text-[11px] text-slate-400">
              {payload.w}×{payload.h}
            </span>
          </div>
          <div className="min-h-[160px]">
            <WidgetRenderer widget={previewWidget} isPreview />
          </div>
        </div>

        {showJson && (
          <pre className="mb-4 max-h-40 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-emerald-300">
            {JSON.stringify(payload, null, 2)}
          </pre>
        )}

        {meta && (
          <div className="mb-4 flex items-center justify-between text-[11px] text-slate-500">
            <span>Motor: {meta.modelUsed}</span>
            <span>{meta.latencyMs} ms</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onReject}
            data-testid="reject-preview-btn"
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
            Hayır
          </button>
          <button
            type="button"
            onClick={onAccept}
            data-testid="accept-preview-btn"
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
          >
            <Pin className="h-4 w-4" />
            Evet, Sabitle
            <Check className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
