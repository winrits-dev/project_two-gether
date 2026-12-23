import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PLAN_YEAR } from '../../lib/year';
import { rng, shuffled, tilt } from '../../lib/rng';
import { boardMargin, lineClamp, placeInside } from '../../lib/safeArea';
import type { YearReviewDoc } from '../../types';
import { PhotoFrame } from '../scrapbook/PhotoFrame';
import type { Photo } from '../scrapbook/api';
import { Ransom } from '../wrapped/Ransom';
import type { WrappedData } from '../wrapped/slides';

export type Layout = YearReviewDoc['visionBoardLayout'];
/** Safe margins in px. Without `safe`, every side gets the print margin and `inset` (a fraction of the height) is reserved at the top. */
export interface Safe { t: number; r: number; b: number; l: number }
export interface BoardProps { d: WrappedData; w: number; h: number; inset: number; seed: number; safe?: Safe }
const padOf = ({ w, h, inset, safe }: BoardProps): Safe => { const m = boardMargin(w, h); return safe ?? { t: h * inset + m, r: m, b: m, l: m }; };

const C = { cream: '#FAF6F0', ink: '#2B2623', terra: '#D9826C', sage: '#8FA998', butter: '#F4D37B', lav: '#C5B4E3' };
const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .45  0 0 0 0 .4  0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";
const CORK = 'radial-gradient(circle at 20% 30%, rgba(110,70,35,.28) 0 2px, transparent 3px) 0 0/14px 14px, radial-gradient(circle at 70% 60%, rgba(255,230,190,.3) 0 2px, transparent 3px) 0 0/19px 19px, #C69C6D';
const PLACEHOLDERS = ['✦', '♥', '★', '✿'];

/** Organic torn outline: jitter on all four edges. */
function torn(r: () => number, n = 9, j = 2.4) {
  const p: string[] = [];
  for (let i = 0; i <= n; i++) p.push(`${((i / n) * 100).toFixed(1)}% ${(r() * j).toFixed(1)}%`);
  for (let i = 1; i <= n; i++) p.push(`${(100 - r() * j).toFixed(1)}% ${((i / n) * 100).toFixed(1)}%`);
  for (let i = n - 1; i >= 0; i--) p.push(`${((i / n) * 100).toFixed(1)}% ${(100 - r() * j).toFixed(1)}%`);
  for (let i = n - 1; i >= 1; i--) p.push(`${(r() * j).toFixed(1)}% ${((i / n) * 100).toFixed(1)}%`);
  return `polygon(${p.join(',')})`;
}

// drop-shadow lives on the wrapper because clip-path on the child would crop a box-shadow.
export function Paper({ r, bg, rot, children, style, tornEdge = true, pad = 6 }: { r: () => number; bg: string; rot: number; children: ReactNode; style?: CSSProperties; tornEdge?: boolean; pad?: number }) {
  return (
    <div style={{ ...style, transform: `rotate(${rot}deg)`, filter: 'drop-shadow(0 4px 5px rgba(43,38,35,0.3))' }}>
      <div style={{ background: bg, clipPath: tornEdge ? torn(r) : undefined, padding: pad, color: C.ink }}>{children}</div>
    </div>
  );
}
const Tape = ({ rot, u, color = C.lav, left = '50%' }: { rot: number; u: number; color?: string; left?: string }) =>
  <span aria-hidden style={{ position: 'absolute', top: -7 * u, left, width: 46 * u, height: 14 * u, background: color, opacity: 0.8, transform: `translateX(-50%) rotate(${rot}deg)`, zIndex: 3 }} />;
const Pin = ({ u }: { u: number }) =>
  <span aria-hidden style={{ position: 'absolute', top: -5 * u, left: '50%', width: 14 * u, height: 14 * u, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #ff9a8a, #b3261e)', boxShadow: '0 2px 3px rgba(0,0,0,.4)', zIndex: 3 }} />;

function Snap({ p, i, frame }: { p?: Photo; i: number; frame: Photo['frameStyle'] }) {
  if (p) return <PhotoFrame photo={{ ...p, rotation: 0, frameStyle: frame }} />;
  return <div className="grid aspect-square w-full place-items-center bg-white/70 text-4xl" style={{ color: C.terra }}>{PLACEHOLDERS[i % 4]}</div>;
}

const unit = (w: number, h: number) => Math.min(w / 360, h / 640);
const GOAL_BG = [C.butter, C.lav, C.sage];


type Box = { minX: number; minY: number; maxX: number; maxY: number };
/** Absolutely positioned piece. It is measured after render (and re-measured on resize, e.g. when web fonts load) and pushed back
 *  inside `box`, tilt included, so long text can never carry it off the paper. */
function SafeSlot({ x, y, w, rot, box, z, children }: { x: number; y: number; w: number; rot: number; box: Box; z?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  const { minX, minY, maxX, maxY } = box;
  useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => setPos((p) => { const n = placeInside(x, y, w, el.offsetHeight, rot, { minX, minY, maxX, maxY }); return Math.abs(n.x - p.x) < 0.5 && Math.abs(n.y - p.y) < 0.5 ? p : n; });
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, [x, y, w, rot, minX, minY, maxX, maxY]);
  return <div ref={ref} data-board-item style={{ position: 'absolute', left: pos.x, top: pos.y, width: w, zIndex: z }}>{children}</div>;
}

function TitleBlock({ d, u, r }: { d: WrappedData; u: number; r: () => number }) {
  return (
    <div style={{ textAlign: 'center', transform: `rotate(${tilt(r) / 3}deg)` }}>
      <Ransom text={String(PLAN_YEAR)} size={46 * u} />
      <div style={{ marginTop: 6 * u }}>{d.word ? <Ransom text={d.word} size={19 * u} /> : <span className="font-hand" style={{ fontSize: 20 * u }}>your word here</span>}</div>
      {d.mantra && <p className="font-hand" style={{ fontSize: 19 * u, marginTop: 4 * u, color: C.ink, ...lineClamp(2) }}>“{d.mantra}”</p>}
    </div>
  );
}

// ---- Paper-Cut Collage + Corkboard share one slot template (x/y/width in % of the SAFE box, so the layout fills it top to bottom at every size) ----
type Slot = { x: number; y: number; w: number };
const PORTRAIT: Record<string, Slot> = {
  title: { x: 2, y: 0, w: 96 }, p0: { x: 7, y: 27, w: 32 }, p1: { x: 57, y: 28, w: 32 }, p2: { x: 15, y: 52, w: 32 }, p3: { x: 53, y: 53, w: 32 },
  g0: { x: 0, y: 78, w: 46 }, g1: { x: 52, y: 79, w: 46 }, g2: { x: 2, y: 88, w: 46 }, tag: { x: 52, y: 88, w: 46 },
};
const LANDSCAPE: Record<string, Slot> = {
  title: { x: 0, y: 4, w: 34 }, p0: { x: 36, y: 2, w: 19 }, p1: { x: 57, y: 14, w: 19 }, p2: { x: 38, y: 50, w: 18 }, p3: { x: 79, y: 2, w: 19 },
  g0: { x: 0, y: 46, w: 32 }, g1: { x: 2, y: 64, w: 31 }, g2: { x: 57, y: 77, w: 21 }, tag: { x: 79, y: 62, w: 21 },
};

function Collage(props: BoardProps & { cork: boolean }) {
  const { d, w, h, inset, seed, cork } = props;
  const r = rng(seed), u = unit(w, h), T = w > h ? LANDSCAPE : PORTRAIT;
  const sf = padOf(props), m = boardMargin(w, h), areaH = h * (1 - inset);
  const box: Box = { minX: sf.l, minY: props.safe ? sf.t : inset > 0 ? m * 0.5 : m, maxX: w - sf.r, maxY: areaH - sf.b };
  const bw = box.maxX - box.minX, bh = box.maxY - box.minY;
  const photos = shuffled(d.photos, r);
  const frames: Photo['frameStyle'][] = cork ? ['polaroid', 'polaroid', 'polaroid', 'polaroid'] : ['torn-paper', 'polaroid', 'washi-tape', 'polaroid'];
  // desired top-left in px (the slot template + a little jitter); SafeSlot corrects it using the measured size
  // the title card has a fixed height, so on short boards the photo band starts below it and squeezes toward the goal notes
  const ts = Math.max(25, Math.min(46, ((cork ? 142 : 125) * u) / bh * 100 + 2));
  const yPct = (k: string) => (w > h || k[0] !== 'p' ? T[k].y : ts + (T[k].y - 25) * ((76 - ts) / 51));
  // portrait photos shrink with the free band (two rows must fit between the title and the notes), so captions are never covered
  const rowFit = 0.9 * ((((76 - ts) / 100) * bh) / 2 / 1.25) / ((T.p0.w / 100) * bw);
  const fit = w > h ? 1 : Math.min(1, bh / (bw * 1.8), rowFit);
  const titleW = (T.title.w / 100) * bw, tu = u * Math.min(1, titleW / (300 * u)); // keep the ransom words on one line in narrow title slots
  // desired top-left in px (the slot template + a little jitter); SafeSlot corrects it using the measured size
  const at = (k: string) => ({ x: box.minX + (T[k].x / 100) * bw + (r() - 0.5) * 0.02 * bw, y: box.minY + (yPct(k) / 100) * bh + (r() - 0.5) * 0.02 * bh, w: (T[k].w / 100) * bw * (k[0] === 'p' ? fit : 1) });
  return (
    <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', background: cork ? CORK : C.cream }}>
      {!cork && <div aria-hidden style={{ position: 'absolute', inset: 0, backgroundImage: GRAIN }} />}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: h * inset }}>
        <SafeSlot {...at('title')} rot={0} box={box} z={10}>
          {cork ? <Paper r={r} bg="#FAF6F0" rot={tilt(r) / 2} tornEdge={false} pad={8 * u}><TitleBlock d={d} u={tu} r={r} /></Paper> : <TitleBlock d={d} u={tu} r={r} />}
        </SafeSlot>
        {[0, 1, 2, 3].map((i) => { const rot = tilt(r); return (
          <SafeSlot key={i} {...at('p' + i)} rot={rot} box={box} z={i + 1}>
            <div style={{ transform: `rotate(${rot}deg)` }}>
              {cork ? <Pin u={u} /> : <Tape u={u} rot={tilt(r)} color={[C.lav, C.butter, C.terra, C.sage][i]} />}
              <Snap p={photos[i]} i={i} frame={frames[i]} />
            </div>
          </SafeSlot>); })}
        {d.goals.slice(0, 3).map((g, i) => { const rot = tilt(r); return (
          <SafeSlot key={g} {...at('g' + i)} rot={rot} box={box} z={9}>
            <div style={{ position: 'relative' }}>
              {cork && <Pin u={u} />}
              <Paper r={r} bg={cork ? '#FAF6F0' : GOAL_BG[i]} rot={rot} tornEdge={!cork} pad={7 * u}>
                <span className="font-mono font-bold" style={{ fontSize: 11 * u, ...lineClamp(3) }}>✦ {g}</span>
              </Paper>
            </div>
          </SafeSlot>); })}
        <SafeSlot {...at('tag')} rot={0} box={box} z={9}>
          <Paper r={r} bg={C.terra} rot={tilt(r) / 2} tornEdge={!cork} pad={7 * u}>
            <span className="block font-serif font-extrabold" style={{ fontSize: 12 * u, color: '#fff', ...lineClamp(2) }}>{d.nameA} &amp; {d.nameB}</span>
            <span className="block font-mono font-normal" style={{ fontSize: 10 * u, color: '#fff', ...lineClamp(2) }}>{d.archetype}</span>
          </Paper>
        </SafeSlot>
      </div>
    </div>
  );
}

// ---- Clean Bento Grid ----
function Bento(props: BoardProps) {
  const { d, w, h, seed } = props;
  const r = rng(seed), u0 = unit(w, h), land = w > h, photos = shuffled(d.photos, r), sf = padOf(props);
  const u = u0 * (land ? 1 : Math.max(0.65, Math.min(1, (h - sf.t - sf.b) / 520))); // short portrait boards (phone wallpaper) get smaller type so nothing is clipped
  const cols = land ? 5 : 2;
  const tile: CSSProperties = { borderRadius: 18 * u, overflow: 'hidden', minHeight: 0 };
  const pic = (i: number) => photos[i]
    ? <img src={photos[i].dataUrl} alt={photos[i].caption} style={{ ...tile, width: '100%', height: '100%', objectFit: 'cover' }} />
    : <div style={{ ...tile, height: '100%', display: 'grid', placeItems: 'center', background: '#fff', color: C.terra, fontSize: 28 * u }}>{PLACEHOLDERS[i % 4]}</div>;
  const goal = (i: number) => <div style={{ ...tile, height: '100%', boxSizing: 'border-box', background: GOAL_BG[i], padding: 12 * u, display: 'flex', alignItems: 'flex-end' }}>
    <span className="font-serif font-extrabold" style={{ fontSize: 15 * u, color: C.ink, ...lineClamp(4) }}>{d.goals[i] ?? '✦ A goal for us'}</span></div>;
  const stats = (
    <div style={{ ...tile, height: '100%', boxSizing: 'border-box', background: C.terra, color: '#fff', padding: 12 * u, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <p className="font-serif font-extrabold" style={{ fontSize: 28 * u, lineHeight: 1 }}>{d.matchScore != null ? `${d.matchScore}%` : '—'}</p>
      <p className="font-mono uppercase" style={{ fontSize: 8 * u, letterSpacing: '.14em' }}>match score</p>
      {d.topVibe && <p className="font-hand" style={{ fontSize: 14 * u, lineHeight: 1.05, marginTop: 2 * u, ...lineClamp(1) }}>{d.topVibe.emoji} {d.topVibe.label}</p>}
    </div>
  );
  // [tile, columns it spans]
  const order: [ReactNode, number][] = land ? [[pic(0), 1], [goal(0), 1], [pic(1), 1], [goal(1), 1], [pic(2), 1], [stats, 1]]
    : [[pic(0), 1], [pic(1), 1], [goal(0), 1], [goal(1), 1], [pic(2), 1], [stats, 1], [goal(2), 2]];
  return (
    <div style={{ width: w, height: h, background: C.cream, padding: `${sf.t}px ${sf.r}px ${sf.b}px ${sf.l}px`, boxSizing: 'border-box' }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: land ? 'repeat(2, 1fr)' : '1.35fr repeat(4, 1fr)', gap: 10 * u, height: '100%' }}>
        <div style={{ ...tile, gridColumn: 'span 2', gridRow: land ? 'span 2' : undefined, background: C.ink, color: C.cream, display: 'grid', placeItems: 'center', textAlign: 'center', padding: 10 * u }}>
          <div style={{ minWidth: 0 }}><p className="font-serif font-extrabold" style={{ fontSize: 54 * u, lineHeight: 1 }}>{PLAN_YEAR}</p>
            <p className="font-mono font-bold" style={{ fontSize: 14 * u, color: C.butter, ...lineClamp(1) }}>{d.word || 'YOUR WORD'}</p>
            {d.mantra && <p className="font-hand" style={{ fontSize: 17 * u, ...lineClamp(2) }}>{d.mantra}</p>}
            {(land || u >= u0 * 0.85) && <p className="font-mono" style={{ fontSize: 9 * u, opacity: 0.8, marginTop: 6 * u, ...lineClamp(3) }}>{d.nameA} &amp; {d.nameB} · {d.archetype}</p>}</div>
        </div>
        {order.map(([t, span], i) => <div key={i} style={{ minHeight: 0, gridColumn: span > 1 ? `span ${span}` : undefined }}>{t}</div>)}
      </div>
    </div>
  );
}

// ---- Film Strip: photo frames on a film strip, each with its own handwritten caption ----
const sprockets = (u: number, vertical: boolean) => `repeating-linear-gradient(${vertical ? 'to bottom' : 'to right'}, transparent 0 ${6 * u}px, #FAF6F0 ${6 * u}px ${12 * u}px, transparent ${12 * u}px ${18 * u}px)`;
function Film(props: BoardProps) {
  const { d, w, h, seed } = props;
  const r = rng(seed), u = unit(w, h), land = w > h, photos = shuffled(d.photos, r), n = land ? 4 : 3, sf = padOf(props);
  const colW = (w - sf.l - sf.r - 14 * u) * 0.54, titleScale = Math.min(1, colW / (250 * u)); // the title fills the column beside the strip, whatever the board size
  const frame = (i: number) => (
    <div key={i} style={{ flex: '1 1 0', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 3 * u }}>
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', border: `${2 * u}px solid #FAF6F0` }}>
        {photos[i] ? <img src={photos[i].dataUrl} alt={photos[i].caption} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <div className="grid h-full place-items-center text-2xl" style={{ background: 'rgba(255,255,255,.15)', color: C.butter }}>{PLACEHOLDERS[i % 4]}</div>}
      </div>
      <p className="font-hand text-center" style={{ fontSize: 15 * u, lineHeight: 1.1, color: C.cream, height: 17 * u, ...lineClamp(1) }}>{photos[i]?.caption || ' '}</p>
    </div>
  );
  const strip = (vertical: boolean) => (
    <div style={{ position: 'relative', background: C.ink, filter: 'drop-shadow(0 5px 6px rgba(0,0,0,.3))', transform: `rotate(${vertical ? -1.5 : -1}deg)`, display: 'flex', flexDirection: vertical ? 'column' : 'row', gap: 8 * u, padding: vertical ? `${10 * u}px ${20 * u}px` : `${20 * u}px ${10 * u}px`, boxSizing: 'border-box', minHeight: 0, ...(vertical ? { height: '100%' } : { flex: 1 }) }}>
      {[0, 1].map((k) => <span key={k} aria-hidden style={{ position: 'absolute', background: sprockets(u, vertical), ...(vertical ? { top: 0, bottom: 0, width: 8 * u, [k ? 'right' : 'left']: 6 * u } : { left: 0, right: 0, height: 8 * u, [k ? 'bottom' : 'top']: 6 * u }) }} />)}
      {Array.from({ length: n }, (_, i) => frame(i))}
    </div>
  );
  const goals = d.goals.slice(0, 3).map((g, i) => (
    <span key={g} className="font-mono font-bold" style={{ position: 'relative', background: GOAL_BG[i], padding: `${5 * u}px ${9 * u}px`, fontSize: 11 * u, color: C.ink, transform: `rotate(${tilt(r) / 2}deg)`, maxWidth: '100%', ...lineClamp(2) }}>✦ {g}</span>));
  const names = <p className="font-mono" style={{ fontSize: 10 * u, color: C.ink, ...lineClamp(2) }}>{d.nameA} &amp; {d.nameB} · {d.archetype}</p>;
  return (
    <div style={{ position: 'relative', width: w, height: h, background: C.lav, overflow: 'hidden', boxSizing: 'border-box', padding: `${sf.t}px ${sf.r}px ${sf.b}px ${sf.l}px`, display: 'flex', flexDirection: land ? 'column' : 'row', gap: 14 * u }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, backgroundImage: GRAIN }} />
      {land ? <>
        <div style={{ position: 'relative', textAlign: 'center' }}><TitleBlock d={d} u={u} r={r} /></div>
        {strip(false)}
        <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap: 8 * u, justifyContent: 'center' }}>{goals}</div>
        <div style={{ position: 'relative', textAlign: 'center' }}>{names}</div>
      </> : <>
        <div style={{ position: 'relative', width: '46%', flexShrink: 0, minHeight: 0 }}>{strip(true)}</div>
        <div style={{ position: 'relative', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 * u }}>
          <TitleBlock d={d} u={u * titleScale} r={r} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 * u }}>{goals}</div>
          {names}
        </div>
      </>}
    </div>
  );
}

// ---- Editorial Poster (type-first) ----
function Poster(props: BoardProps) {
  const { d, w, h, seed } = props;
  const r = rng(seed), u = unit(w, h), land = w > h, photos = shuffled(d.photos, r), sf = padOf(props);
  const hero = photos[0];
  const avail = h - sf.t - sf.b, nGoals = land || avail >= 470 ? 3 : 2, yearPx = (land ? 118 : Math.min(92, (avail / u) * 0.165)) * u; // short boards (phone wallpaper) get a smaller year and two goals
  return (
    <div style={{ width: w, height: h, background: C.cream, color: C.ink, boxSizing: 'border-box', padding: `${sf.t}px ${sf.r}px ${sf.b}px ${sf.l}px`, display: 'flex', flexDirection: land ? 'row' : 'column', gap: 14 * u, position: 'relative', overflow: 'hidden' }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, backgroundImage: GRAIN }} />
      <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0, minHeight: 0, overflow: 'hidden' }}>
        <p className="font-mono uppercase" style={{ flexShrink: 0, fontSize: 9 * u, letterSpacing: '.25em', borderBottom: `1.5px solid ${C.ink}`, paddingBottom: 5 * u, ...lineClamp(2) }}>{d.nameA} &amp; {d.nameB} — The {PLAN_YEAR} issue</p>
        <h1 className="font-serif font-extrabold" style={{ fontSize: yearPx, lineHeight: 0.85, color: C.terra, margin: `${6 * u}px 0`, flexShrink: 0 }}>{PLAN_YEAR}</h1>
        <div><p className="font-mono font-bold uppercase" style={{ fontSize: 20 * u, letterSpacing: '.12em', ...lineClamp(1) }}>{d.word || 'Your word'}</p>
          {d.mantra && <p className="font-hand" style={{ fontSize: 20 * u, ...lineClamp(2) }}>{d.mantra}</p>}</div>
        <ol style={{ margin: `${8 * u}px 0 0`, padding: 0, listStyle: 'none' }}>
          {d.goals.slice(0, nGoals).map((g, i) => <li key={g} className="font-serif font-bold" style={{ fontSize: (land ? 15 : 13) * u, borderTop: `1.5px solid ${C.ink}`, padding: `${4 * u}px 0` }}><span className="font-mono" style={{ fontSize: 10 * u, marginRight: 8 * u }}>0{i + 1}</span><span style={lineClamp(2)}>{g}</span></li>)}
        </ol>
      </div>
      <div style={{ flex: land ? 1 : 'none', height: land ? undefined : '32%', flexShrink: 0, position: 'relative', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
          {hero ? <img src={hero.dataUrl} alt={hero.caption} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.05) saturate(.9)' }} />
            : <div className="grid h-full place-items-center text-5xl" style={{ background: C.sage, color: '#fff' }}>✦</div>}
          <span aria-hidden style={{ position: 'absolute', inset: 7 * u, border: `${1.5 * u}px solid ${C.cream}`, pointerEvents: 'none' }} />
        </div>
        <div className="font-mono" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 * u, background: C.ink, color: C.cream, fontSize: 9 * u, padding: `${4 * u}px ${7 * u}px` }}>
          <span style={{ minWidth: 0, ...lineClamp(1) }}>{d.archetype}</span><span style={{ flexShrink: 0 }}>{PLAN_YEAR}</span></div>
      </div>
    </div>
  );
}

export const LAYOUTS: Record<Layout, { label: string; render: (p: BoardProps) => ReactNode }> = {
  'paper-cut': { label: 'Paper-Cut Collage', render: (p) => <Collage {...p} cork={false} /> },
  'bento-grid': { label: 'Bento Grid', render: (p) => <Bento {...p} /> },
  corkboard: { label: 'Corkboard', render: (p) => <Collage {...p} cork /> },
  'film-strip': { label: 'Film Strip', render: (p) => <Film {...p} /> },
  'editorial-poster': { label: 'Editorial Poster', render: (p) => <Poster {...p} /> },
};
