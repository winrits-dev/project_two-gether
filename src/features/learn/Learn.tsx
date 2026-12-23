import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chip, Card, PageHeader } from '../../components/ui';
import type { AgeGroup, TipDoc } from '../../types';
import { toPrefill, useTips, visibleTips } from './tips';
import { TripGuide } from './TripGuide';
import { PageHint } from '../../components/PageHint';
import { PLAN_YEAR } from '../../lib/year';

const CATS: TipDoc['category'][] = ['money', 'travel', 'fitness', 'relationship', 'planning'];
const EMOJI: Record<TipDoc['category'], string> = { money: '🪙', travel: '✈️', fitness: '🌿', relationship: '💞', planning: '🗓️' };

export function Learn({ age }: { age: AgeGroup }) {
  const nav = useNavigate();
  const data = useTips();
  const [cat, setCat] = useState<TipDoc['category'] | 'all'>('all');
  const [mine, setMine] = useState(true);
  const shown = data ? visibleTips(data.tips, mine ? age : 'all', cat) : [];

  return (
    <main className="w-full space-y-5 px-4 pb-28 pt-0 md:px-8 md:pb-10 lg:px-10">
      <PageHeader hint={<PageHint id="learn">Short tips picked for your age group. Tap + Add as {PLAN_YEAR} Goal on any of them to put it in your plan.</PageHint>} kicker="Small tips, big difference" title="Learn & Tips" />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]"><div className="min-w-0 space-y-5">
      <div className="flex flex-wrap gap-2">
        <Chip active={mine} onClick={() => setMine(true)}>For {age}</Chip><Chip active={!mine} onClick={() => setMine(false)}>All ages</Chip>
      </div>
      <div className="flex flex-wrap gap-2">{(['all', ...CATS] as const).map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c === 'all' ? 'All topics' : `${EMOJI[c]} ${c}`}</Chip>)}</div>

      {!data ? <p className="text-center font-hand text-2xl text-muted">Loading tips…</p> : !shown.length ? <p className="text-center text-muted">No tips for that combination yet.</p> : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {shown.map((t) => (
            <li key={t.id}><Card className="flex h-full flex-col gap-2">
              <p className="font-mono text-xs uppercase text-muted">{EMOJI[t.category]} {t.category} · {t.ageGroups.length === 4 ? 'all ages' : t.ageGroups.join(', ')}</p>
              <h2 className="font-bold">{t.title}</h2><p className="flex-1 text-sm">{t.body}</p>
              {t.source && <a href={t.source} target="_blank" rel="noreferrer noopener" className="text-xs font-semibold text-terracotta">Source ↗</a>}
              <button onClick={() => nav('/tracker', { state: { prefill: toPrefill(t) } })} className="mt-1 min-h-11 self-start rounded-2xl bg-sage/30 px-4 text-sm font-bold active:scale-95">+ Add as {PLAN_YEAR} Goal</button>
            </Card></li>
          ))}
        </ul>
      )}
      {data?.starter && <p className="text-center text-xs text-muted">Showing our starter tips.</p>}
      </div>
      <div className="xl:sticky xl:top-6"><TripGuide /></div></div>
    </main>
  );
}
