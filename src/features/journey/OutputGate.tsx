import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, Circle, Lock } from 'lucide-react';
import { Card } from '../../components/ui';
import { useReadiness } from './ReadinessProvider';
import { OUTPUT_INFO, type OutputId } from './readiness';

/** Shows the output when everything it needs exists; otherwise a checklist of what is missing, each with a button that goes and does it. */
export function OutputGate({ id, children }: { id: OutputId; children: ReactNode }) {
  const { loading, outputs } = useReadiness();
  if (loading) return <p className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">One moment…</p>;
  const { ready, needs } = outputs[id];
  if (ready) return <>{children}</>;
  const info = OUTPUT_INFO[id], done = needs.filter((n) => n.done).length, first = needs.find((n) => !n.done)!;
  return (
    <main className="grid min-h-[70dvh] w-full place-items-center px-4 pb-28 pt-6 md:px-8 md:pb-10">
      <Card className="w-full max-w-xl space-y-5">
        <div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl border-[1.5px] border-edge bg-tray" aria-hidden><Lock size={22} /></span>
          <div><p className="font-hand text-xl text-terracotta">Not ready yet</p><h1 className="text-2xl font-extrabold">{info.title}</h1></div></div>
        <p className="text-muted">{info.blurb} It opens once you&apos;ve given it what it needs ({done} of {needs.length} done):</p>
        <ul className="space-y-2" aria-label="What's missing">
          {needs.map((n) => (
            <li key={n.id} className={`flex items-center gap-3 rounded-2xl border p-3 ${n.done ? 'border-ink/30 bg-sage/30' : 'border-edge bg-tray'}`}>
              {n.done ? <Check size={20} strokeWidth={3} aria-label="Done" /> : <Circle size={20} aria-label="Not done yet" />}
              <span className={`flex-1 font-semibold ${n.done ? 'line-through opacity-70' : ''}`}>{n.label}</span>
              {!n.done && <Link to={n.to} className="inline-flex min-h-11 items-center rounded-xl border-[1.5px] border-ink bg-terracotta px-3 text-sm font-bold text-on-accent">{n.cta}</Link>}
            </li>
          ))}
        </ul>
        <Link to={first.to} className="flex min-h-12 items-center justify-center rounded-2xl bg-terracotta px-5 font-bold text-on-accent shadow-[0_4px_0_rgba(43,38,35,0.22)]">{first.cta} →</Link>
      </Card>
    </main>
  );
}
