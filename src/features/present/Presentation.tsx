import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ChevronUp, Maximize2, Minimize2, Play, X } from 'lucide-react';
import type { Couple } from '../../hooks/useCouple';
import { Popover } from '../../components/Popover';
import { OutputGate } from '../journey/OutputGate';
import { useReadiness } from '../journey/ReadinessProvider';
import type { OutputId } from '../journey/readiness';
import { coupleStats } from '../reveal/stats';
import { buildPlan } from '../report/plan';
import { compareIcebreakers } from '../together/compare';
import { useWrappedData } from '../wrapped/useWrappedData';
import { deckFor, SLIDE_TITLES, type DeckOutput } from './deck';
import { H16, SLIDES16, W16, type DeckData } from './slides16';

/** "▶ Present" for the header of an output page: plays just this page's slides. (The whole year is "Present our year" on Home.) */
export function PresentButton({ section }: { section: OutputId }) {
  const { pathname } = useLocation();
  return (
    <Link to={`/present/${section}`} state={{ from: pathname }} className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-[1.5px] border-edge bg-tray px-3 font-bold hover:border-ink/60 sm:px-4">
      <Play size={16} aria-hidden /><span className="sr-only sm:not-sr-only">Present</span></Link>
  );
}

const OUTPUTS: OutputId[] = ['answers', 'wrapped', 'report', 'vision'];
/** /present and /present/:output: each deck opens only once what it shows is ready (the same rule as the output pages). */
export function PresentRoute({ couple, full }: { couple: Couple; full?: boolean }) {
  const { output } = useParams();
  if (full) return <OutputGate id="answers"><Presentation couple={couple} output="full" /></OutputGate>;
  if (!OUTPUTS.includes(output as OutputId)) return <Navigate to="/" replace />;
  return <OutputGate id={output as OutputId}><Presentation couple={couple} output={output as OutputId} /></OutputGate>;
}

const btn = 'grid size-12 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/25 disabled:opacity-30';

export function Presentation({ couple, output }: { couple: Couple; output: DeckOutput }) {
  const { review, data, raw, error } = useWrappedData(couple);
  const { outputs } = useReadiness();
  const nav = useNavigate();
  const loc = useLocation();
  const stage = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();
  const [i, setI] = useState(0);
  const [chrome, setChrome] = useState(true);
  const [full, setFull] = useState(false);
  const [size, setSize] = useState({ w: innerWidth, h: innerHeight });

  const ids = useMemo(() => deckFor(output, { answers: outputs.answers.ready, wrapped: outputs.wrapped.ready, report: outputs.report.ready, vision: outputs.vision.ready }), [output, outputs]);
  const last = ids.length - 1, at = Math.min(i, last);
  const go = (n: number) => setI(Math.max(0, Math.min(last, n)));
  const exit = () => nav((loc.state as { from?: string } | null)?.from ?? '/');
  const toggleFull = () => { try { if (document.fullscreenElement) void document.exitFullscreen(); else void stage.current?.requestFullscreen?.(); } catch { /* not supported here */ } };

  const wake = () => { setChrome(true); clearTimeout(hideTimer.current); hideTimer.current = setTimeout(() => setChrome(false), 2500); };
  useEffect(() => { wake(); return () => clearTimeout(hideTimer.current); }, []);
  useEffect(() => { const f = () => setSize({ w: innerWidth, h: innerHeight }); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  useEffect(() => { stage.current?.focus(); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); go(at + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(at - 1); }
      else if (k === 'Home') go(0);
      else if (k === 'End') go(last);
      else if (k === 'f' || k === 'F') toggleFull();
      else if (k === 'Escape') exit();
      else return;
      wake();
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  });

  const shell = (children: React.ReactNode) => <div ref={stage} tabIndex={-1} className="fixed inset-0 z-50 overflow-hidden bg-[#1b1816] outline-none">{children}</div>;
  if (!review || !data || !raw) return shell(<p className="grid h-full place-items-center font-hand text-3xl text-white/80">{error || 'Setting up the stage…'}</p>);

  const st = coupleStats(raw.a, raw.b);
  const deck: DeckData = { d: data, rows: st.rows, ice: compareIcebreakers(raw.a, raw.b), plan: buildPlan(st.rows, raw.split), layout: review.visionBoardLayout };
  const id = ids[at], scale = Math.min(size.w / W16, size.h / H16);
  const chromeCls = `transition-opacity duration-300 focus-within:opacity-100 ${chrome ? 'opacity-100' : 'pointer-events-none opacity-0'}`;

  return shell(
    <div onMouseMove={wake} onPointerDown={wake} className="h-full w-full"
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const x = touchX.current; touchX.current = null; if (x === null) return; const dx = e.changedTouches[0].clientX - x; if (Math.abs(dx) > 50) go(at + (dx < 0 ? 1 : -1)); }}>
      <div className="absolute left-1/2 top-1/2 overflow-hidden rounded-sm shadow-2xl" style={{ width: W16 * scale, height: H16 * scale, transform: 'translate(-50%, -50%)' }}>
        <div key={id} className="tg-slide-in" style={{ width: W16, height: H16, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{SLIDES16[id](deck)}</div>
      </div>

      {/* big click zones at the edges: the visible buttons below do the same for keyboards and screen readers */}
      <button tabIndex={-1} aria-hidden onClick={() => go(at - 1)} className="absolute inset-y-16 left-0 w-[12%] cursor-w-resize" />
      <button tabIndex={-1} aria-hidden onClick={() => go(at + 1)} className="absolute inset-y-16 right-0 w-[12%] cursor-e-resize" />

      <p className="sr-only" role="status" aria-live="polite">Slide {at + 1} of {ids.length}: {SLIDE_TITLES[id]}</p>

      <div className={`absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-black/60 to-transparent p-4 ${chromeCls}`}>
        <p className="truncate font-bold text-white/90">{SLIDE_TITLES[id]}</p>
        <div className="flex gap-2">
          <button onClick={toggleFull} aria-label={full ? 'Leave full screen' : 'Full screen'} className={btn}>{full ? <Minimize2 size={20} aria-hidden /> : <Maximize2 size={20} aria-hidden />}</button>
          <button onClick={exit} aria-label="Exit presentation" className={btn}><X size={22} aria-hidden /></button>
        </div>
      </div>

      <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-4 pb-4 pt-8 ${chromeCls}`}>
        <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
          <button onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous slide" className={btn}><ChevronLeft size={22} aria-hidden /></button>
          <div className="min-w-0 flex-1 space-y-2">
            <Popover label="Jump to a slide" placement="up" buttonClassName="mx-auto flex min-h-11 items-center gap-1 rounded-full bg-white/10 px-4 font-mono text-sm text-white hover:bg-white/25" panelClassName="!right-auto w-72 max-h-72 scroll-quiet overflow-y-auto"
              button={() => <>{at + 1} / {ids.length} <ChevronUp size={16} aria-hidden /></>}>
              {(close) => <ol aria-label="Slides">{ids.map((s, n) => <li key={s}><button onClick={() => { go(n); close(); }} aria-current={n === at ? 'true' : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-bold hover:bg-tray ${n === at ? 'bg-sage/40' : ''}`}><span className="w-6 font-mono text-xs text-muted">{n + 1}</span>{SLIDE_TITLES[s]}</button></li>)}</ol>}
            </Popover>
            <div className="h-1 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-label="Deck progress" aria-valuemin={1} aria-valuemax={ids.length} aria-valuenow={at + 1}><div className="h-full rounded-full bg-white/80 transition-all" style={{ width: `${((at + 1) / ids.length) * 100}%` }} /></div>
          </div>
          <button onClick={() => go(at + 1)} disabled={at === last} aria-label="Next slide" className={btn}><ChevronRight size={22} aria-hidden /></button>
        </div>
      </div>
    </div>,
  );
}
