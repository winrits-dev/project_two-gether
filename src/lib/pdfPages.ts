export interface Block { top: number; bottom: number }

/** Page boundaries (px from the top of a tall image) so that no block is cut in half unless it is taller than a whole page.
 *  Returns [0, cut1, cut2, ..., total]. */
export function pageCuts(blocks: Block[], total: number, pageH: number): number[] {
  const cuts = [0];
  let start = 0;
  while (total - start > pageH + 0.5) {
    const limit = start + pageH;
    // the lowest block edge that still fits on this page (and moves us forward)
    const fits = blocks.filter((b) => b.bottom <= limit + 0.5 && b.bottom > start + 1).map((b) => b.bottom);
    const cut = fits.length ? Math.max(...fits) : limit;
    cuts.push(cut);
    start = cut;
  }
  cuts.push(total);
  return cuts;
}
