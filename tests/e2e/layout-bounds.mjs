// Renders stress.html (worst-case text, names and photos) and checks nothing leaves the "paper".
// Usage: npm run dev (another terminal), then: node tests/e2e/layout-bounds.mjs
import { chromium } from 'playwright-core';
import { readdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const root = join(homedir(), 'Library/Caches/ms-playwright');
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root).sort().reverse()) {
    for (const sub of readdirSync(join(root, d))) { const p = join(root, d, sub, 'chrome-headless-shell'); if (existsSync(p)) return p; }
  }
}
const b = await chromium.launch({ executablePath: findChrome() });
const page = await b.newPage({ viewport: { width: 1800, height: 1200 } });
await page.goto(`${BASE}/stress.html`); await page.waitForTimeout(2500);

if (process.env.SELFTEST) { // deliberately break two layouts: the checker must flag exactly these
  await page.evaluate(() => {
    const t = document.querySelector('#slide-1 [data-slide] p'); t.style.position = 'relative'; t.style.left = '260px';
    const it = document.querySelector('#board-corkboard-ipad [data-board-item]'); it.style.left = '-60px';
  });
}
const report = await page.evaluate(() => {
  const out = [];
  // The part of an element you can actually see: clipped by any ancestor with overflow hidden, up to (not including) the paper itself.
  const visible = (e, stop) => { let r = e.getBoundingClientRect(), a = e.parentElement; let box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; while (a && a !== stop) { const o = getComputedStyle(a); if (o.overflow !== 'visible') { const q = a.getBoundingClientRect(); box = { left: Math.max(box.left, q.left), top: Math.max(box.top, q.top), right: Math.min(box.right, q.right), bottom: Math.min(box.bottom, q.bottom) }; } a = a.parentElement; } return { ...box, width: box.right - box.left, height: box.bottom - box.top }; };
  const leafOrItem = (root) => [...root.querySelectorAll('*')].filter((e) => !e.children.length || e.hasAttribute('data-board-item') || e.tagName === 'IMG');
  // slides: Story safe zone (top 10%, bottom 12%, sides 8%) with 10px slack for tilted scraps; the brand footer is exempt
  const slides = [...[0, 1, 2, 3, 4, 5].map((i) => [`wrapped slide ${i + 1}`, document.querySelector(`#slide-${i} [data-slide]`)]),
    ...[...document.querySelectorAll('#report-story [data-story-slide]')].map((el, i) => [`report story slide ${i + 1}`, el])];
  for (const [name, s] of slides) {
    const sr = s.getBoundingClientRect(), bad = [];
    const box = { l: sr.left + 360 * 0.08 - 10, r: sr.right - 360 * 0.08 + 10, t: sr.top + 640 * 0.1 - 10, b: sr.bottom - 640 * 0.12 + 10 };
    for (const e of leafOrItem(s)) {
      if (e.closest('[class*="tracking-[0.25em]"]') && e.textContent.trim() === 'Two-Gether') continue;
      const r = visible(e, s); if (!(r.width > 0) || !(r.height > 0)) continue;
      if (r.left < box.l || r.right > box.r || r.top < box.t || r.bottom > box.b) bad.push(`${e.tagName.toLowerCase()} "${(e.textContent || '').slice(0, 24)}" [${Math.round(r.left - sr.left)},${Math.round(r.top - sr.top)} → ${Math.round(r.right - sr.left)},${Math.round(r.bottom - sr.top)}]`);
    }
    out.push({ name, overflow: s.scrollHeight > s.clientHeight + 1 || s.scrollWidth > s.clientWidth + 1, bad });
  }
  // presentation slides (16:9): nothing may spill, and text keeps 48px side / 32px top / 56px bottom margins. Vision is a full-bleed board, checked with the boards.
  for (const el of document.querySelectorAll('[id^="pres-"]')) {
    if (el.id === 'pres-vision') continue;
    const s = el.querySelector('[data-slide16]'), sr = s.getBoundingClientRect(), bad = [];
    for (const e of leafOrItem(s)) {
      if (e.textContent.trim() === 'Two-Gether') continue;
      const r = visible(e, s); if (!(r.width > 0) || !(r.height > 0)) continue;
      if (r.left < sr.left + 48 || r.right > sr.right - 48 || r.top < sr.top + 32 || r.bottom > sr.bottom - 56) bad.push(`${e.tagName.toLowerCase()} "${(e.textContent || '').slice(0, 24)}" [${Math.round(r.left - sr.left)},${Math.round(r.top - sr.top)} → ${Math.round(r.right - sr.left)},${Math.round(r.bottom - sr.top)}]`);
    }
    out.push({ name: el.id.replace('pres-', 'presentation slide: '), overflow: s.scrollHeight > s.clientHeight + 1 || s.scrollWidth > s.clientWidth + 1, bad });
  }
  // report pages (zine, bento, editorial): fixed A4 pages. Nothing may spill past the page (preview and saved file are the same node),
  // text keeps 12px at the sides and clear of the footer, and items must not overlap each other.
  for (const v of ['zine', 'bento', 'editorial']) {
    for (const [pi, pg] of [...document.querySelectorAll(`#report-${v} [data-report-page]`)].entries()) {
      const pr = pg.getBoundingClientRect(), bad = [];
      for (const e of leafOrItem(pg)) {
        if (e.textContent.trim() === 'Two-Gether') continue;
        const r = visible(e, pg); if (!(r.width > 0) || !(r.height > 0)) continue;
        if (r.left < pr.left + 12 || r.right > pr.right - 12 || r.bottom > pr.bottom - 36) bad.push(`${e.tagName.toLowerCase()} "${(e.textContent || '').slice(0, 24)}" [${Math.round(r.left - pr.left)},${Math.round(r.top - pr.top)} → ${Math.round(r.right - pr.left)},${Math.round(r.bottom - pr.top)}] of ${Math.round(pr.width)}x${Math.round(pr.height)}`);
      }
      for (const l of pg.querySelectorAll('[title]')) if (l.scrollWidth > l.clientWidth + 1 || l.getBoundingClientRect().height > parseFloat(getComputedStyle(l).lineHeight || '24') * 1.6) bad.push(`label "${l.textContent.slice(0, 24)}" is cut off or wraps`);
      out.push({ name: `report ${v} page ${pi + 1}`, overflow: pg.scrollHeight > pg.clientHeight + 1 || pg.scrollWidth > pg.clientWidth + 1, bad });
    }
  }
  // boards: every visible leaf must keep at least half of the print margin from each edge
  for (const el of document.querySelectorAll('[id^="board-"]')) {
    const w = +el.dataset.w, h = +el.dataset.h, br = el.getBoundingClientRect(), m = Math.max(16, Math.min(w, h) * 0.05) * 0.5, bad = [];
    for (const e of leafOrItem(el)) {
      const r = visible(e, el.firstElementChild?.parentElement === el ? el : el); if (!(r.width > 0) || !(r.height > 0)) continue;
      if (r.width >= br.width * 0.9 && r.height >= br.height * 0.9) continue; // full-bleed paper / grain
      if (r.left < br.left + m || r.right > br.right - m || r.top < br.top + (el.id.endsWith('phone') ? 0 : m) || r.bottom > br.bottom - m)
        bad.push(`${e.tagName.toLowerCase()} "${(e.textContent || '').slice(0, 20)}" [${Math.round(r.left - br.left)},${Math.round(r.top - br.top)} → ${Math.round(r.right - br.left)},${Math.round(r.bottom - br.top)}] of ${w}x${h}`);
    }
    out.push({ name: el.id, overflow: false, bad });
  }
  return out;
});

let failures = 0;
for (const r of report) {
  const ok = !r.overflow && !r.bad.length; if (!ok) failures++;
  console.log(ok ? 'PASS' : 'FAIL', r.name, r.overflow ? '(content overflows the paper)' : '', r.bad.slice(0, 4).join(' | '), r.bad.length > 4 ? `… +${r.bad.length - 4} more` : '');
}
await page.screenshot({ path: process.env.SHOT ?? 'stress.png', fullPage: true });
if (process.env.SHOTDIR) for (const r of report.filter((x) => x.bad.length || x.overflow)) { const el = await page.$(r.name.startsWith('board') ? `#${r.name}` : `#slide-${+r.name.split(' ').pop() - 1}`); await el?.screenshot({ path: `${process.env.SHOTDIR}/fail-${r.name.replace(/\s+/g, '-')}.png` }); }
console.log(failures ? `\n${failures} of ${report.length} FAILED` : `\nall ${report.length} layouts stay inside the paper`);
await b.close(); process.exit(failures ? 1 : 0);
