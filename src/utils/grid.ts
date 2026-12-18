import type { CanvasWidget } from '../types/widget';

export const GRID_COLS = 12;
export const ROW_HEIGHT_PX = 76;
export const GRID_GAP_PX = 14;

export function rectsOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function clampWidgetPosition(
  x: number,
  y: number,
  w: number,
  h: number,
): { x: number; y: number; w: number; h: number } {
  const clampedW = Math.max(2, Math.min(GRID_COLS, Math.round(w)));
  const clampedH = Math.max(2, Math.min(8, Math.round(h)));
  const clampedX = Math.max(0, Math.min(GRID_COLS - clampedW, Math.round(x)));
  const clampedY = Math.max(0, Math.round(y));
  return { x: clampedX, y: clampedY, w: clampedW, h: clampedH };
}

export function findNextOpenPosition(
  existing: CanvasWidget[],
  w: number,
  h: number,
): { x: number; y: number } {
  const safeW = Math.max(2, Math.min(GRID_COLS, w));
  const safeH = Math.max(2, Math.min(8, h));

  for (let y = 0; y < 60; y++) {
    for (let x = 0; x <= GRID_COLS - safeW; x++) {
      const candidate = { x, y, w: safeW, h: safeH };
      const collides = existing.some((item) => rectsOverlap(candidate, item));
      if (!collides) {
        return { x, y };
      }
    }
  }
  const maxY = existing.reduce((acc, item) => Math.max(acc, item.y + item.h), 0);
  return { x: 0, y: maxY };
}
