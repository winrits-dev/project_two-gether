import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import type { Couple } from '../../hooks/useCouple';
import { Button, PageHeader } from '../../components/ui';
import { NextOutput } from '../journey/NextOutput';
import { exportSlide } from './exportPng';
import { SLIDES } from './slides';
import { useWrappedData } from './useWrappedData';
import { PageHint } from '../../components/PageHint';

const W = 360, H = 640, GAP = 16;

function useScale() {
  const calc = () => Math.max(0.5, Math.min(1.5, (innerWidth - (innerWidth >= 768 ? 256 : 0) - 48) / W, (innerHeight - 260) / H));
  const [s, setS] = useState(calc);
  useEffect(() => { const f = () => setS(calc()); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return s;
}

export function Wrapped({ couple }: { couple: Couple }) {
  const { review, data, error, rid } = useWrappedData(couple);
  const [idx, setIdx] = useState(0);
  const [msg, setMsg] = useState('');
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const s = useScale();

  if (review && review.status !== 'revealed') return <main className="grid min-h-dvh place-items-center px-4 text-center"><div><p className="font-hand text-3xl">Not revealed yet</p><Link to="/reveal" className="font-bold text-terracotta">Go to the reveal →</Link></div></main>;
  if (!review || !data) return <p className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">{error || 'Developing the film…'}</p>;

  const run = async (fn: () => Promise<void>) => { setMsg('Rendering…'); try { await fn(); setMsg(''); } catch (e) { setMsg(e instanceof Error ? e.message : 'Export failed.'); } };

  return (
    <main className="w-full space-y-4 px-4 pb-28 pt-0 md:px-8 md:pb-10 lg:px-10">
      <PageHeader hint={<PageHint id="wrapped">Swipe through your 6 slides. Use Share / save slide to send one to your Story, or Save all 6.</PageHint>} kicker="Revealed! 🎉" title={<>Our {review.year} Wrapped</>} actions={<NextOutput current="wrapped" />} />

      <div tabIndex={0} role="region" aria-label="Your 6 Wrapped slides, scroll sideways" className="hide-scroll flex snap-x snap-mandatory gap-4 overflow-x-auto py-3" style={{ gap: GAP }}
        onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / (W * s + GAP)))}>
        {SLIDES.map((render, i) => (
          <div key={i} className="shrink-0 snap-center first:ml-[max(0px,calc(50%-var(--hw)))] last:mr-[max(0px,calc(50%-var(--hw)))]"
            style={{ width: W * s, height: H * s, ['--hw' as string]: `${(W * s) / 2}px` }}>
            <div ref={(el) => { refs.current[i] = el; }} style={{ width: W, height: H, transform: `scale(${s})`, transformOrigin: 'top left' }}
              className="overflow-hidden rounded-2xl shadow-card">{render(data!)}</div>
          </div>
        ))}
      </div>
      <p className="text-center font-mono text-sm text-muted" aria-live="polite">{idx + 1} / {SLIDES.length}</p>

      <div className="flex flex-wrap justify-center gap-2">
        <Button className="inline-flex items-center gap-2" onClick={() => run(() => exportSlide(refs.current[idx]!, `two-gether-wrapped-${idx + 1}.png`))}><Download size={18} /> Share / save slide</Button>
        <Button variant="ghost" onClick={() => run(async () => { for (const [i, n] of refs.current.entries()) await exportSlide(n!, `two-gether-wrapped-${i + 1}.png`, true); })}>Save all 6</Button>
      </div>
      {msg && <p role="status" className="text-center text-sm text-muted">{msg}</p>}

    </main>
  );
}
