import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button, Wordmark } from '../../components/ui';
import { GUIDE } from './guideContent';

/** Shown once, right after the teaser: the whole flow in five short slides. */
export function Welcome({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = i === GUIDE.length - 1, g = GUIDE[i];
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-4 py-10">
      <div className="flex items-center justify-between"><Wordmark className="text-2xl" /><button onClick={onDone} className="min-h-11 px-2 text-sm font-bold text-muted hover:text-ink">Skip</button></div>
      <div className="space-y-3 rounded-3xl border border-line bg-card p-6 shadow-card sm:p-8" role="group" aria-label={`Step ${i + 1} of ${GUIDE.length}`}>
        <p className="font-mono text-xs uppercase tracking-widest text-muted">How Two-Gether works · {i + 1} of {GUIDE.length}</p>
        <p className="text-6xl" aria-hidden>{g.emoji}</p>
        <h1 className="font-serif text-3xl font-extrabold">{g.title}</h1>
        <p className="text-lg leading-relaxed">{g.body}</p>
      </div>
      <div className="flex justify-center gap-2" aria-hidden>{GUIDE.map((_, n) => <span key={n} className={`h-2 rounded-full transition-all ${n === i ? 'w-6 bg-terracotta' : 'w-2 bg-edge'}`} />)}</div>
      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" disabled={i === 0} onClick={() => setI(i - 1)} className="inline-flex items-center gap-1"><ArrowLeft size={18} aria-hidden /> Back</Button>
        <Button onClick={() => (last ? onDone() : setI(i + 1))} className="inline-flex items-center gap-1">{last ? "Let's start" : 'Next'} {!last && <ArrowRight size={18} aria-hidden />}</Button>
      </div>
    </main>
  );
}
