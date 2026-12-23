import { useState } from 'react';
import { Link } from 'react-router-dom';
import { REFLECTION_BY_ID, HALF_PROMPTS } from '../../content/questions';
import type { Couple } from '../../hooks/useCouple';
import { Card, Chip, PageHeader } from '../../components/ui';
import { PresentButton } from '../present/Presentation';
import { NextOutput } from '../journey/NextOutput';
import type { AnswersDoc } from '../../types';
import { compareIcebreakers, type Side } from './compare';
import { coupleStats, } from '../reveal/stats';
import { TAG_STYLE, TagBadge } from '../realizations/Realizations';
import { useWrappedData } from '../wrapped/useWrappedData';
import { PageHint } from '../../components/PageHint';
import { VibeCheckComparison } from '../../components/VibeCheck';
import { PLAN_YEAR, REVIEW_YEAR } from '../../lib/year';

const COLOR: Record<Side, string> = { A: 'var(--terracotta)', B: 'var(--sage)' };

const initial = (n: string) => (n.trim()[0] ?? '?').toUpperCase();

/** The partner sections, one function per row of the side-by-side grid (so both partners' cards always line up). */
function PartnerHeader({ side, name }: { side: Side; name: string }) {
  return <div className="rounded-2xl px-4 py-3 text-on-accent" style={{ background: COLOR[side] }}><h2 className="font-serif text-xl font-extrabold">{name}</h2></div>;
}
function RealizationsCard({ name, a }: { name: string; a?: AnswersDoc }) {
  const rz = a?.realizations ?? [];
  return (
    <Card className="h-full space-y-3">
      <h3 className="font-bold">Realizations <span className="font-mono text-sm font-normal text-muted">{rz.length}</span></h3>
      {!rz.length ? <p className="text-sm text-muted">{name} didn&apos;t add any this year.</p> : (
        <ul className="space-y-2">{rz.map((r) => (
          <li key={r.id} className={`rounded-2xl border border-l-4 border-edge bg-tray p-3 ${TAG_STYLE[r.tag].stripe}`}><div className="mb-1.5"><TagBadge tag={r.tag} /></div><p className="break-words font-hand text-2xl leading-snug">{r.text}</p></li>))}</ul>
      )}
    </Card>
  );
}
function ReflectionsCard({ a }: { a?: AnswersDoc }) {
  const refl = (a?.deck ?? []).filter((id) => { const r = a?.reflections[id]; return r && (r.chips.length || r.note.trim()); });
  return (
    <Card className="h-full space-y-3">
      <h3 className="font-bold">Reflections <span className="font-mono text-sm font-normal text-muted">{refl.length}</span></h3>
      {!refl.length ? <p className="text-sm text-muted">No reflections answered.</p> : (
        <ul className="space-y-3">{refl.map((id) => { const r = a!.reflections[id]; return (
          <li key={id} className="space-y-1.5 border-b border-line pb-3 last:border-0 last:pb-0">
            <p className="font-serif font-bold">{REFLECTION_BY_ID[id]?.prompt ?? 'A card that was shuffled away'}</p>
            {!!r.chips.length && <p className="flex flex-wrap gap-1.5">{r.chips.map((c) => <span key={c} className="rounded-full border border-edge bg-tray px-2.5 py-0.5 text-xs font-semibold">{c}</span>)}</p>}
            {r.note.trim() && <p className="break-words font-hand text-xl leading-snug">“{r.note}”</p>}
          </li>); })}</ul>
      )}
    </Card>
  );
}

export function Together({ couple }: { couple: Couple }) {
  const { review, data, error, raw } = useWrappedData(couple);
  const [who, setWho] = useState<Side>('A');

  if (review && review.status !== 'revealed') return <main className="grid min-h-dvh place-items-center px-4 text-center"><div><p className="font-hand text-3xl">Unlocks after the reveal</p><Link to="/reveal" className="font-bold text-terracotta">Go to the reveal →</Link></div></main>;
  if (!review || !data || !raw) return <p className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">{error || 'Laying out your answers…'}</p>;

  const { nameA, nameB } = data;
  const stats = coupleStats(raw.a, raw.b);
  const label = (x: Side | 'both') => (x === 'both' ? 'Both of us' : x === 'A' ? nameA : nameB);
  const ice = compareIcebreakers(raw.a, raw.b);
  const h = raw.half;
  const matched = ice.filter((x) => x.same).length, splits = ice.length - matched;
  // a compact badge per partner: coloured dot + first name; if both first names (or first letters) would clash, use the full name so it is never ambiguous
  const first = (n: string) => n.trim().split(/\s+/)[0] || n;
  const clash = first(nameA).toLowerCase() === first(nameB).toLowerCase();
  const short = (n: string) => (clash ? n : first(n));
  const Said = ({ side, text }: { side: Side; text?: string }) => {
    const n = side === 'A' ? nameA : nameB;
    return (
      <p className="mt-1 flex items-baseline gap-2.5">
        <span title={n} className="inline-flex max-w-[40%] shrink-0 items-center gap-1.5 self-center rounded-full py-0.5 pl-2 pr-2.5 text-xs font-bold" style={{ background: `color-mix(in srgb, ${COLOR[side]} 28%, transparent)` }}>
          <i className="size-2 shrink-0 rounded-full" style={{ background: COLOR[side] }} /><span className="truncate">{short(n)}</span></span>
        <span className="min-w-0 break-words font-hand text-2xl leading-snug">{text || '…'}</span>
      </p>);
  };

  return (
    <main className="w-full space-y-6 px-4 pb-28 pt-0 md:px-8 md:pb-10 lg:px-10">
      <PageHeader hint={<PageHint id="together">Read these side by side. Talk about the ones where you answered differently. That's the fun part.</PageHint>} kicker="Revealed! 🎉" title="Our answers, side by side" actions={<div className="flex flex-wrap items-center gap-2 text-sm font-bold"><PresentButton section="answers" /><NextOutput current="answers" />
          {stats.matchScore !== null && <span className="rounded-full border border-edge bg-lavender px-3 py-1 text-on-accent">{stats.matchScore}% match</span>}
          <span className="rounded-full border border-edge bg-butter px-3 py-1 text-on-accent">{stats.archetype}</span>
        </div>} />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="@container flex h-full flex-col gap-3">
          <h2 className="font-bold">Who&apos;s more likely…</h2>
          {!ice.length ? <p className="text-sm text-muted">You didn&apos;t answer any of the same ones.</p> : (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* wide: one header row, then rows on the same 4 columns. narrow: each row stacks, with the names spelled out next to the answers */}
              <div aria-hidden className="mb-1 hidden gap-x-2 px-3 font-mono text-[10px] uppercase tracking-wider text-muted @[30rem]:grid @[30rem]:grid-cols-[minmax(0,1fr)_90px_90px_104px]">
                <span />
                {([['A', nameA], ['B', nameB]] as const).map(([k, n]) => <span key={k} title={n} className="flex min-w-0 items-center justify-center gap-1 normal-case tracking-normal"><i className="size-2 shrink-0 rounded-full" style={{ background: COLOR[k] }} /><span className="truncate font-bold text-ink">{n}</span></span>)}
                <span className="text-right">Result</span>
              </div>
              <ul className="flex flex-1 flex-col gap-3">{ice.map(({ q, pa, pb, same }) => (
                <li key={q.id} className={`grid flex-1 grid-cols-[minmax(0,1fr)_auto] content-center items-start gap-x-3 gap-y-2 rounded-2xl border p-3 @[30rem]:grid-cols-[minmax(0,1fr)_90px_90px_104px] @[30rem]:items-center @[30rem]:gap-x-2 ${same ? 'border-ink/40 bg-sage/30' : 'border-edge bg-tray'}`}>
                  <p className="min-w-0 font-serif font-bold @[30rem]:col-start-1 @[30rem]:row-start-1">{q.emoji} {q.text}</p>
                  <span className={`shrink-0 justify-self-end whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold @[30rem]:col-start-4 @[30rem]:row-start-1 ${same ? 'bg-sage/50' : 'bg-butter/60'}`}>{same ? '✓ Match' : '≠ Split'}</span>
                  <div className="col-span-2 flex flex-wrap gap-x-4 gap-y-1 @[30rem]:contents">
                    {([['A', nameA, pa, 'col-start-2'], ['B', nameB, pb, 'col-start-3']] as const).map(([k, n, v, col]) => (
                      <span key={k} className="flex min-w-0 items-center gap-1.5 text-xs @[30rem]:contents">
                        <b className="shrink-0 @[30rem]:hidden" style={{ color: COLOR[k] }}>{n}:</b>
                        <span title={`${n}: ${label(v)}`} className={`min-w-0 truncate rounded-full px-2 py-1 text-center font-semibold @[30rem]:row-start-1 ${col === 'col-start-2' ? '@[30rem]:col-start-2' : '@[30rem]:col-start-3'}`} style={{ background: `color-mix(in srgb, ${COLOR[k]} 28%, transparent)` }}>{label(v)}</span>
                      </span>))}
                  </div>
                </li>))}</ul>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-tray/70 px-3 py-2 text-xs">
                <span className="whitespace-nowrap font-bold tabular-nums">{matched} of {ice.length} matched · {splits} {splits === 1 ? 'split' : 'splits'}</span>
                <span className="whitespace-nowrap font-hand text-base">{splits ? 'Compare stories on the splits!' : 'Wow, perfectly in sync! 🎉'}</span>
              </div>
            </div>
          )}
        </Card>

        <Card className="h-full space-y-3">
          <h2 className="font-bold">Vibe Check</h2>
          {!stats.rows.length ? <p className="text-sm text-muted">No shared ratings yet.</p> : <VibeCheckComparison rows={stats.rows} nameA={nameA} nameB={nameB} summary />}
        </Card>
      </div>

      <div className="flex gap-2 lg:hidden" role="group" aria-label="Whose answers">
        <Chip active={who === 'A'} onClick={() => setWho('A')}>{nameA}</Chip><Chip active={who === 'B'} onClick={() => setWho('B')}>{nameB}</Chip>
      </div>
      {/* one grid, row by row (header, Realizations, Reflections): both partners' sections start on the same line. On phones only the chosen partner shows. */}
      <div className="grid gap-6 lg:grid-cols-2">
        {([
          (side: Side, name: string, a?: AnswersDoc) => <PartnerHeader side={side} name={name} />,
          (_s: Side, name: string, a?: AnswersDoc) => <RealizationsCard name={name} a={a} />,
          (_s: Side, _n: string, a?: AnswersDoc) => <ReflectionsCard a={a} />,
        ]).flatMap((cell, row) => ([['A', nameA, raw.a], ['B', nameB, raw.b]] as const).map(([side, name, a]) => (
          <div key={`${row}${side}`} role="group" aria-label={row === 0 ? undefined : `${name}'s answers`} className={`min-w-0 ${who === side ? 'block' : 'hidden lg:block'}`}>{cell(side, name, a)}</div>)))}
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 className="font-bold">Half &amp; Half</h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold">
            {([['A', nameA], ['B', nameB]] as const).map(([k, n]) => <span key={k} title={n} className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-full" style={{ background: COLOR[k] }} />{n}</span>)}
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {([[HALF_PROMPTS[0], h.aStart, h.bFinish, 'A', 'B'], [HALF_PROMPTS[1], h.bStart, h.aFinish, 'B', 'A']] as const).map(([pr, start, finish, s1, s2], i) => (
            <div key={i} className="rounded-2xl border border-edge bg-tray p-4">
              <p className="font-serif font-bold">{pr.start}</p><Said side={s1} text={start} />
              <p className="mt-3 font-serif font-bold">{pr.finish}</p><Said side={s2} text={finish} />
            </div>))}
        </div>
      </Card>

      {/* the sidebar has these on iPad / laptop; phones have no sidebar, so they get small shortcuts here */}
      <div className="flex flex-wrap items-center gap-2">
        {[['/wrapped', `${REVIEW_YEAR} Wrapped ✨`], ['/report', 'Blueprint Report 📋'], ['/vision-board', 'Vision Board ✂️']].map(([to, l]) => (
          <Link key={to} to={to} className="inline-flex min-h-11 items-center rounded-2xl border-[1.5px] border-edge bg-tray px-4 text-sm font-bold hover:border-ink/60 md:hidden">{l}</Link>))}
        <Link to="/tracker" className="inline-flex min-h-11 items-center rounded-2xl bg-terracotta px-5 font-bold text-on-accent shadow-[0_4px_0_rgba(43,38,35,0.22)]">Plan {PLAN_YEAR} in the Tracker →</Link>
      </div>
    </main>
  );
}
