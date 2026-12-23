// Dev-only page (stress.html): renders every Wrapped slide and every Vision Board layout/size with worst-case data.
// tests/e2e/layout-bounds.mjs measures it. Not part of the app build.
import { createRoot } from 'react-dom/client';
import './index.css';
import { SLIDES, SLIDE_H, SLIDE_W, type WrappedData } from './features/wrapped/slides';
import { LAYOUTS, type Layout } from './features/visionBoard/layouts';
import { STORY } from './lib/safeArea';
import { ReportBody, type ReportData } from './features/report/ReportBody';
import { badge, buildPlan } from './features/report/plan';
import { VIBES } from './content/questions';
import { SLIDES16, W16, H16, type DeckData } from './features/present/slides16';
import type { SlideId } from './features/present/deck';

const txt = (n: number) => 'Wordy realization about us '.repeat(12).slice(0, n);
const mk = (hue: number) => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; const g = c.getContext('2d')!; g.fillStyle = `hsl(${hue},55%,70%)`; g.fillRect(0, 0, 300, 300); return c.toDataURL('image/png'); };
const FRAMES = ['polaroid', 'washi-tape', 'film-strip', 'torn-paper'] as const;
const photos = Array.from({ length: 20 }, (_, i) => ({ id: 'slot-' + i, dataUrl: mk(i * 18), caption: txt(80), month: '2026-01', tag: 'travel', uploadedBy: 'a', frameStyle: FRAMES[i % 4], rotation: (i % 13) - 6, createdAt: null }) as never);
const normal = new URLSearchParams(location.search).has('normal'); // ?normal=1 renders typical data instead of the worst case
const d: WrappedData = normal ? {
  year: 2026, nameA: 'Mia', nameB: 'Leo', archetype: 'The Chaos Co-pilots', matchScore: 83, topVibe: { label: 'Fun & play', emoji: '🎈' }, photos: photos.slice(0, 5).map((p, i) => ({ ...(p as object), caption: ['Bali', 'Ramen night', 'Our flat', 'Birthday', 'Hike'][i] }) as never),
  half: { aStart: 'we moved cities', bFinish: 'we kept our weekly dates', bStart: 'the airport sprint', aFinish: 'never trust a 4am alarm' }, quoteA: 'You make hard weeks feel small.', quoteB: 'Your calm and your humor.',
  word: 'INTENTIONAL', mantra: 'Softer, braver, together', goals: ['Run a 10K together', 'Japan in spring', 'Cook 24 new recipes'],
} : {
  year: 2026, nameA: 'Alexandria-Maximilian Delacroix', nameB: 'Bartholomew Christopherson III', archetype: 'The Hopeless Romantics', matchScore: 100,
  topVibe: { label: 'Romance & closeness', emoji: '💞' }, photos,
  half: { aStart: txt(280), bFinish: txt(280), bStart: txt(280), aFinish: txt(280) }, quoteA: txt(280), quoteB: txt(280),
  word: 'INTENTIONALITIES', mantra: txt(60), goals: [txt(80), txt(80), txt(80)],
};
const rows = VIBES.map((v, i) => ({ ...v, a: 2 + (i % 2), b: 9 - (i % 3), tone: badge(2 + (i % 2), 9 - (i % 3)) }));
const fin = { savedAmount: 1234567890, debtStatus: 'Prefer not to say, honestly', guiltFreeBudget: 99999999 };
const report: ReportData = { nameA: d.nameA, nameB: d.nameB, archetype: d.archetype, matchScore: 17, rows, quote: { text: txt(140), by: d.nameA }, finA: fin, finB: fin,
  plan: buildPlan(rows, { travel: 40, dates: 30, staycations: 20, gifts: 10 }), added: new Set() };
const ice = Array.from({ length: 5 }, (_, i) => ({ q: { id: 'ib' + i, emoji: '☕', text: txt(120) }, pa: i % 2 ? 'A' : 'both', pb: 'B', same: i % 3 === 0 })) as unknown as DeckData['ice'];
const deck: DeckData = { d, rows, ice, plan: buildPlan(rows, { travel: 40, dates: 30, staycations: 20, gifts: 10 }), layout: 'paper-cut' };
const PRESETS = { phone: [360, 640, 0.28], story: [360, 640, 0], ipad: [512, 384, 0], laptop: [640, 360, 0], a4: [595, 842, 0] } as const;

createRoot(document.getElementById('root')!).render(
  <div style={{ padding: 16, background: '#ddd', display: 'flex', flexWrap: 'wrap', gap: 24 }}>
    <div id="report-story">{<ReportBody v="story" d={report} />}</div>
    <div id="report-editorial">{<ReportBody v="editorial" d={report} />}</div>
    <div id="report-zine">{<ReportBody v="zine" d={report} />}</div>
    <div id="report-bento">{<ReportBody v="bento" d={report} />}</div>
    {(Object.keys(SLIDES16) as SlideId[]).map((id) => <div key={id} id={`pres-${id}`} style={{ width: W16, height: H16 }}>{SLIDES16[id](deck)}</div>)}
    {SLIDES.map((r, i) => <div key={i} id={`slide-${i}`} style={{ width: SLIDE_W, height: SLIDE_H }}>{r(d)}</div>)}
    {(Object.keys(LAYOUTS) as Layout[]).flatMap((l) => Object.entries(PRESETS).map(([p, [w, h, inset]]) => (
      <div key={l + p} id={`board-${l}-${p}`} data-w={w} data-h={h} style={{ width: w, height: h, position: 'relative' }}>{LAYOUTS[l].render({ d, w, h, inset, seed: 7, safe: p === 'story' ? { t: h * STORY.top, b: h * STORY.bottom, l: w * STORY.side, r: w * STORY.side } : undefined })}</div>
    )))}
  </div>,
);
