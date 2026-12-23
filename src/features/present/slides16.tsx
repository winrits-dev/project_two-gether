import type { ReactNode } from 'react';
import { fitFont } from '../../lib/safeArea';
import { PhotoFrame } from '../scrapbook/PhotoFrame';
import { MAX_PHOTOS } from '../scrapbook/api';
import { Clamp, Scrap, type WrappedData } from '../wrapped/slides';
import { Ransom } from '../wrapped/Ransom';
import { LAYOUTS, type Layout } from '../visionBoard/layouts';
import { badge, type Plan, type PlanItem } from '../report/plan';
import type { compareIcebreakers } from '../together/compare';
import { PLAN_YEAR } from '../../lib/year';
import { VibeCheckComparison } from '../../components/VibeCheck';
import type { SlideId } from './deck';

// 16:9 slides for a laptop, TV or iPad. Fixed palette (like Wrapped) so they look the same in light or dark mode. Never shows money figures.
export const W16 = 1280, H16 = 720;
const C = { cream: '#FAF6F0', ink: '#2B2623', terra: '#D9826C', sage: '#8FA998', butter: '#F4D37B', lav: '#C5B4E3' };

export interface DeckData {
  d: WrappedData;
  rows: { key: string; label: string; emoji: string; a: number; b: number }[];
  ice: ReturnType<typeof compareIcebreakers>;
  plan: Plan;
  layout: Layout;
}

const Frame = ({ bg, dark, children, flush = false }: { bg: string; dark?: boolean; children: ReactNode; flush?: boolean }) => (
  <section data-slide16 className="relative flex flex-col overflow-hidden" style={{ width: W16, height: H16, background: bg, color: dark ? C.cream : C.ink, padding: flush ? 0 : '52px 88px 76px' }}>
    {children}
    {!flush && <p className="absolute font-mono uppercase tracking-[0.25em] opacity-60" style={{ left: 88, bottom: 30, fontSize: 12 }}>Two-Gether</p>}
  </section>
);
const Title = ({ children, sub }: { children: ReactNode; sub?: string }) => (
  <div><h2 className="font-serif font-extrabold leading-none" style={{ fontSize: 60 }}>{children}</h2>{sub && <p className="mt-2 font-hand" style={{ fontSize: 30, opacity: 0.8 }}>{sub}</p>}</div>
);
const TONE = { strong: '🟢 Aligned', check: '🟡 Check in', gap: '🔴 Talk about it' } as const;
const empty = 'You skipped this one, still a plot twist 😉';

export const SLIDES16: Record<SlideId, (x: DeckData) => ReactNode> = {
  cover: ({ d }) => (
    <Frame bg={C.terra} dark>
      <div className="my-auto space-y-6 text-center">
        <Clamp lines={2} className="mx-auto font-hand" style={{ fontSize: fitFont(d.nameA.length + d.nameB.length, [[18, 84], [30, 68], [60, 52]]) }}>{d.nameA} &amp; {d.nameB}</Clamp>
        <h1 className="font-serif font-extrabold leading-none" style={{ fontSize: 132 }}>{d.year} → {d.year + 1}</h1>
        <div className="relative mx-auto w-fit max-w-full">
          <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-28 -translate-x-1/2 -rotate-3" style={{ background: 'rgba(197,180,227,.85)' }} />
          <Scrap bg={C.butter} rot={-2}><p className="font-mono text-xs uppercase tracking-widest">We are</p><Clamp lines={1} className="font-serif font-extrabold" style={{ fontSize: 40 }}>{d.archetype}</Clamp></Scrap>
        </div>
      </div>
    </Frame>
  ),

  ice: ({ ice, d }) => {
    const diff = ice.filter((x) => !x.same), same = ice.filter((x) => x.same);
    const pick = [...diff.slice(0, 2), ...same.slice(0, 2)];
    for (const x of [...diff.slice(2), ...same.slice(2)]) if (pick.length < 4) pick.push(x);
    const label = (x: 'A' | 'B' | 'both') => (x === 'both' ? 'Both of us' : x === 'A' ? d.nameA : d.nameB);
    return (
      <Frame bg={C.cream}>
        <Title sub={ice.length ? `${same.length} of ${ice.length} matched` : undefined}>Who&apos;s more likely…</Title>
        {!pick.length ? <p className="my-auto text-center font-hand" style={{ fontSize: 40 }}>You didn&apos;t answer any of the same ones</p> : (
          <div className="my-auto grid grid-cols-2 gap-6">
            {pick.map(({ q, pa, pb, same: s }, i) => (
              <Scrap key={q.id} rot={i % 2 ? 1 : -1} bg={s ? C.sage : '#fff'}>
                <Clamp lines={2} className="font-serif font-bold" style={{ fontSize: 27, lineHeight: 1.15 }}>{q.emoji} {q.text}</Clamp>
                <Clamp lines={2} className="mt-2" style={{ fontSize: 21 }}><b>{d.nameA}:</b> {label(pa)} · <b>{d.nameB}:</b> {label(pb)}</Clamp>
                <p className="mt-1 font-bold" style={{ fontSize: 18 }}>{s ? '✅ Same answer!' : '🤔 Different takes'}</p>
              </Scrap>
            ))}
          </div>
        )}
      </Frame>
    );
  },

  half: ({ d }) => {
    const a = [d.half.aStart, d.half.bFinish], b = [d.half.bStart, d.half.aFinish];
    const size = (p: (string | undefined)[]) => fitFont((p[0]?.length ?? 0) + (p[1]?.length ?? 0) + 85, [[110, 34], [180, 29], [260, 25], [400, 21]]);
    return (
      <Frame bg={C.lav}>
        <Title>Plot twist &amp; comeback</Title>
        <div className="my-auto grid grid-cols-2 gap-8">
          <Scrap rot={-1.5}><Clamp lines={9} className="font-hand" style={{ fontSize: size(a), lineHeight: 1.2 }}>{a[0] ? <>The hardest plot twist of our {d.year} was… <b>{a[0]}</b> …and we got through it because… <b>{a[1] || '…'}</b></> : empty}</Clamp></Scrap>
          <Scrap rot={1.5} bg={C.cream}><Clamp lines={9} className="font-hand" style={{ fontSize: size(b), lineHeight: 1.2 }}>{b[0] ? <>Our most chaotic memory was… <b>{b[0]}</b> …and the lesson we still laugh about… <b>{b[1] || '…'}</b></> : empty}</Clamp></Scrap>
        </div>
      </Frame>
    );
  },

  archetype: ({ d }) => (
    <Frame bg={C.sage}>
      <Title>How aligned are we?</Title>
      <div className="my-auto grid grid-cols-2 items-center gap-12">
        <div className="text-center"><p className="font-serif font-extrabold leading-none" style={{ fontSize: 210 }}>{d.matchScore === null ? '—' : `${d.matchScore}%`}</p><p className="font-mono uppercase tracking-widest" style={{ fontSize: 18 }}>match score</p></div>
        <div className="space-y-6">
          <Scrap bg={C.butter} rot={-2}><p className="font-mono text-xs uppercase tracking-widest">We are</p><Clamp lines={2} className="font-serif font-extrabold" style={{ fontSize: 44, lineHeight: 1.05 }}>{d.archetype}</Clamp></Scrap>
          {d.topVibe && <Scrap bg={C.lav} rot={2}><p className="font-mono text-xs uppercase tracking-widest">Top vibe</p><Clamp lines={2} className="font-serif font-extrabold" style={{ fontSize: 36 }}>{d.topVibe.emoji} {d.topVibe.label}</Clamp></Scrap>}
        </div>
      </div>
    </Frame>
  ),

  numbers: ({ d, ice }) => {
    const same = ice.filter((x) => x.same).length;
    return (
      <Frame bg={C.cream}>
        <Title>By the numbers</Title>
        <div className="my-auto grid grid-cols-3 gap-8">
          {/* equal-height cards: the label sits at the top, the value is centred in the space that is left */}
          <Scrap rot={-2} className="flex flex-col"><p className="font-mono text-xs uppercase">Photos pinned</p><div className="my-auto"><p className="font-serif font-extrabold" style={{ fontSize: 92 }}>{d.photos.length}<span style={{ fontSize: 40 }}>/{MAX_PHOTOS}</span></p></div></Scrap>
          <Scrap rot={2} bg={C.lav} className="flex flex-col"><p className="font-mono text-xs uppercase">Same answers</p><div className="my-auto"><p className="font-serif font-extrabold" style={{ fontSize: 92 }}>{same}<span style={{ fontSize: 40 }}>/{ice.length}</span></p></div></Scrap>
          <Scrap rot={-1} bg={C.sage} className="flex flex-col"><p className="font-mono text-xs uppercase">Top vibe</p><div className="my-auto"><Clamp lines={3} className="font-serif font-extrabold" style={{ fontSize: 44, lineHeight: 1.1 }}>{d.topVibe ? `${d.topVibe.emoji} ${d.topVibe.label}` : '—'}</Clamp></div></Scrap>
        </div>
      </Frame>
    );
  },

  photos: ({ d }) => (
    <Frame bg={C.sage}>
      <Title>Core memories</Title>
      {d.photos.length === 0 ? <p className="my-auto text-center font-hand text-white" style={{ fontSize: 40 }}>Add photos in the Scrapbook to fill this page</p> : (
        <div className="my-auto flex items-center justify-center gap-8">
          {d.photos.slice(0, 4).map((p, i) => (
            <div key={p.id} style={{ width: 240 }}><PhotoFrame photo={{ ...p, frameStyle: i % 2 ? 'washi-tape' : 'polaroid', rotation: [-4, 3, 4, -3][i] }} /></div>
          ))}
        </div>
      )}
    </Frame>
  ),

  words: ({ d }) => (
    <Frame bg={C.butter}>
      <Title>Gratitude exchange</Title>
      <div className="my-auto grid grid-cols-2 gap-8">
        {[[d.nameA, d.quoteA, 'white', -2], [d.nameB, d.quoteB, C.terra, 2]].map(([n, q, bg, rot]) => (
          <Scrap key={n as string} rot={rot as number} bg={bg === 'white' ? '#fff' : (bg as string)} className={bg === C.terra ? '!text-white' : ''}>
            <Clamp lines={1} className="font-mono text-xs uppercase">{n as string} says</Clamp>
            <Clamp lines={7} className="mt-2 font-hand" style={{ fontSize: fitFont((q as string).length, [[90, 40], [160, 34], [260, 29], [400, 25]]), lineHeight: 1.2 }}>“{q as string}”</Clamp>
          </Scrap>
        ))}
      </div>
    </Frame>
  ),

  vibe: ({ rows, d }) => (
    <Frame bg={C.cream}>
      <Title>Vibe Check</Title>
      <div className="my-auto">
        {rows.length ? <VibeCheckComparison rows={rows} nameA={d.nameA} nameB={d.nameB} layout="wide" scale={1.12} palette="fixed" summary />
          : <p className="text-center font-hand" style={{ fontSize: 36 }}>No shared ratings yet</p>}
      </div>
    </Frame>
  ),

  plan: ({ plan }) => {
    const cols: [string, string, PlanItem[]][] = [['Do first', C.terra, plan.p1], ['Keep steady', C.butter, plan.p2], ['Big dream', C.lav, plan.p3]];
    return (
      <Frame bg={C.cream}>
        <Title sub={`Our ${PLAN_YEAR} plan, in three tiers`}>The Blueprint</Title>
        <div className="my-auto grid grid-cols-3 gap-6">
          {cols.map(([name, bg, items]) => (
            <div key={name} className="rounded-2xl p-5" style={{ background: bg, minHeight: 320 }}>
              <p className="font-mono font-bold uppercase tracking-widest" style={{ fontSize: 16 }}>{name}</p>
              <ul className="mt-3 space-y-3">
                {items.slice(0, 3).map((it) => <li key={it.title} className="rounded-lg px-3 py-2 font-semibold" style={{ background: C.cream, fontSize: 21, lineHeight: 1.2 }}><Clamp lines={2}>{it.title}</Clamp></li>)}
                {!items.length && <li className="font-hand" style={{ fontSize: 28 }}>Nothing here, nice.</li>}
              </ul>
            </div>
          ))}
        </div>
      </Frame>
    );
  },

  vision: ({ d, layout }) => <Frame bg={C.cream} flush>{LAYOUTS[layout].render({ d, w: W16, h: H16, inset: 0, seed: 1 })}</Frame>,

  closing: ({ d }) => (
    <Frame bg={C.ink} dark>
      <Title>Our {d.year + 1} commitment</Title>
      <div className="my-auto grid grid-cols-2 items-center gap-12">
        <div className="space-y-5 text-center">
          <p className="font-mono uppercase tracking-widest" style={{ fontSize: 16 }}>Word of the year</p>
          {d.word ? <Ransom text={d.word} size={d.word.length > 9 ? 44 : 56} /> : <p className="font-hand opacity-70" style={{ fontSize: 36 }}>Pick your word in the app</p>}
          {d.mantra && <Clamp lines={2} className="font-hand leading-tight" style={{ fontSize: 40 }}>“{d.mantra}”</Clamp>}
        </div>
        <ul className="space-y-4">{d.goals.map((g) => <li key={g} className="rounded-lg px-4 py-3 font-semibold" style={{ background: C.cream, color: C.ink, fontSize: 24 }}><Clamp lines={2}>✦ {g}</Clamp></li>)}
          {!d.goals.length && <li className="font-hand opacity-70" style={{ fontSize: 32 }}>Add goals in your plan</li>}</ul>
      </div>
    </Frame>
  ),
};
