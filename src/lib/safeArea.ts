/** Keep designs inside the paper. All numbers are fractions of the page unless noted. */

// Instagram Stories / phone lock screens cover the top and bottom of a 9:16 image with UI.
export const STORY = { top: 0.1, bottom: 0.12, side: 0.08 } as const;
export const PRINT_MARGIN = 0.05; // A4: ~10 mm
export const MIN_EDGE_PX = 16;

export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Margin for a board of this size: at least 5%, never less than 16 px. */
export const boardMargin = (w: number, h: number) => Math.max(MIN_EDGE_PX, Math.min(w, h) * PRINT_MARGIN);

/** User text can be up to 280 characters; pick a font size (px) that keeps it on the page. Longer text shrinks, then gets line-clamped. */
export function fitFont(len: number, steps: readonly (readonly [maxChars: number, px: number])[]): number {
  for (const [max, px] of steps) if (len <= max) return px;
  return steps[steps.length - 1][1];
}

/** Cap text at N lines with an ellipsis (works inside html-to-image exports too). */
export const lineClamp = (n: number) => ({ display: '-webkit-box', WebkitLineClamp: n, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' }) as const;

/** A rotated box's bounding box (degrees): used to keep tilted scraps and photos inside the safe rectangle. */
export function rotatedExtent(w: number, h: number, deg: number) {
  const r = (Math.abs(deg) * Math.PI) / 180;
  return { w: w * Math.cos(r) + h * Math.sin(r), h: w * Math.sin(r) + h * Math.cos(r) };
}

/** Place a box (left/top in px, size w x h, rotated by deg) so its rotated bounding box stays inside [min, max] on both axes. */
export function placeInside(x: number, y: number, w: number, h: number, deg: number, box: { minX: number; minY: number; maxX: number; maxY: number }) {
  const e = rotatedExtent(w, h, deg);
  const padX = (e.w - w) / 2, padY = (e.h - h) / 2;
  return {
    x: clamp(x, box.minX + padX, box.maxX - w - padX),
    y: clamp(y, box.minY + padY, box.maxY - h - padY),
  };
}
