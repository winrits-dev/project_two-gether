import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { PLAN_YEAR, REVIEW_YEAR } from '../../lib/year';

const bar = (w: string, c: string) => <div className={`h-2 rounded-full ${c}`} style={{ width: w }} />;

const SLIDES: { title: string; tag: string; tilt: number; to: string; mock: ReactNode }[] = [
  { title: 'Our answers', tag: 'Side by side, with the fun ones', tilt: 1.5, to: '/together',
    mock: <div className="grid h-full grid-cols-2 gap-2 p-2 text-xs font-semibold">
      {['You', 'Them'].map((w, c) => <div key={w} className="space-y-2"><p className="font-mono uppercase">{w}</p>{[0, 1, 2].map((r) => <div key={r} className={`rounded-lg p-2 ${(r + c) % 2 ? 'bg-butter' : 'bg-sage'}`}>{['Quality time', 'Adventure', 'Rest'][(r + c) % 3]}</div>)}</div>)}</div> },
  { title: `${REVIEW_YEAR} Wrapped`, tag: 'A 6-slide story of your year', tilt: -2, to: '/wrapped',
    mock: <div className="grid h-full place-items-center rounded-2xl bg-terracotta p-4 text-center text-white">
      <div><p className="font-hand text-3xl">Our {REVIEW_YEAR} Era</p><p className="mt-1 text-5xl font-extrabold">87%</p><p className="text-xs">match score</p></div></div> },
  { title: 'Paper-Cut Vision Board', tag: 'Wallpaper & printable poster', tilt: 2, to: '/vision-board',
    mock: <div className="relative h-full">
      <div className="absolute left-2 top-2 h-20 w-24 -rotate-6 bg-butter shadow" />
      <div className="absolute right-3 top-6 h-24 w-20 rotate-3 bg-sage shadow" />
      <div className="absolute bottom-3 left-8 h-16 w-28 rotate-6 bg-lavender shadow" />
      <p className="absolute bottom-6 right-4 rotate-[-4deg] bg-ink px-2 font-serif text-2xl font-extrabold text-canvas">{PLAN_YEAR}</p></div> },
  { title: 'Couple Blueprint Report', tag: 'Where you align, where to talk', tilt: -1, to: '/report',
    mock: <div className="space-y-4 p-2">{['Romance', 'Money', 'Fun'].map((l, i) => <div key={l} className="space-y-1">
      <p className="text-xs font-bold">{l}</p>{bar(['85%', '40%', '70%'][i], 'bg-sage')}{bar(['78%', '75%', '65%'][i], 'bg-terracotta')}</div>)}</div> },
];

/** wide: on laptop the cards fill the row and the height they're given (Home). unlocked: after the reveal they become links. */
export function TeaserCarousel({ wide = false, unlocked = false }: { wide?: boolean; unlocked?: boolean }) {
  const [i, setI] = useState(0);
  return (
    <section aria-label={unlocked ? 'Your outputs' : "What you'll unlock together"} className={`space-y-3 ${wide ? 'lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:space-y-0' : ''}`}>
      <div tabIndex={0} role="region" aria-label="Scroll sideways" className={`hide-scroll -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 py-3 ${wide ? 'lg:mx-0 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-4 lg:grid-rows-[minmax(0,1fr)] lg:overflow-visible lg:px-0 lg:py-2' : ''}`}
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth * 0.8)))}>
        {SLIDES.map((s) => {
          const cls = `relative flex w-[80%] max-w-xs shrink-0 snap-center flex-col rounded-3xl border border-line bg-card p-4 shadow-card ${wide ? 'lg:h-full lg:min-h-0 lg:w-auto lg:max-w-none lg:p-3' : ''}`;
          const inner = (<>
            <div className={`relative h-44 shrink-0 ${wide ? 'lg:h-auto lg:min-h-10 lg:flex-1' : ''}`}>
              <div className={`h-full overflow-hidden rounded-2xl bg-canvas ${unlocked ? '' : 'blur-[3px]'}`} aria-hidden>{s.mock}</div>
              {!unlocked && <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-ink/80 text-canvas" role="img" aria-label="Locked"><Lock size={15} /></span>}
            </div>
            <h3 className={`mt-2 font-serif text-xl font-extrabold leading-tight ${wide ? 'lg:text-lg' : ''}`}>{s.title}</h3>
            <p className={`font-hand text-xl leading-tight text-muted ${wide ? '[@media(max-height:780px)]:lg:hidden' : ''}`}>{s.tag}</p>
          </>);
          return unlocked
            ? <Link key={s.title} to={s.to} style={{ transform: `rotate(${s.tilt}deg)` }} className={`${cls} hover:border-ink/60`}>{inner}</Link>
            : <article key={s.title} style={{ transform: `rotate(${s.tilt}deg)` }} className={cls}>{inner}</article>;
        })}
      </div>
      <div className={`flex justify-center gap-1.5 ${wide ? 'lg:hidden' : ''}`} aria-hidden>
        {SLIDES.map((_, n) => <span key={n} className={`h-2 rounded-full transition-all ${n === i ? 'w-5 bg-terracotta' : 'w-2 bg-line'}`} />)}
      </div>
    </section>
  );
}

export function TeaserScreen({ onDone }: { onDone: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <header className="text-center">
        <p className="font-hand text-2xl text-terracotta">You&apos;re both in! 🎉</p>
        <h1 className="text-3xl font-extrabold">What you&apos;ll unlock together</h1>
      </header>
      <TeaserCarousel />
      <button onClick={onDone}
        className="min-h-11 rounded-2xl bg-terracotta px-5 py-2.5 font-bold text-on-accent shadow-[0_4px_0_rgba(43,38,35,0.22)] active:scale-[0.97]">
        Let&apos;s play →
      </button>
    </main>
  );
}
