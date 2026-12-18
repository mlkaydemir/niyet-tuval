import React, { useState } from 'react';
import { GripVertical, Sparkles, Trash2, X, Send, Loader2 } from 'lucide-react';
import type { CanvasWidget, WidgetConfig, WidgetTheme } from '../types/widget';
import { WidgetRenderer } from './widgets/WidgetRenderer';

const THEME_CLASSES: Record<WidgetTheme, string> = {
  slate: 'from-slate-800/95 to-slate-900/95 border-slate-700/80',
  indigo: 'from-indigo-600/90 to-violet-800/95 border-indigo-400/40',
  emerald: 'from-emerald-600/90 to-teal-800/95 border-emerald-400/40',
  amber: 'from-amber-600/90 to-orange-800/95 border-amber-400/40',
  rose: 'from-rose-600/90 to-pink-800/95 border-rose-400/40',
  sky: 'from-sky-600/90 to-blue-800/95 border-sky-400/40',
};

interface WidgetCardProps {
  widget: CanvasWidget;
  colWidthPx: number;
  rowHeightPx: number;
  gapPx: number;
  onStartDrag: (e: React.PointerEvent, widget: CanvasWidget) => void;
  onStartResize: (e: React.PointerEvent, widget: CanvasWidget) => void;
  onDelete: (id: string) => void;
  onUpdateConfig: (id: string, nextConfig: WidgetConfig) => void;
  onRefine: (widget: CanvasWidget, instruction: string) => Promise<void>;
}

export const WidgetCard: React.FC<WidgetCardProps> = ({
  widget,
  colWidthPx,
  rowHeightPx,
  gapPx,
  onStartDrag,
  onStartResize,
  onDelete,
  onUpdateConfig,
  onRefine,
}) => {
  const [refineOpen, setRefineOpen] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [refining, setRefining] = useState(false);

  const left = widget.x * (colWidthPx + gapPx);
  const top = widget.y * (rowHeightPx + gapPx);
  const width = widget.w * colWidthPx + (widget.w - 1) * gapPx;
  const height = widget.h * rowHeightPx + (widget.h - 1) * gapPx;

  const handleRefineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim() || refining) return;
    setRefining(true);
    try {
      await onRefine(widget, instruction);
      setInstruction('');
      setRefineOpen(false);
    } finally {
      setRefining(false);
    }
  };

  return (
    <article
      data-testid={`widget-card-${widget.id}`}
      data-widget-type={widget.type}
      style={{ left, top, width, height }}
      className={`group/card absolute flex flex-col overflow-hidden rounded-2xl border bg-gradient-to-br p-3.5 shadow-xl shadow-black/30 backdrop-blur-md transition-shadow hover:shadow-2xl ${THEME_CLASSES[widget.theme]}`}
    >
      <header className="mb-2.5 flex items-center justify-between gap-2">
        <div
          data-testid={`drag-handle-${widget.id}`}
          onPointerDown={(e) => onStartDrag(e, widget)}
          title="Taşımak için sürükleyin"
          className="flex min-w-0 flex-1 cursor-grab items-center gap-1.5 active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4 shrink-0 text-white/50 group-hover/card:text-white/90" />
          <h3 className="truncate text-sm font-semibold tracking-tight text-white">
            {widget.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setRefineOpen((v) => !v)}
            aria-label="Kutuyu AI ile iyileştir"
            title="AI ile iyileştir"
            className="rounded-lg bg-white/10 p-1.5 text-white/80 transition hover:bg-white/20 hover:text-white"
          >
            {refineOpen ? <X className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onDelete(widget.id)}
            aria-label="Kutuyu sil"
            title="Kutuyu sil"
            className="rounded-lg bg-white/10 p-1.5 text-white/80 transition hover:bg-rose-500/80 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {refineOpen && (
        <form
          onSubmit={handleRefineSubmit}
          className="mb-2.5 flex items-center gap-1.5 rounded-xl bg-black/30 p-1.5"
        >
          <input
            type="text"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Örn: ilerleme çubuğu ekle, rengini yeşil yap..."
            aria-label="İyileştirme komutu"
            autoFocus
            className="min-w-0 flex-1 bg-transparent px-2 py-1 text-xs text-white placeholder-white/50 outline-none"
          />
          <button
            type="submit"
            disabled={refining || !instruction.trim()}
            aria-label="İyileştirmeyi uygula"
            className="flex items-center justify-center rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 transition hover:bg-white/90 disabled:opacity-50"
          >
            {refining ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          </button>
        </form>
      )}

      <div className="min-h-0 flex-1">
        <WidgetRenderer
          widget={widget}
          onUpdateConfig={(nextConfig) => onUpdateConfig(widget.id, nextConfig)}
        />
      </div>

      <div
        data-testid={`resize-handle-${widget.id}`}
        onPointerDown={(e) => onStartResize(e, widget)}
        title="Boyutlandırmak için sürükleyin"
        className="absolute bottom-1 right-1 flex h-5 w-5 cursor-nwse-resize items-end justify-end p-1 text-white/40 transition hover:text-white"
      >
        <svg viewBox="0 0 12 12" className="h-3 w-3 fill-current">
          <path d="M11 1v10H1v-2h8V1h2z" />
        </svg>
      </div>
    </article>
  );
};
