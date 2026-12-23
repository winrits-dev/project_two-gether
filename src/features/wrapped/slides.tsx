import type { CSSProperties, ReactNode } from 'react';
import { fitFont, STORY } from '../../lib/safeArea';
import { PhotoFrame } from '../scrapbook/PhotoFrame';
import { MAX_PHOTOS, type Photo } from '../scrapbook/api';
import { Ransom } from './Ransom';

// Fixed palette (not theme tokens) so exported PNGs look the same in light or dark mode. Never shows ₱ figures.
export interface WrappedData {
  year: number; nameA: string; nameB: string; archetype: string; matchScore: number | null;
  topVibe: { label: string; emoji: string } | null; photos: Photo[];
  half: { aStart?: string; bFinish?: string; bStart?: string; aFinish?: string };
  quoteA: string; quoteB: string; word: string; mantra: string; goals: string[];
}

export const SLIDE_W = 360, SLIDE_H = 640;
// 1080x1920 Story: keep the top 10% and bottom 12% clear of Instagram's UI, and 8% on the sides.
export const SLIDE_PAD = { top: Math.round(SLIDE_H * STORY.top), bottom: Math.round(SLIDE_H * STORY.bottom), side: Math.round(SLIDE_W * STORY.side) };

const Slide = ({ bg, children, dark }: { bg: string; children: ReactNode; dark?: boolean }) => (
  <section data-slide className="relative flex flex-col overflow-hidden" style={{ width: SLIDE_W, height: SLIDE_H, background: bg, color: dark ? '#FAF6F0' : '#2B2623', padding: `${SLIDE_PAD.top}px ${SLIDE_PAD.side}px ${SLIDE_PAD.bottom}px` }}>
    {children}
    <p className="absolute inset-x-0 text-center font-mono text-[10px] uppercase tracking-[0.25em] opacity-60" style={{ bottom: SLIDE_PAD.bottom - 26 }}>Two-Gether</p>
  </section>
);
export const Scrap = ({ children, rot = 0, bg = '#fff', className = '' }: { children: ReactNode; rot?: number; bg?: string; className?: string }) => (
  <div className={`rounded-md p-4 shadow-[0_6px_14px_rgba(43,38,35,0.2)] ${className}`} style={{ background: bg, transform: `rotate(${rot}deg)`, color: '#2B2623' }}>{children}</div>
);
/** Cap a block of user text at N lines (with an ellipsis) so it can never push past the slide. */
export const Clamp = ({ lines, children, className = '', style }: { lines: number; children: ReactNode; className?: string; style?: CSSProperties }) => (
  <p className={className} style={{ display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere', ...style }}>{children}</p>
);
const empty = 'You skipped this one, still a plot twist 😉';
const TEXT_STEPS = [[110, 22], [180, 19], [260, 16], [400, 14]] as const;
const Title = ({ children }: { children: ReactNode }) => <h2 className="font-serif text-3xl font-extrabold leading-tight">{children}</h2>;

export const SLIDES: ((d: WrappedData) => ReactNode)[] = [
  (d) => (
    <Slide bg="#D9826C" dark>
      <div className="my-auto space-y-6 text-center">
        <Clamp lines={3} className="font-hand" style={{ fontSize: fitFont(d.nameA.length + d.nameB.length, [[18, 30], [30, 25], [60, 21]]) }}>{d.nameA} &amp; {d.nameB}</Clamp>
        <h2 className="font-serif text-6xl font-extrabold leading-none">Our {d.year} Era</h2>
        <div className="relative mx-auto w-fit max-w-full">
          <span aria-hidden className="absolute -top-3 left-1/2 h-5 w-20 -translate-x-1/2 -rotate-3 bg-[#C5B4E3]/80" />
          <Scrap bg="#F4D37B" rot={-2}><p className="font-mono text-[10px] uppercase tracking-widest">We are</p><p className="font-serif text-2xl font-extrabold">{d.archetype}</p></Scrap>
        </div>
      </div>
    </Slide>
  ),
  (d) => (
    <Slide bg="#FAF6F0">
      <Title>By the numbers</Title>
      <div className="my-auto space-y-5">
        <Scrap rot={-2} bg="#fff"><p className="font-mono text-xs uppercase">Photos pinned</p><p className="font-serif text-5xl font-extrabold">{d.photos.length}<span className="text-2xl">/{MAX_PHOTOS}</span></p></Scrap>
        <Scrap rot={2} bg="#C5B4E3"><p className="font-mono text-xs uppercase">Top vibe</p><p className="font-serif text-3xl font-extrabold">{d.topVibe ? `${d.topVibe.emoji} ${d.topVibe.label}` : '—'}</p></Scrap>
        <Scrap rot={-1} bg="#8FA998"><p className="font-mono text-xs uppercase">Match score</p><p className="font-serif text-6xl font-extrabold">{d.matchScore === null ? '—' : `${d.matchScore}%`}</p></Scrap>
      </div>
    </Slide>
  ),
  (d) => (
    <Slide bg="#8FA998">
      <Title><span className="text-white">Core memories</span></Title>
      {/* 302px of content width; photos are 130px wide so a ±5° tilt still stays inside the side margin */}
      <div className="relative mx-auto my-auto w-full" style={{ height: 392 }}>
        {d.photos.length === 0 && <p className="mt-24 text-center font-hand text-3xl text-white">Add photos in the Scrapbook to fill this page</p>}
        {d.photos.slice(0, 4).map((p, i) => (
          <div key={p.id} className="absolute" style={{ width: 130, left: [2, 166, 2, 166][i], top: [0, 30, 186, 216][i] }}>
            <PhotoFrame photo={{ ...p, frameStyle: i % 2 ? 'washi-tape' : 'polaroid', rotation: [-5, 4, 3, -4][i] }} />
          </div>
        ))}
      </div>
    </Slide>
  ),
  (d) => {
    const a = [d.half.aStart, d.half.bFinish], b = [d.half.bStart, d.half.aFinish];
    const size = (p: (string | undefined)[]) => fitFont((p[0]?.length ?? 0) + (p[1]?.length ?? 0) + 85, TEXT_STEPS);
    return (
      <Slide bg="#C5B4E3">
        <Title>Plot twist &amp; comeback</Title>
        <div className="my-auto space-y-4">
          <Scrap rot={-1.5}><Clamp lines={9} className="font-hand" style={{ fontSize: size(a), lineHeight: 1.2 }}>{a[0] ? <>The hardest plot twist of our {d.year} was… <b>{a[0]}</b> …and we got through it because… <b>{a[1] || '…'}</b></> : empty}</Clamp></Scrap>
          <Scrap rot={1.5} bg="#FAF6F0"><Clamp lines={9} className="font-hand" style={{ fontSize: size(b), lineHeight: 1.2 }}>{b[0] ? <>Our most chaotic memory was… <b>{b[0]}</b> …and the lesson we still laugh about… <b>{b[1] || '…'}</b></> : empty}</Clamp></Scrap>
        </div>
      </Slide>
    );
  },
  (d) => (
    <Slide bg="#F4D37B">
      <Title>Gratitude exchange</Title>
      <div className="my-auto space-y-4">
        <Scrap rot={-2}><Clamp lines={1} className="font-mono text-[10px] uppercase">{d.nameA} says</Clamp><Clamp lines={9} className="mt-1 font-hand" style={{ fontSize: fitFont(d.quoteA.length, TEXT_STEPS), lineHeight: 1.2 }}>“{d.quoteA}”</Clamp></Scrap>
        <Scrap rot={2} bg="#D9826C" className="!text-white"><Clamp lines={1} className="font-mono text-[10px] uppercase">{d.nameB} says</Clamp><Clamp lines={9} className="mt-1 font-hand" style={{ fontSize: fitFont(d.quoteB.length, TEXT_STEPS), lineHeight: 1.2 }}>“{d.quoteB}”</Clamp></Scrap>
      </div>
    </Slide>
  ),
  (d) => (
    <Slide bg="#2B2623" dark>
      <Title>Next up: {d.year + 1}</Title>
      <div className="my-auto space-y-5 text-center">
        <div><p className="mb-2 font-mono text-[10px] uppercase tracking-widest">Word of the year</p>
          {d.word ? <Ransom text={d.word} size={d.word.length > 9 ? 24 : 30} /> : <p className="font-hand text-2xl opacity-70">Pick your word in the app</p>}</div>
        {d.mantra && <Clamp lines={2} className="font-hand text-2xl leading-tight">“{d.mantra}”</Clamp>}
        <ul className="space-y-2 text-left">{d.goals.map((g) => <li key={g} className="rounded-md bg-[#FAF6F0] px-3 py-2 text-sm font-semibold text-[#2B2623]"><Clamp lines={2}>✦ {g}</Clamp></li>)}</ul>
      </div>
    </Slide>
  ),
];
