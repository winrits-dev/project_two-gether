import { describe, expect, it } from 'vitest';
import { boardMargin, clamp, fitFont, placeInside, rotatedExtent } from '../src/lib/safeArea';

describe('safeArea', () => {
  it('clamp never returns outside the range, even if lo > hi', () => {
    expect(clamp(5, 0, 10)).toBe(5); expect(clamp(-3, 0, 10)).toBe(0); expect(clamp(99, 0, 10)).toBe(10); expect(clamp(5, 8, 2)).toBe(8);
  });
  it('boardMargin is 5% of the short side, at least 16px', () => {
    expect(boardMargin(595, 842)).toBeCloseTo(29.75); expect(boardMargin(360, 640)).toBe(18); expect(boardMargin(200, 200)).toBe(16);
  });
  it('fitFont shrinks as text grows', () => {
    const steps = [[100, 22], [200, 18], [300, 15]] as const;
    expect(fitFont(40, steps)).toBe(22); expect(fitFont(150, steps)).toBe(18); expect(fitFont(280, steps)).toBe(15); expect(fitFont(5000, steps)).toBe(15);
  });
  it('a 6 degree tilt grows the bounding box', () => {
    const e = rotatedExtent(100, 150, 6); expect(e.w).toBeGreaterThan(100); expect(e.h).toBeGreaterThan(150); expect(rotatedExtent(100, 150, 0)).toEqual({ w: 100, h: 150 });
  });
  it('placeInside keeps the rotated box within the safe box from every direction', () => {
    const box = { minX: 20, minY: 20, maxX: 340, maxY: 620 };
    for (const [x, y] of [[-50, -50], [999, 999], [0, 900], [900, 0], [100, 100]]) {
      const p = placeInside(x, y, 120, 160, 6, box), e = rotatedExtent(120, 160, 6);
      const cx = p.x + 60, cy = p.y + 80;
      expect(cx - e.w / 2).toBeGreaterThanOrEqual(box.minX - 1e-9); expect(cx + e.w / 2).toBeLessThanOrEqual(box.maxX + 1e-9);
      expect(cy - e.h / 2).toBeGreaterThanOrEqual(box.minY - 1e-9); expect(cy + e.h / 2).toBeLessThanOrEqual(box.maxY + 1e-9);
    }
  });
});
