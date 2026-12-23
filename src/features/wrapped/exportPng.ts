import { toBlob } from 'html-to-image';
import { pageCuts } from '../../lib/pdfPages';

// Anything marked data-no-export (buttons, controls) is left out of the rendered image.
const filter = (n: Node) => !(n instanceof HTMLElement && 'noExport' in n.dataset);

/** Renders a node at `pixelRatio`. On phones opens the share sheet (IG Stories etc.); elsewhere downloads. */
export async function exportSlide(node: HTMLElement, name: string, downloadOnly = false, pixelRatio = 3) {
  await document.fonts.ready; // lay the image out with the web fonts, not the fallback (a fallback layout wraps labels differently)
  const blob = await toBlob(node, { pixelRatio, cacheBust: true, filter });
  if (!blob) throw new Error("Couldn't render that image.");
  const file = new File([blob], name, { type: 'image/png' });
  if (!downloadOnly && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** A4 PDF. Tall content (the report) is paged at block boundaries marked `data-pdf-block`, so a card is never split across pages;
 *  each page gets an 8 mm top/bottom margin and the cream paper colour. Fixed-size boards simply end up on one page. */
export async function exportPdf(node: HTMLElement, name: string, pixelRatio: number) {
  await document.fonts.ready;
  const { toPng } = await import('html-to-image');
  const { jsPDF } = await import('jspdf');
  const png = await toPng(node, { pixelRatio, cacheBust: true, filter });
  const img = new Image(); img.src = png; await img.decode();
  const nr = node.getBoundingClientRect();
  const blocks = [...node.querySelectorAll('[data-pdf-block]')].map((el) => {
    const r = el.getBoundingClientRect(); // fractions of the node height are zoom-proof
    return { top: ((r.top - nr.top) / nr.height) * img.height, bottom: ((r.bottom - nr.top) / nr.height) * img.height };
  });
  const MARGIN = 8, PAGE_W = 210, PAGE_H = 297;
  if (!blocks.length) { // a fixed-size board (A4 vision board): one full-bleed page, exactly as designed
    const only = new jsPDF({ unit: 'mm', format: 'a4' });
    only.addImage(png, 'PNG', 0, 0, PAGE_W, Math.min(PAGE_H, (img.height / img.width) * PAGE_W));
    only.save(name); return;
  }
  const usableH = ((PAGE_H - 2 * MARGIN) / PAGE_W) * img.width; // px of the image that fit on one page
  const cuts = pageCuts(blocks, img.height, usableH);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  for (let i = 0; i < cuts.length - 1; i++) {
    const sliceH = Math.ceil(cuts[i + 1] - cuts[i]);
    const c = document.createElement('canvas'); c.width = img.width; c.height = sliceH;
    const ctx = c.getContext('2d')!; ctx.fillStyle = '#FAF6F0'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, cuts[i], img.width, sliceH, 0, 0, img.width, sliceH);
    if (i) pdf.addPage();
    pdf.setFillColor(250, 246, 240); pdf.rect(0, 0, PAGE_W, PAGE_H, 'F');
    pdf.addImage(c.toDataURL('image/png'), 'PNG', 0, MARGIN, PAGE_W, (sliceH / img.width) * PAGE_W);
  }
  pdf.save(name);
}

/** A4 PDF with one page per node (the report's pages): each is rendered on its own and fills its page, so nothing is ever cut or overlapped. */
export async function exportPages(nodes: HTMLElement[], name: string, pixelRatio: number) {
  await document.fonts.ready;
  const { toPng } = await import('html-to-image');
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  for (const [i, n] of nodes.entries()) {
    if (i) pdf.addPage();
    pdf.addImage(await toPng(n, { pixelRatio, cacheBust: true, filter }), 'PNG', 0, 0, 210, 297);
  }
  pdf.save(name);
}
