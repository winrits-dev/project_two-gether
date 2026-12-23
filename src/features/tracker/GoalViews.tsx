import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronsUpDown, MessageSquare, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Couple } from '../../hooks/useCouple';
import { Button, Card, Chip, ChipGroup, Field, Section, pill } from '../../components/ui';
import { Modal } from '../../components/Modal';
import { PLAN_YEAR } from '../../lib/year';
import type { GoalItem } from '../../types';
import { quickAdd, removeGoal, setStatus, updateGoal, type Goal, type NewGoal } from './api';
import { CATS, DOT, OwnerChips, PRIOS, QS, STATUSES, catOf, curQuarter, field, fireConfetti, fmt } from './shared';

export function Avatar({ name, i }: { name: string; i: 0 | 1 }) {
  return <span aria-hidden className={`grid size-5 place-items-center rounded-full border border-ink/40 text-[10px] font-bold text-on-accent ${i ? 'bg-butter' : 'bg-lavender'}`}>{(name.trim()[0] ?? '?').toUpperCase()}</span>;
}
/** Who the goal belongs to: one circle, or two overlapping circles for "both of us". */
export function Owners({ owner, uid, couple }: { owner: string; uid: string; couple: Couple }) {
  const name = (id: string) => couple.partnerNames[id] ?? '?';
  const pid = couple.partnerIds.find((p) => p !== uid);
  const label = owner === 'both' ? 'Both of us' : owner === uid ? 'Me' : name(owner);
  return (
    <span className="relative inline-flex items-center" title={label}>
      {owner === 'both' ? <span className="flex -space-x-1.5"><Avatar name={name(uid)} i={0} /><Avatar name={pid ? name(pid) : '?'} i={1} /></span> : <Avatar name={name(owner)} i={owner === uid ? 0 : 1} />}
      <span className="sr-only">{label}</span>
    </span>
  );
}

const STATUS_TONE: Record<GoalItem['status'], string> = { planned: 'bg-lavender/40', 'in-progress': 'bg-butter/50', done: 'bg-sage/40' };
const STATUS_LABEL: Record<GoalItem['status'], string> = { planned: 'Planned', 'in-progress': 'In progress', done: 'Done' };
const MONTHS = { Q1: 'Jan–Mar', Q2: 'Apr–Jun', Q3: 'Jul–Sep', Q4: 'Oct–Dec' } as const;

/** Compact board card, same height for every card. Tap anywhere on it to open the details. */
function GoalCard({ g, uid, couple, onOpen, onToggle }: { g: Goal; uid: string; couple: Couple; onOpen: () => void; onToggle: () => void }) {
  const done = g.status === 'done';
  const pct = g.targetValue ? Math.min(100, Math.round(((g.currentValue ?? 0) / g.targetValue) * 100)) : null;
  return (
    <Card className={`@container grid cursor-pointer grid-rows-[2.75rem_1.25rem_1.25rem_1.25rem] gap-2 !p-3 md:!p-3 ${done ? 'opacity-70' : ''}`}>
      <div className="flex min-w-0 items-start gap-1" onClick={onOpen}>
        <button onClick={(e) => { e.stopPropagation(); onToggle(); }} role="checkbox" aria-checked={done} aria-label={`Mark "${g.title}" ${done ? 'not done' : 'done'}`} className="-m-1.5 grid size-11 shrink-0 place-items-center">
          <span className={`grid size-6 place-items-center rounded-lg border-[1.5px] ${done ? 'border-ink bg-sage text-on-accent' : 'border-edge bg-tray'}`}>{done && <Check size={16} strokeWidth={3} aria-hidden />}</span>
        </button>
        <button onClick={(e) => { e.stopPropagation(); onOpen(); }} className="min-w-0 flex-1 pl-1 text-left" aria-label={`Open "${g.title}"`} title={g.title}>
          <span className={`line-clamp-2 break-words font-bold leading-snug ${done ? 'line-through' : ''}`}>{g.title}</span>
        </button>
      </div>
      <div onClick={onOpen} className="flex min-w-0 items-center justify-between gap-2 pl-9 text-xs text-muted">
        <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap"><span aria-hidden className={`size-2 shrink-0 rounded-full ${DOT[g.priority]}`} /><span className="truncate">{catOf(g.category).emoji} {catOf(g.category).label}</span></span>
        <span className="shrink-0"><Owners owner={g.owner} uid={uid} couple={couple} /></span>
      </div>
      <div onClick={onOpen} className="flex min-w-0 items-center gap-2 pl-9 text-xs">
        <span className={`${pill} py-0.5 ${STATUS_TONE[g.status]}`}>{STATUS_LABEL[g.status]}</span>
        {pct !== null && <>
          <span className="min-w-0 truncate whitespace-nowrap font-mono tabular-nums">{fmt(g.currentValue ?? 0, g.unit)} / {fmt(g.targetValue!, g.unit)}</span>
          <div className="hidden h-1.5 min-w-6 flex-1 overflow-hidden rounded-full bg-line @[20rem]:block" role="progressbar" aria-label="Progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-sage" style={{ width: `${pct}%` }} /></div></>}
      </div>
      <p onClick={onOpen} className={`w-full min-w-0 truncate pl-9 text-xs text-muted ${g.firstTinyStep ? '' : 'italic'}`} title={g.firstTinyStep || undefined}>{g.firstTinyStep ? `First step: ${g.firstTinyStep}` : 'Add a first step'}</p>
    </Card>
  );
}

/** The old inline details panel, now shown in a side panel ("peek"). Same fields, same save. */
export function GoalPeek({ g, cid, uid, couple, onClose }: { g: Goal; cid: string; uid: string; couple: Couple; onClose: () => void }) {
  const done = g.status === 'done';
  const [d, setD] = useState({ title: g.title, firstTinyStep: g.firstTinyStep, supportChip: g.supportChip, current: String(g.currentValue ?? ''), target: String(g.targetValue ?? ''), unit: g.unit ?? '' });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const target = d.target ? +d.target : undefined;
    await updateGoal(cid, g.id, { title: d.title.trim() || g.title, firstTinyStep: d.firstTinyStep, supportChip: d.supportChip, targetValue: target, currentValue: target !== undefined ? +(d.current || 0) : undefined, unit: target !== undefined && d.unit ? d.unit : undefined });
    onClose();
  };
  const c = catOf(g.category);
  const text = (k: 'title' | 'firstTinyStep' | 'supportChip', label: string, max: number) => <Field label={label}><input className={field} maxLength={max} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></Field>;
  return (
    <Modal side title={g.title} subtitle={`${c.emoji} ${c.label} · ${g.quarter} ${PLAN_YEAR}`} onClose={onClose}
      footer={<div className="flex gap-2"><Button className="flex-1" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save details'}</Button>
        <Button variant="outline" aria-label={`Delete ${g.title}`} title="Delete goal" onClick={() => { if (confirm('Remove this goal?')) { removeGoal(cid, g.id); onClose(); } }} className="!px-4 hover:!border-danger hover:text-danger"><Trash2 size={18} aria-hidden /></Button></div>}>
      <Section title="Goal details">
        {text('title', 'Goal title', 80)}{text('firstTinyStep', 'First tiny step', 120)}{text('supportChip', 'Partner support promise', 120)}
      </Section>
      <Section title="Progress tracking" hint="Optional">
        <div className="grid grid-cols-3 gap-2">
          {([['current', 'Current', '45000'], ['target', 'Target', '150000'], ['unit', 'Unit', '₱, km']] as const).map(([k, label, ph]) => (
            <Field key={k} label={label}><input aria-label={label} placeholder={ph} inputMode={k === 'unit' ? 'text' : 'numeric'} maxLength={k === 'unit' ? 6 : 12} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} className={`${field} ${k === 'unit' ? '' : 'text-right tabular-nums'}`} /></Field>))}
        </div>
      </Section>
      <Section title="Schedule & ownership" hint="saves as you tap">
        <ChipGroup label="Status">{STATUSES.map(([v, l]) => <Chip key={v} active={g.status === v} onClick={() => { setStatus(cid, g.id, v); if (v === 'done' && !done) fireConfetti(); }}>{l}</Chip>)}</ChipGroup>
        <ChipGroup label="Quarter" hint="(target timeline)" className="!grid grid-cols-4 !gap-1.5">{QS.map((q) => <Chip key={q} active={g.quarter === q} onClick={() => updateGoal(cid, g.id, { quarter: q })} className="!flex-col !gap-0 !px-1 leading-tight"><span>{q}</span><span className="text-[11px] font-normal opacity-70">{MONTHS[q]}</span></Chip>)}</ChipGroup>
        <ChipGroup label="Priority">{PRIOS.map(([v, l]) => <Chip key={v} active={g.priority === v} onClick={() => updateGoal(cid, g.id, { priority: v })}>{l}</Chip>)}</ChipGroup>
        <OwnerChips value={g.owner} onChange={(v) => updateGoal(cid, g.id, { owner: v })} uid={uid} couple={couple} />
      </Section>
    </Modal>
  );
}

export function QuickAdd({ label, onAdd, onClose }: { label: string; onAdd: (t: string) => void; onClose: () => void }) {
  const [t, setT] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (t.trim()) { onAdd(t); setT(''); } }} className="flex gap-2">
      <input autoFocus value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && onClose()} onBlur={() => !t.trim() && onClose()} maxLength={80} aria-label={`Add a goal for ${label}`} placeholder="New goal…" className={field} />
      <button type="submit" disabled={!t.trim()} aria-label={`Add to ${label}`} className="grid size-11 shrink-0 place-items-center rounded-2xl border-[1.5px] border-ink bg-terracotta text-on-accent disabled:opacity-40"><Plus size={20} aria-hidden /></button>
    </form>
  );
}


type Group = 'quarter' | 'status' | 'owner';
const GROUPS: [Group, string][] = [['quarter', 'Quarter'], ['status', 'Status'], ['owner', 'Whose']];
interface Col { id: string; label: string; tone: string }
const GRID = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4' } as Record<number, string>;
/** A quarter column's check-in button (Tracker only). */
export interface CheckInLink { label: string; saved: boolean; open: () => void }

function GoalBoard({ goals, loaded, cid, uid, couple, group, cat, onOpen, checkIn, flashId }: {
  goals: Goal[]; loaded: boolean; cid: string; uid: string; couple: Couple; group: Group; cat: GoalItem['category'] | 'all'; onOpen: (id: string) => void; checkIn?: (quarter: string) => CheckInLink | undefined; flashId: string | null;
}) {
  const [openDone, setOpenDone] = useState<Set<string>>(() => new Set()); // which buckets have their Completed section open
  const [adding, setAdding] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);
  const partnerId = couple.partnerIds.find((p) => p !== uid);
  const cols: Col[] = group === 'quarter' ? QS.map((q) => ({ id: q, label: q, tone: 'bg-sage/40' }))
    : group === 'status' ? [{ id: 'planned', label: 'Planned', tone: 'bg-lavender/50' }, { id: 'in-progress', label: 'In progress', tone: 'bg-butter/60' }, { id: 'done', label: 'Done', tone: 'bg-sage/50' }]
    : [{ id: 'both', label: 'Both of us', tone: 'bg-terracotta/30' }, { id: uid, label: 'Me', tone: 'bg-lavender/50' }, ...(partnerId ? [{ id: partnerId, label: couple.partnerNames[partnerId] ?? 'Partner', tone: 'bg-butter/60' }] : [])];
  const valueOf = (g: Goal) => (group === 'quarter' ? g.quarter : group === 'status' ? g.status : g.owner);
  const inCol = (c: Col) => goals.filter((g) => valueOf(g) === c.id && (cat === 'all' || g.category === cat));

  const toggle = (g: Goal) => { setStatus(cid, g.id, g.status === 'done' ? 'planned' : 'done'); if (g.status !== 'done') fireConfetti(); };
  const move = (id: string, col: Col) => {
    const g = goals.find((x) => x.id === id);
    if (!g || valueOf(g) === col.id) return;
    if (group === 'quarter') updateGoal(cid, id, { quarter: col.id as GoalItem['quarter'] });
    else if (group === 'status') { setStatus(cid, id, col.id as GoalItem['status']); if (col.id === 'done') fireConfetti(); }
    else updateGoal(cid, id, { owner: col.id });
  };
  const add = (t: string, col: Col) => {
    const over: Partial<NewGoal> = { category: cat === 'all' ? 'us' : cat, ...(group === 'status' ? { status: col.id as GoalItem['status'] } : group === 'owner' ? { owner: col.id } : {}) };
    quickAdd(cid, t, group === 'quarter' ? (col.id as GoalItem['quarter']) : curQuarter(), over);
  };

  return (
    <div className={`hide-scroll -mx-4 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0 lg:h-full lg:min-h-0 lg:grid lg:grid-rows-[minmax(0,1fr)] lg:items-stretch lg:overflow-visible ${GRID[cols.length] ?? 'lg:grid-cols-3'}`}>
      {cols.map((col) => {
        const mine = inCol(col);
        const doneN = group === 'status' ? 0 : mine.filter((g) => g.status === 'done').length;
        const isOpenDone = openDone.has(col.id);
        const active = group === 'status' ? mine : mine.filter((g) => g.status !== 'done');
        const doneList = group === 'status' ? [] : mine.filter((g) => g.status === 'done');
        const row = (g: Goal) => (
          <li key={g.id} draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', g.id); e.dataTransfer.effectAllowed = 'move'; }} data-goal={g.id} className={`cursor-grab rounded-3xl active:cursor-grabbing ${g.id === flashId ? 'ring-2 ring-terracotta' : ''}`}>
            <GoalCard g={g} uid={uid} couple={couple} onOpen={() => onOpen(g.id)} onToggle={() => toggle(g)} />
          </li>
        );
        const ci = group === 'quarter' ? checkIn?.(col.id) : undefined;
        return (
          <section key={col.id} aria-label={`${col.label} goals`}
            onDragOver={(e) => { e.preventDefault(); setOverCol(col.id); }} onDragLeave={() => setOverCol(null)}
            onDrop={(e) => { e.preventDefault(); setOverCol(null); move(e.dataTransfer.getData('text/plain'), col); }}
            className={`flex w-[85vw] max-w-sm shrink-0 snap-center flex-col gap-2 rounded-2xl border p-2 lg:min-h-0 lg:w-auto lg:max-w-none ${overCol === col.id ? 'border-ink bg-butter/30' : 'border-line bg-tray/60'}`}>
            <div className="flex items-center gap-2 px-1">
              <h2 className={`rounded-full px-3 py-0.5 text-sm font-extrabold ${col.tone}`}>{col.label}</h2>
              <span className="font-mono text-xs text-muted">{mine.length}</span>
              {ci && <button onClick={ci.open} aria-label={`${ci.label}${ci.saved ? ' (saved)' : ''}`} className="relative ml-auto grid size-9 place-items-center rounded-xl text-muted hover:text-ink"><MessageSquare size={18} aria-hidden />{ci.saved && <span aria-hidden className="absolute right-1 top-1 size-2 rounded-full bg-sage" />}</button>}
            </div>
            {loaded && !mine.length && <p className="rounded-xl border-2 border-dashed border-edge p-3 text-center text-sm text-muted">Nothing here yet.</p>}
            <div className="max-h-[calc(100dvh-22rem)] min-h-8 space-y-2 scroll-quiet overflow-y-auto lg:max-h-none lg:min-h-0 lg:flex-1">
              <ul className="space-y-2">{active.map(row)}</ul>
              {doneN > 0 && (
                <div className="border-t border-line pt-1">
                  <button onClick={() => setOpenDone((o) => { const n = new Set(o); if (n.has(col.id)) n.delete(col.id); else n.add(col.id); return n; })} aria-expanded={isOpenDone} aria-controls={`done-${col.id}`} className="flex min-h-11 w-full items-center gap-1.5 rounded-xl px-1 text-sm font-bold text-muted hover:text-ink">
                    <ChevronDown size={16} className={`shrink-0 transition ${isOpenDone ? '' : '-rotate-90'}`} aria-hidden /> Completed <span className="font-mono text-xs font-normal tabular-nums">{doneN}</span></button>
                  {isOpenDone && <ul id={`done-${col.id}`} className="space-y-2 pb-1">{doneList.map(row)}</ul>}
                </div>
              )}
            </div>
            {adding === col.id ? <QuickAdd label={col.label} onAdd={(t) => add(t, col)} onClose={() => setAdding(null)} />
              : col.id !== 'done' && <button onClick={() => setAdding(col.id)} aria-label={`New goal in ${col.label}`} className="flex min-h-11 w-full items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-muted hover:bg-card hover:text-ink"><Plus size={16} aria-hidden /> New</button>}
          </section>
        );
      })}
    </div>
  );
}

/** A text cell you edit in place: saved on blur or Enter, Escape puts it back. */
function InlineText({ value, onSave, label, max, placeholder = '', allowEmpty = false, className = '' }: { value: string; onSave: (v: string) => void; label: string; max: number; placeholder?: string; allowEmpty?: boolean; className?: string }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const commit = () => { const t = v.trim(); if (!t && !allowEmpty) { setV(value); return; } if (t !== value) onSave(t); };
  return <input aria-label={label} value={v} maxLength={max} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={commit}
    onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setV(value); e.currentTarget.blur(); } }}
    className={`min-h-9 w-full rounded-lg border border-transparent bg-transparent px-2 hover:bg-tray/60 focus:border-edge focus:bg-tray @2xl:min-h-8 ${className}`} />;
}

// Flat by default: pills and plain text that only show they are editable on hover/focus (no boxed dropdowns).
const flat = 'shrink-0 whitespace-nowrap cursor-pointer appearance-none rounded-full border-0 bg-transparent px-2.5 text-xs font-semibold hover:bg-tray focus-visible:bg-tray min-h-9 @xl:min-h-7';
const ROW = '@xl:grid @xl:grid-cols-[2rem_minmax(0,1fr)_3.75rem_8.5rem_7.5rem_2rem] @xl:items-center @xl:gap-x-2 @3xl:grid-cols-[2rem_minmax(0,2fr)_3.75rem_8.5rem_7.5rem_minmax(0,1.5fr)_2rem]';

function GoalRow({ g, cid, uid, couple, onOpen, flash }: { g: Goal; cid: string; uid: string; couple: Couple; onOpen: () => void; flash: boolean }) {
  const done = g.status === 'done';
  const partnerId = couple.partnerIds.find((p) => p !== uid);
  const setS = (s: GoalItem['status']) => { setStatus(cid, g.id, s); if (s === 'done' && !done) fireConfetti(); };
  return (
    <li data-goal={g.id} onClick={(e) => { if (!(e.target as HTMLElement).closest('button,input,select,a')) onOpen(); }} className={`cursor-pointer flex flex-wrap items-center gap-x-1.5 gap-y-0 border-t border-line/60 px-2 py-0.5 transition-colors ${ROW} ${done ? 'opacity-70' : ''} ${flash ? 'bg-butter/40 ring-2 ring-inset ring-terracotta' : ''}`}>
      <button onClick={() => setS(done ? 'planned' : 'done')} role="checkbox" aria-checked={done} aria-label={`Mark "${g.title}" ${done ? 'not done' : 'done'}`} className="order-1 -m-1 grid size-11 shrink-0 place-items-center @xl:order-none @xl:m-0 @xl:size-8">
        <span className={`grid size-5 place-items-center rounded-md border-[1.5px] ${done ? 'border-ink bg-sage text-on-accent' : 'border-edge bg-tray'}`}>{done && <Check size={14} strokeWidth={3} aria-hidden />}</span></button>
      <div className="order-2 min-w-0 flex-1 @xl:order-none @xl:flex-none"><InlineText value={g.title} max={80} label={`Goal title: ${g.title}`} onSave={(t) => updateGoal(cid, g.id, { title: t })} className={`font-semibold ${done ? 'line-through' : ''}`} /></div>
      <span aria-hidden className="order-4 h-0 basis-full @xl:hidden" />
      <select aria-label={`Quarter for ${g.title}`} value={g.quarter} onChange={(e) => updateGoal(cid, g.id, { quarter: e.target.value as GoalItem['quarter'] })} className={`${flat} order-5 bg-sage/25 @xl:order-none`}>{QS.map((q) => <option key={q}>{q}</option>)}</select>
      <span className="order-5 flex items-center gap-0.5 @xl:order-none"><Owners owner={g.owner} uid={uid} couple={couple} />
        <select aria-label={`Whose goal: ${g.title}`} value={g.owner} onChange={(e) => updateGoal(cid, g.id, { owner: e.target.value })} className={`${flat} min-w-0 flex-1 text-left`}>
          <option value="both">Both of us</option><option value={uid}>Me</option>{partnerId && <option value={partnerId}>{couple.partnerNames[partnerId]}</option>}</select></span>
      <select aria-label={`Status of ${g.title}`} value={g.status} onChange={(e) => setS(e.target.value as GoalItem['status'])} className={`${flat} order-5 ${STATUS_TONE[g.status]} @xl:order-none`}>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <div className="order-6 w-full @xl:order-none @xl:col-span-5 @xl:col-start-2 @xl:row-start-2 @xl:w-auto @3xl:col-span-1 @3xl:col-start-6 @3xl:row-start-1"><InlineText value={g.firstTinyStep} max={120} allowEmpty label={`First tiny step for ${g.title}`} placeholder="First tiny step…" onSave={(t) => updateGoal(cid, g.id, { firstTinyStep: t })} className="text-sm text-muted" /></div>
      <button onClick={onOpen} aria-label={`Edit details of ${g.title}`} className="order-3 grid size-9 place-items-center rounded-lg text-muted hover:bg-tray hover:text-ink @xl:order-none @xl:col-start-6 @xl:row-start-1 @xl:size-8 @3xl:col-start-7"><Pencil size={16} aria-hidden /></button>
    </li>
  );
}

/** One compact table: a slim divider row per category (click to fold, hover for a +), then its goals. Empty categories stay folded. */
function GoalList({ goals, loaded, cid, uid, couple, onOpen, cat, isOpen, setOpen, flashId }: {
  goals: Goal[]; loaded: boolean; cid: string; uid: string; couple: Couple; onOpen: (id: string) => void;
  cat: GoalItem['category'] | 'all'; isOpen: (c: GoalItem['category']) => boolean; setOpen: (c: GoalItem['category'], open: boolean) => void; flashId: string | null;
}) {
  const [adding, setAdding] = useState<string | null>(null);
  return (
    <div className="@container overflow-hidden rounded-2xl border border-line bg-card">
      <div aria-hidden className={`hidden border-b border-line bg-tray/50 px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-muted ${ROW}`}><span /><span>Goal</span><span>When</span><span>Whose</span><span>Status</span><span className="hidden @3xl:block">First tiny step</span><span /></div>
      {CATS.filter((c) => cat === 'all' || c.id === cat).map((c, gi) => {
        const list = goals.filter((g) => g.category === c.id);
        const done = list.filter((g) => g.status === 'done').length, pct = list.length ? Math.round((done / list.length) * 100) : 0;
        const open = isOpen(c.id);
        return (
          <section key={c.id} aria-label={`${c.label} goals`} className={gi ? 'border-t border-line' : ''}>
            <div className="group/h flex items-center gap-1 bg-tray/40 px-2 hover:bg-tray/70">
              <button onClick={() => setOpen(c.id, !open)} aria-expanded={open} className="flex min-h-9 min-w-0 flex-1 items-center gap-2 text-left">
                <ChevronDown size={16} className={`shrink-0 text-muted transition ${open ? '' : '-rotate-90'}`} aria-hidden />
                <span className="whitespace-nowrap font-bold">{c.emoji} {c.label}</span><span className="font-mono text-xs text-muted">{list.length}</span>
                {list.length > 0 && <><span className="font-mono text-xs text-muted">{done}/{list.length}</span>
                  <span className="h-1.5 w-16 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={`${c.label} progress`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span className="block h-full rounded-full bg-sage" style={{ width: `${pct}%` }} /></span></>}
              </button>
              <button onClick={() => { setOpen(c.id, true); setAdding(c.id); }} aria-label={`New ${c.label} goal`} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-card hover:text-ink focus-visible:opacity-100 md:opacity-0 md:group-hover/h:opacity-100"><Plus size={16} aria-hidden /></button>
            </div>
            {open && (
              <>
                <ul>{list.map((g) => <GoalRow key={g.id} g={g} cid={cid} uid={uid} couple={couple} onOpen={() => onOpen(g.id)} flash={g.id === flashId} />)}</ul>
                {loaded && !list.length && adding !== c.id && <p className="border-t border-line/60 px-4 py-1.5 text-sm text-muted">No {c.label.toLowerCase()} goals yet. Use the + to add one.</p>}
                {adding === c.id && <div className="border-t border-line/60 p-2"><QuickAdd label={c.label} onAdd={(t) => quickAdd(cid, t, curQuarter(), { category: c.id })} onClose={() => setAdding(null)} /></div>}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** Toolbar (view tabs + group/filter) and the chosen view of the couple's goals. Shared by the Tracker and the Plan wizard.
 *  lockedCat: show only that category (the Plan wizard's tabs choose it). flash: briefly highlight the goal with that title once it arrives. */
export function GoalWorkspace({ couple, uid, items, view, onView, tabs, aside, checkIn, bodyClass = '', lockedCat, flash, children }: {
  couple: Couple; uid: string; items: Goal[] | null; view: string; onView: (v: string) => void; tabs: [string, string][]; aside?: ReactNode;
  checkIn?: (quarter: string) => CheckInLink | undefined; bodyClass?: string; lockedCat?: GoalItem['category']; flash?: { title: string } | null; children?: ReactNode;
}) {
  const cid = couple.id;
  const [group, setGroup] = useState<Group>('quarter');
  const [pickedCat, setCat] = useState<GoalItem['category'] | 'all'>('all');
  const [userOpen, setUserOpen] = useState<Partial<Record<GoalItem['category'], boolean>>>({});
  const [peek, setPeek] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const handled = useRef<unknown>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const goals = items ?? [];
  const cat = lockedCat ?? pickedCat;
  const peeked = goals.find((g) => g.id === peek);
  const count = (c: GoalItem['category']) => goals.filter((g) => g.category === c).length;
  // a group is open when you opened it, or by default when it has goals (or when there are no goals at all)
  const isOpen = (c: GoalItem['category']) => userOpen[c] ?? (!!lockedCat || count(c) > 0 || !goals.length);
  const allOpen = CATS.every((c) => isOpen(c.id));
  const catSelect = 'min-h-9 min-w-0 rounded-2xl border-[1.5px] border-edge bg-tray px-3 text-sm font-semibold';
  const catOptions = <><option value="all">All categories</option>{CATS.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}</>;

  useEffect(() => {
    if (!flash || handled.current === flash) return;
    const g = goals.find((x) => x.title === flash.title);
    if (!g) return; // not here yet: the snapshot with the new goal will run this again
    handled.current = flash;
    setUserOpen((o) => ({ ...o, [g.category]: true }));
    if (!lockedCat && pickedCat !== 'all' && pickedCat !== g.category) setCat('all');
    setFlashId(g.id);
    clearTimeout(timer.current); timer.current = setTimeout(() => setFlashId(null), 2200);
    setTimeout(() => document.querySelector(`[data-goal="${g.id}"]`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 60);
  }, [flash, goals, lockedCat, pickedCat]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <>
      {/* phones: tabs on their own full-width row, controls wrap underneath (nothing scrolls sideways); md+: everything on one row */}
      <div className="flex shrink-0 flex-col gap-2 md:flex-row md:items-center md:border-b md:border-line">
        <div role="tablist" aria-label="View" className="grid auto-cols-fr grid-flow-col border-b border-line md:flex md:border-0">
          {tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={view === id} onClick={() => onView(id)} className={`min-h-11 whitespace-nowrap border-b-2 px-3 text-center font-bold ${view === id ? 'border-terracotta text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{label}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-2 md:contents">
          {view === 'list' && !lockedCat && (
            <>
              <select aria-label="Filter by category" value={cat} onChange={(e) => setCat(e.target.value as typeof cat)} className={`${catSelect} flex-1 md:hidden`}>{catOptions}</select>
              <button onClick={() => setUserOpen(Object.fromEntries(CATS.map((c) => [c.id, !allOpen])))} className="inline-flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2 text-sm font-bold text-terracotta hover:bg-tray md:ml-1">
                <ChevronsUpDown size={16} aria-hidden /> {allOpen ? 'Collapse all' : 'Expand all'}</button>
            </>
          )}
          {view === 'board' && (
            <>
              <span className="mx-1 hidden h-5 w-px shrink-0 bg-line md:block" aria-hidden />
              <div role="group" aria-label="Group by" className="flex w-full items-center gap-1.5 md:w-auto md:shrink-0">
                <span className="text-sm text-muted">Group</span>
                {GROUPS.map(([v, l]) => <Chip key={v} className="min-w-0 flex-1 !min-h-9 !px-3 md:flex-none" active={group === v} onClick={() => setGroup(v)}>{l}</Chip>)}
              </div>
              {!lockedCat && <select aria-label="Filter by category" value={cat} onChange={(e) => setCat(e.target.value as typeof cat)} className={`${catSelect} flex-1 md:ml-1 md:flex-none`}>{catOptions}</select>}
            </>
          )}
          {aside && <span className="ml-auto shrink-0">{aside}</span>}
        </div>
      </div>
      {view === 'list' && !lockedCat && (
        <div role="group" aria-label="Show category" className="hide-scroll -mx-4 hidden shrink-0 gap-2 overflow-x-auto px-4 md:mx-0 md:flex md:px-0">
          <Chip className="shrink-0 !min-h-9 !px-3" active={cat === 'all'} onClick={() => setCat('all')}>All <span className="font-mono text-xs opacity-70">{goals.length}</span></Chip>
          {CATS.map((c) => <Chip key={c.id} className="shrink-0 !min-h-9 !px-3" active={cat === c.id} onClick={() => setCat(c.id)}>{c.emoji} {c.label} <span className="font-mono text-xs opacity-70">{count(c.id)}</span></Chip>)}
        </div>
      )}
      <div className={`min-h-0 ${view === 'board' ? '' : 'scroll-quiet lg:overflow-y-auto'} ${bodyClass}`}>
        {view === 'board' ? <GoalBoard goals={goals} loaded={!!items} cid={cid} uid={uid} couple={couple} group={group} cat={cat} onOpen={setPeek} checkIn={checkIn} flashId={flashId} />
          : view === 'list' ? <GoalList goals={goals} loaded={!!items} cid={cid} uid={uid} couple={couple} onOpen={setPeek} cat={cat} isOpen={isOpen} setOpen={(c, o) => setUserOpen((m) => (m[c] === o ? m : { ...m, [c]: o }))} flashId={flashId} />
          : children}
      </div>
      {peeked && <GoalPeek key={peeked.id} g={peeked} cid={cid} uid={uid} couple={couple} onClose={() => setPeek(null)} />}
    </>
  );
}
