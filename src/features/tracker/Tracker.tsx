import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Compass, Plus } from 'lucide-react';
import type { Couple } from '../../hooks/useCouple';
import { Button, Card, Chip, ChipGroup, Field, PageHeader } from '../../components/ui';
import { Modal } from '../../components/Modal';
import { PLAN_YEAR } from '../../lib/year';
import type { GoalItem } from '../../types';
import { addGoal, saveCheckIn, usePlan, type NewGoal } from './api';
import { PageHint } from '../../components/PageHint';
import { GoalWorkspace } from './GoalViews';
import { CATS, OwnerChips, PRIOS, QS, field } from './shared';

/** Compact add sheet: title + quarter first, everything else tucked under "More details". Used for Tips / Report / Trip prefill. */
function AddGoalSheet({ cid, uid, couple, prefill, onClose }: { cid: string; uid: string; couple: Couple; prefill: Partial<NewGoal>; onClose: () => void }) {
  const [g, setG] = useState({ title: '', category: 'us' as GoalItem['category'], owner: 'both', quarter: 'Q1' as GoalItem['quarter'], priority: 'p2-consistency' as GoalItem['priority'], firstTinyStep: '', supportChip: '', ...prefill });
  const [more, setMore] = useState(!!(prefill.firstTinyStep || prefill.supportChip));
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof g>(k: K, v: (typeof g)[K]) => setG((x) => ({ ...x, [k]: v }));
  const save = async () => { setBusy(true); await addGoal(cid, { ...g, title: g.title.trim(), status: 'planned' }); onClose(); };
  return (
    <Modal title={<>Add to our {PLAN_YEAR} plan</>} onClose={onClose}
      footer={<Button className="w-full" disabled={busy || !g.title.trim()} onClick={save}>{busy ? 'Adding…' : 'Add to our plan'}</Button>}>
        <Field label="What are we doing?"><input className={field} maxLength={80} value={g.title} onChange={(e) => set('title', e.target.value)} placeholder="Save for our Japan trip" autoFocus /></Field>
        <ChipGroup label="Quarter">{QS.map((q) => <Chip key={q} active={g.quarter === q} onClick={() => set('quarter', q)}>{q}</Chip>)}</ChipGroup>
        <OwnerChips value={g.owner} onChange={(v) => set('owner', v)} uid={uid} couple={couple} />
        <button onClick={() => setMore(!more)} aria-expanded={more} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-terracotta"><ChevronDown size={16} className={more ? 'rotate-180' : ''} aria-hidden /> More details</button>
        {more && (
          <div className="space-y-3">
            <ChipGroup label="Category">{CATS.map((c) => <Chip key={c.id} active={g.category === c.id} onClick={() => set('category', c.id)}>{c.emoji} {c.label}</Chip>)}</ChipGroup>
            <ChipGroup label="Priority">{PRIOS.map(([v, l]) => <Chip key={v} active={g.priority === v} onClick={() => set('priority', v)}>{l}</Chip>)}</ChipGroup>
            <Field label="First tiny step"><input className={field} maxLength={120} value={g.firstTinyStep} onChange={(e) => set('firstTinyStep', e.target.value)} /></Field>
            <Field label="Partner support promise"><input className={field} maxLength={120} value={g.supportChip} onChange={(e) => set('supportChip', e.target.value)} /></Field>
          </div>
        )}
    </Modal>
  );
}

const CHECKINS = [
  { q: 'q1' as const, title: 'March check-in', prompt: 'How is Q1 going? One win, one thing to adjust.' },
  { q: 'q2' as const, title: 'June: mid-year reset', prompt: 'Halfway there. What do we keep, drop or add?' },
  { q: 'q3' as const, title: 'September: Q3 push', prompt: 'Final stretch. What is the one thing we finish before December?' },
];

export function Tracker({ couple, uid }: { couple: Couple; uid: string }) {
  const cid = couple.id;
  const { items, checkIns } = usePlan(cid);
  const loc = useLocation();
  const nav = useNavigate();
  const prefill = (loc.state as { prefill?: Partial<NewGoal> } | null)?.prefill;
  const [sheet, setSheet] = useState(!!prefill);
  const [view, setView] = useState('list');
  const [checkInFor, setCheckInFor] = useState<(typeof CHECKINS)[number]['q'] | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const all = items ?? [];
  const done = all.filter((g) => g.status === 'done').length;
  const saved = (q: string) => !!(notes[q] ?? checkIns[q as 'q1']);
  const checkIn = (c: (typeof CHECKINS)[number]) => (
    <div className="space-y-2"><p className="text-sm text-muted">{c.prompt}</p>
      <textarea rows={4} maxLength={400} aria-label={c.title} value={notes[c.q] ?? checkIns[c.q] ?? ''} onChange={(e) => setNotes({ ...notes, [c.q]: e.target.value })}
        onBlur={() => notes[c.q] !== undefined && saveCheckIn(cid, c.q, notes[c.q].trim())} className="w-full rounded-2xl border-[1.5px] border-edge bg-tray p-3 font-hand text-xl placeholder:text-muted" placeholder="Write it together…" /></div>
  );

  return (
    <main className="w-full space-y-3 px-4 pb-28 pt-0 md:space-y-4 md:px-8 md:pb-10 lg:flex lg:h-full lg:min-h-[640px] lg:flex-col lg:space-y-0 lg:gap-3 lg:overflow-hidden lg:px-10 lg:pb-4">
      <PageHeader hint={<PageHint id="tracker">Edit any cell in the List in place. Switch to Board to drag cards between columns, or open Check-ins to write your quarterly notes.</PageHint>} kicker={<>{PLAN_YEAR} Main Character Plan</>} title="Living Tracker" actions={<>
        <Link to="/plan?step=2" aria-label="Starter goals" className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-[1.5px] border-edge bg-tray px-3 font-bold hover:border-ink/60 sm:px-4"><Compass size={18} aria-hidden /><span className="sr-only sm:not-sr-only">Starter goals</span></Link>
        <Button className="inline-flex items-center gap-2" onClick={() => setSheet(true)}><Plus size={18} aria-hidden /> <span className="sr-only sm:not-sr-only">Add goal</span></Button></>} />

      <GoalWorkspace couple={couple} uid={uid} items={items} view={view} onView={setView} bodyClass="lg:flex-1"
        tabs={[['list', 'List'], ['board', 'Board'], ['checkins', 'Check-ins']]}
        aside={<span className="whitespace-nowrap rounded-full bg-butter/40 px-3 py-1 font-mono text-xs" aria-live="polite">{done} / {all.length} done</span>}
        checkIn={(q) => { const c = CHECKINS.find((x) => x.q === q.toLowerCase()); return c && { label: c.title, saved: saved(c.q), open: () => setCheckInFor(c.q) }; }}>
        <div className="grid items-start gap-3 md:grid-cols-3">
          {CHECKINS.map((c) => { const qn = all.filter((g) => g.quarter === c.q.toUpperCase()); const dn = qn.filter((g) => g.status === 'done').length; return (
            <Card key={c.q} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2"><h2 className="font-bold">{c.title}</h2><span className="font-mono text-xs text-muted">{c.q.toUpperCase()}: {dn}/{qn.length} done</span></div>
              {checkIn(c)}
            </Card>); })}
        </div>
      </GoalWorkspace>

      {checkInFor && (() => { const c = CHECKINS.find((x) => x.q === checkInFor)!; return <Modal title={c.title} onClose={() => { const v = notes[c.q]; if (v !== undefined) saveCheckIn(cid, c.q, v.trim()); setCheckInFor(null); }}>{checkIn(c)}</Modal>; })()}
      {sheet && <AddGoalSheet cid={cid} uid={uid} couple={couple} prefill={prefill ?? {}} onClose={() => { setSheet(false); if (prefill) nav(loc.pathname, { replace: true, state: null }); }} />}
    </main>
  );
}
