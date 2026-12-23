import { describe, expect, it } from 'vitest';
import { pageCuts } from '../src/lib/pdfPages';

const blocks = [{ top: 0, bottom: 300 }, { top: 310, bottom: 700 }, { top: 710, bottom: 1100 }, { top: 1110, bottom: 1500 }];

describe('pageCuts', () => {
  it('one page when everything fits', () => expect(pageCuts(blocks, 1500, 2000)).toEqual([0, 1500]));
  it('cuts between blocks, never through one', () => {
    const cuts = pageCuts(blocks, 1500, 800); // page holds 800px
    expect(cuts).toEqual([0, 700, 1500]);
    for (const c of cuts.slice(1, -1)) expect(blocks.some((b) => b.top < c && c < b.bottom)).toBe(false);
  });
  it('a block taller than a page is cut at the page limit (unavoidable) and still makes progress', () => {
    const cuts = pageCuts([{ top: 0, bottom: 2500 }], 2500, 1000);
    expect(cuts).toEqual([0, 1000, 2000, 2500]);
  });
  it('no blocks => plain page-height slices', () => expect(pageCuts([], 2100, 1000)).toEqual([0, 1000, 2000, 2100]));
  it('terminates and is increasing for awkward input', () => {
    const cuts = pageCuts([{ top: 0, bottom: 5 }, { top: 6, bottom: 3000 }], 3000, 1000);
    expect(cuts.every((c, i) => i === 0 || c > cuts[i - 1])).toBe(true); expect(cuts.at(-1)).toBe(3000);
  });
});
