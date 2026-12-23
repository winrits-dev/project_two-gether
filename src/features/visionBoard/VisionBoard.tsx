import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { Check, Download, RefreshCw } from 'lucide-react';
import { db } from '../../lib/firebase';
import { bumpDaily } from '../../lib/analytics';
import type { Couple } from '../../hooks/useCouple';
import { Button, Card, PageHeader, Section } from '../../components/ui';
import { STORY } from '../../lib/safeArea';
import { PresentButton } from '../present/Presentation';
import { NextOutput } from '../journey/NextOutput';
import { PLAN_YEAR } from '../../lib/year';
import { exportPdf, exportSlide } from '../wrapped/exportPng';
import { useWrappedData } from '../wrapped/useWrappedData';
import { LAYOUTS, type Layout } from './layouts';
import { PageHint } from '../../components/PageHint';

// w/h are CSS px; ratio scales them to the real export size (phone 1080x1920, iPad 2048x1536, laptop 1920x1080, A4 ~2480x3508 = 300 DPI).
// phone = wallpaper (the top 28% stays clear for the lock-screen clock); story = full height with Instagram-safe margins.
const PRESETS = {
  phone: { label: 'Phone wallpaper', hint: '9:16 · Lock screen', w: 360, h: 640, ratio: 3, inset: 0.28, story: false },
  story: { label: 'Phone story', hint: '9:16 · Instagram', w: 360, h: 640, ratio: 3, inset: 0, story: true },
  ipad: { label: 'iPad', hint: '4:3 · Tablet', w: 512, h: 384, ratio: 4, inset: 0, story: false },
  laptop: { label: 'Laptop', hint: '16:9 · Desktop', w: 640, h: 360, ratio: 3, inset: 0, story: false },
  a4: { label: 'A4 print', hint: 'Print', w: 595, h: 842, ratio: 300 / 72, inset: 0, story: false },
} as const;
type Preset = keyof typeof PRESETS;

/** A tiny drawing of each layout for the picker. */
function Thumb({ id }: { id: Layout }) {
  const box = 'relative h-11 w-9 shrink-0 overflow-hidden rounded-md border border-ink/30';
  const sq = (c: string, st: React.CSSProperties) => <span aria-hidden className="absolute rounded-[2px]" style={{ background: c, ...st }} />;
  if (id === 'bento-grid') return <span aria-hidden className={`${box} grid grid-cols-2 gap-[2px] bg-[#FAF6F0] p-[3px]`}><i className="col-span-2 rounded-[2px] bg-[#2B2623]" /><i className="rounded-[2px] bg-[#D9826C]" /><i className="rounded-[2px] bg-[#F4D37B]" /><i className="rounded-[2px] bg-[#8FA998]" /><i className="rounded-[2px] bg-[#C5B4E3]" /></span>;
  if (id === 'corkboard') return <span aria-hidden className={`${box} bg-[#C69C6D]`}>{sq('#FAF6F0', { left: 3, top: 3, width: 30, height: 9 })}{sq('#fff', { left: 4, top: 16, width: 12, height: 14 })}{sq('#fff', { left: 19, top: 18, width: 12, height: 14 })}{sq('#b3261e', { left: 8, top: 14, width: 4, height: 4, borderRadius: 9 })}</span>;
  if (id === 'film-strip') return <span aria-hidden className={`${box} bg-[#C5B4E3]`}>{sq('#2B2623', { left: 4, top: -2, width: 16, height: 52 })}{sq('#FAF6F0', { left: 7, top: 3, width: 10, height: 10 })}{sq('#FAF6F0', { left: 7, top: 17, width: 10, height: 10 })}{sq('#FAF6F0', { left: 7, top: 31, width: 10, height: 10 })}{sq('#F4D37B', { left: 23, top: 8, width: 10, height: 5 })}{sq('#8FA998', { left: 23, top: 18, width: 10, height: 5 })}</span>;
  if (id === 'editorial-poster') return <span aria-hidden className={`${box} bg-[#FAF6F0]`}>{sq('#D9826C', { left: 4, top: 4, width: 24, height: 10 })}{sq('#2B2623', { left: 4, top: 17, width: 14, height: 2 })}{sq('#2B2623', { left: 4, top: 22, width: 26, height: 1 })}{sq('#8FA998', { left: 4, top: 27, width: 28, height: 13 })}</span>;
  return <span aria-hidden className={`${box} bg-[#FAF6F0]`}>{sq('#D9826C', { left: 5, top: 3, width: 22, height: 6 })}{sq('#fff', { left: 3, top: 13, width: 14, height: 16, transform: 'rotate(-6deg)', boxShadow: '0 1px 2px rgba(0,0,0,.3)' })}{sq('#F4D37B', { left: 18, top: 17, width: 14, height: 16, transform: 'rotate(5deg)' })}{sq('#C5B4E3', { left: 7, top: 34, width: 22, height: 6 })}</span>;
}
// one fixed-size slot for the ✓, so picking an option never changes a tile's layout
const tile = (active: boolean) => `relative flex min-h-14 w-full min-w-0 items-center gap-2 overflow-hidden rounded-2xl border-[1.5px] px-2.5 text-left transition active:scale-[0.98] ${active ? 'border-ink bg-sage/40 shadow-[0_2px_0_rgba(43,38,35,0.25)]' : 'border-edge bg-tray hover:border-ink/60'}`;
const Tick = ({ on }: { on: boolean }) => <span className="absolute right-1.5 top-1.5 grid size-4 place-items-center">{on && <Check size={16} strokeWidth={3} aria-hidden />}</span>;

export function VisionBoard({ couple }: { couple: Couple }) {
  const { review, data, error, rid } = useWrappedData(couple);
  const [preset, setPreset] = useState<Preset>('phone');
  const [seed, setSeed] = useState(1);
  const [msg, setMsg] = useState('');
  const node = useRef<HTMLDivElement>(null);
  const P = PRESETS[preset];
  const calc = () => Math.max(0.4, Math.min(1.6, (innerWidth - (innerWidth >= 768 ? 256 : 0) - (innerWidth >= 1024 ? 500 : 48)) / P.w, (innerHeight - 230) / P.h));
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);

  if (review && review.status !== 'revealed') return <main className="grid min-h-dvh place-items-center px-4 text-center"><div><p className="font-hand text-3xl">Unlocks after the reveal</p><Link to="/reveal" className="font-bold text-terracotta">Go to the reveal →</Link></div></main>;
  if (!review || !data) return <p className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">{error || 'Cutting out the pieces…'}</p>;

  const s = calc();
  const layout: Layout = review.visionBoardLayout;
  const run = async (fn: () => Promise<void>) => {
    setMsg('Rendering…');
    try { await fn(); bumpDaily('visionBoardsExported'); setMsg(''); } catch (e) { setMsg(e instanceof Error ? e.message : 'Export failed.'); }
  };
  const base = `two-gether-vision-board-${preset}`;

  return (
    <main className="w-full space-y-5 px-4 pb-28 pt-0 md:px-8 md:pb-10 lg:px-10">
      <PageHeader hint={<PageHint id="vision">Pick a layout and a size, press Shuffle Layout until you like it, then save it as your wallpaper or print it.</PageHint>} kicker={<>Our {PLAN_YEAR} Main Character Plan</>} title="Vision Board" actions={<><PresentButton section="vision" /><NextOutput current="vision" /></>} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex justify-center">
          <div className="relative shrink-0" style={{ width: P.w * s, height: P.h * s }}>
            <div ref={node} style={{ width: P.w, height: P.h, transform: `scale(${s})`, transformOrigin: 'top left' }} className="overflow-hidden rounded-lg shadow-card">
              {LAYOUTS[layout].render({ d: data, w: P.w, h: P.h, inset: P.inset, seed, safe: P.story ? { t: P.h * STORY.top, b: P.h * STORY.bottom, l: P.w * STORY.side, r: P.w * STORY.side } : undefined })}
            </div>
            {P.inset > 0 && ( // preview-only guide: sits outside the exported node
              <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 grid place-items-center rounded-t-lg border-b-2 border-dashed border-terracotta bg-terracotta/10 font-mono text-xs text-terracotta" style={{ height: P.h * s * P.inset }}>
                clock &amp; widgets safe zone
              </div>
            )}
          </div>
        </div>

        <Card className="space-y-4 !p-4 lg:sticky lg:top-24 md:!p-4">
          <Section title="Layout style">
            <div role="group" aria-label="Layout style" className="grid grid-cols-2 gap-2">
              {(Object.keys(LAYOUTS) as Layout[]).map((l, i, all) => (
                <button key={l} aria-pressed={layout === l} onClick={() => updateDoc(doc(db, 'yearReviews', rid), { visionBoardLayout: l })} className={`${tile(layout === l)} ${i === all.length - 1 && all.length % 2 ? 'col-span-2' : ''}`}>
                  <Thumb id={l} /><span className="min-w-0 flex-1 truncate text-xs font-bold" title={LAYOUTS[l].label}>{LAYOUTS[l].label}</span><Tick on={layout === l} />
                </button>))}
            </div>
          </Section>
          <hr className="border-line" />
          <Section title="Canvas size">
            <div role="group" aria-label="Canvas size" className="grid grid-cols-2 gap-2">
              {(Object.keys(PRESETS) as Preset[]).map((k, i, all) => (
                <button key={k} aria-pressed={preset === k} onClick={() => setPreset(k)} className={`${tile(preset === k)} !min-h-12 ${i === all.length - 1 && all.length % 2 ? 'col-span-2' : ''}`}>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold leading-tight" title={PRESETS[k].label}>{PRESETS[k].label}</span><span className="block truncate text-xs text-muted">{PRESETS[k].hint}</span></span><Tick on={preset === k} />
                </button>))}
            </div>
          </Section>
          <hr className="border-line" />
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Word of the Year</span>
            <span className="flex min-w-0 items-center gap-2"><b className="truncate font-mono">{review.wordOfTheYear || '—'}</b><Link to="/plan" className="whitespace-nowrap text-sm font-bold text-terracotta">Edit →</Link></span>
          </div>
          <div className="space-y-2 border-t border-line pt-4">
            <div className="flex gap-2">
              <Button variant="outline" className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap" onClick={() => setSeed(Math.floor(Math.random() * 1e9))}><RefreshCw size={16} aria-hidden /> Shuffle layout</Button>
              {preset === 'a4' && <Button variant="outline" className="whitespace-nowrap" onClick={() => run(() => exportPdf(node.current!, `${base}.pdf`, P.ratio))}>Save PDF</Button>}
            </div>
            <Button className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap" onClick={() => run(() => exportSlide(node.current!, `${base}.png`, false, P.ratio))}><Download size={18} aria-hidden /> {preset === 'a4' ? 'Save PNG' : 'Share / save'}</Button>
            {msg && <p role="status" className="text-sm text-muted">{msg}</p>}
          </div>
        </Card>
      </div>
    </main>
  );
}
