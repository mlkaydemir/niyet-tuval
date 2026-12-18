import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { CanvasWidget, WidgetConfig } from '../types/widget';
import {
  GRID_COLS,
  GRID_GAP_PX,
  ROW_HEIGHT_PX,
  clampWidgetPosition,
} from '../utils/grid';
import { WidgetCard } from './WidgetCard';

interface CanvasBoardProps {
  widgets: CanvasWidget[];
  onChangeWidgets: (next: CanvasWidget[]) => void;
  onRefineWidget: (widget: CanvasWidget, instruction: string) => Promise<void>;
  onSelectExample: (example: string) => void;
}

const EXAMPLE_INTENTS = [
  'Final sınavıma geri sayım koy',
  'Bugünkü yapılacaklarım',
  'İstanbul hava durumu',
  'Haftalık çalışma saatlerim grafiği',
];

export const CanvasBoard: React.FC<CanvasBoardProps> = ({
  widgets,
  onChangeWidgets,
  onRefineWidget,
  onSelectExample,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [boardWidth, setBoardWidth] = useState(1100);
  const [interaction, setInteraction] = useState<{
    mode: 'drag' | 'resize';
    widgetId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      if (el.clientWidth > 0) setBoardWidth(el.clientWidth);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const colWidthPx = Math.max(
    48,
    (boardWidth - GRID_GAP_PX * (GRID_COLS - 1)) / GRID_COLS,
  );

  useEffect(() => {
    if (!interaction) return;

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - interaction.startX;
      const dy = e.clientY - interaction.startY;
      const colStep = colWidthPx + GRID_GAP_PX;
      const rowStep = ROW_HEIGHT_PX + GRID_GAP_PX;
      const dCols = Math.round(dx / colStep);
      const dRows = Math.round(dy / rowStep);

      onChangeWidgets(
        widgets.map((w) => {
          if (w.id !== interaction.widgetId) return w;
          if (interaction.mode === 'drag') {
            const next = clampWidgetPosition(
              interaction.origX + dCols,
              interaction.origY + dRows,
              w.w,
              w.h,
            );
            return { ...w, ...next, updatedAt: new Date().toISOString() };
          }
          const next = clampWidgetPosition(
            interaction.origX,
            interaction.origY,
            interaction.origW + dCols,
            interaction.origH + dRows,
          );
          return { ...w, ...next, updatedAt: new Date().toISOString() };
        }),
      );
    };

    const handleUp = () => setInteraction(null);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [interaction, colWidthPx, widgets, onChangeWidgets]);

  const maxRow = widgets.reduce((acc, w) => Math.max(acc, w.y + w.h), 5);
  const boardHeightPx = Math.max(460, maxRow * (ROW_HEIGHT_PX + GRID_GAP_PX));

  const handleDelete = (id: string) => {
    onChangeWidgets(widgets.filter((w) => w.id !== id));
  };

  const handleUpdateConfig = (id: string, nextConfig: WidgetConfig) => {
    onChangeWidgets(
      widgets.map((w) =>
        w.id === id ? { ...w, config: nextConfig, updatedAt: new Date().toISOString() } : w,
      ),
    );
  };

  return (
    <div
      ref={containerRef}
      data-testid="canvas-board"
      style={{ minHeight: boardHeightPx }}
      className="canvas-dots relative w-full rounded-3xl border border-slate-800/80 bg-slate-950/60 p-4 shadow-inner"
    >
      {widgets.length === 0 ? (
        <div
          data-testid="empty-canvas-state"
          className="flex min-h-[420px] flex-col items-center justify-center px-4 text-center"
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-semibold text-slate-100">
            Tuvalin şu an bomboş
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            Aşağıdaki çubuğa neye ihtiyacın olduğunu yaz veya mikrofonla söyle. Yapay zekâ senin için bir kutu önersin, beğenirsen tuvale sabitle.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {EXAMPLE_INTENTS.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => onSelectExample(ex)}
                className="rounded-full border border-slate-700/80 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-indigo-400/60 hover:bg-indigo-500/15 hover:text-white"
              >
                “{ex}”
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative w-full" style={{ height: boardHeightPx }}>
          {widgets.map((widget) => (
            <WidgetCard
              key={widget.id}
              widget={widget}
              colWidthPx={colWidthPx}
              rowHeightPx={ROW_HEIGHT_PX}
              gapPx={GRID_GAP_PX}
              onStartDrag={(e, w) => {
                e.preventDefault();
                setInteraction({
                  mode: 'drag',
                  widgetId: w.id,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: w.x,
                  origY: w.y,
                  origW: w.w,
                  origH: w.h,
                });
              }}
              onStartResize={(e, w) => {
                e.preventDefault();
                setInteraction({
                  mode: 'resize',
                  widgetId: w.id,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: w.x,
                  origY: w.y,
                  origW: w.w,
                  origH: w.h,
                });
              }}
              onDelete={handleDelete}
              onUpdateConfig={handleUpdateConfig}
              onRefine={onRefineWidget}
            />
          ))}
        </div>
      )}
    </div>
  );
};
