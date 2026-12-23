import { useEffect, useState, type ReactNode } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { Check, RefreshCw } from 'lucide-react';
import { db } from '../../lib/firebase';
import { Chip } from '../../components/ui';
import {
  BUDGET_BUCKETS, DEBT_CHIPS, HALF_PROMPTS, ICEBREAKERS, REFLECTION_BY_ID, VIBES,
} from '../../content/questions';
import type { AnswersDoc, BudgetBucket, HalfAndHalfDoc, Who } from '../../types';
import { GOALS, PLAN_YEAR, REVIEW_YEAR } from '../../lib/year';

export interface CardCtx {
  rid: string; cid: string; uid: string; meName: string; partnerName: string; iAmA: boolean;
  answers: AnswersDoc; update: (fn: (a: AnswersDoc) => AnswersDoc) => void; shuffle: () => void;
}

const Shuffle = ({ onClick }: { onClick: () => void }) => (
  <button onClick={onClick} className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl px-3 text-sm font-semibold text-muted hover:text-ink">
    <RefreshCw size={16} /> Shuffle
  </button>
);
const Prompt = ({ emoji, children }: { emoji?: string; children: ReactNode }) => (
  <h2 className="font-serif text-2xl font-extrabold leading-snug">{emoji && <span className="mr-2">{emoji}</span>}{children}</h2>
);
const Note = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <textarea value={value} onChange={(e) => onChange(e.target.value)} maxLength={280} rows={3} placeholder={placeholder}
    className="w-full rounded-2xl border-[1.5px] border-edge bg-tray p-3 font-hand text-xl placeholder:text-muted" />
);

function useDebounced(value: string, ms: number, commit: (v: string) => void) {
  useEffect(() => { const t = setTimeout(() => commit(value), ms); return () => clearTimeout(t); /* eslint-disable-next-line */ }, [value]);
}

/** True/false once you have touched a card, null for the shared co-op cards that don't live in your own answers doc. */
export function isAnswered(cardId: string, a: AnswersDoc): boolean | null {
  if (cardId.startsWith('ib')) return a.icebreakers[cardId] !== undefined;
  if (cardId === 'vibe') return VIBES.some((v) => a.vibeRatings[v.key] != null);
  if (cardId === 'money') { const f = a.financials; return f.savedAmount != null || f.guiltFreeBudget != null || !!f.debtStatus; }
  if (cardId === 'half' || cardId === 'coins') return null;
  const r = a.reflections[cardId];
  return !!r && (r.chips.length > 0 || !!r.note.trim());
}

const Hint = ({ children }: { children: ReactNode }) => <p className="text-sm font-semibold text-muted">{children}</p>;

/** One big, obviously-pressable answer (radio semantics). */
function Choice({ label, initial, picked, onPick, hotkey }: { label: string; initial: string; picked: boolean; onPick: () => void; hotkey: string }) {
  return (
    <button type="button" role="radio" aria-checked={picked} onClick={onPick}
      className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-[1.5px] px-4 text-left text-base font-bold transition active:scale-[0.98] ${
        picked ? 'border-ink bg-sage text-on-accent shadow-[0_3px_0_rgba(43,38,35,0.25)]' : 'border-edge bg-tray text-ink hover:border-ink/60'}`}>
      <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${picked ? 'bg-ink text-canvas' : 'border-[1.5px] border-edge bg-card'}`}>
        {picked ? <Check size={18} strokeWidth={3} aria-hidden /> : initial}
      </span>
      <span className="min-w-0 flex-1 break-words">{label}</span>
      <kbd className="hidden rounded border border-edge px-1.5 font-mono text-xs opacity-60 md:block" aria-hidden>{hotkey}</kbd>
    </button>
  );
}

export function IcebreakerCard({ id, c }: { id: string; c: CardCtx }) {
  const q = ICEBREAKERS.find((i) => i.id === id)!;
  const picked = c.answers.icebreakers[id];
  const opts: [Who, string][] = [['me', c.meName], ['partner', c.partnerName], ['both', 'Both of us']];
  const pick = (w: Who) => c.update((a) => ({ ...a, icebreakers: { ...a.icebreakers, [id]: w } }));
  useEffect(() => { // 1 / 2 / 3 on a keyboard
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select') || e.metaKey || e.ctrlKey) return;
      const i = ['1', '2', '3'].indexOf(e.key);
      if (i >= 0) pick(opts[i][0]);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, c.meName, c.partnerName]);
  return (
    <div className="space-y-5">
      <p className="font-hand text-xl text-terracotta">Who&apos;s more likely…</p>
      <Prompt emoji={q.emoji}>{q.text}</Prompt>
      <Hint>Tap one to choose</Hint>
      <div role="radiogroup" aria-label={q.text} className="grid gap-2.5">
        {opts.map(([w, label], i) => <Choice key={w} label={label} initial={label[0]?.toUpperCase() ?? '?'} picked={picked === w} onPick={() => pick(w)} hotkey={String(i + 1)} />)}
      </div>
      <Shuffle onClick={c.shuffle} />
    </div>
  );
}

export function VibeCard({ c }: { c: CardCtx }) {
  return (
    <div className="space-y-4">
      <p className="font-hand text-xl text-terracotta">Vibe Check (1–10)</p>
      <Prompt>How did {REVIEW_YEAR} feel for us?</Prompt>
      <Hint>Drag each slider. 1 = rough, 10 = amazing</Hint>
      {VIBES.map((v) => {
        const val = c.answers.vibeRatings[v.key];
        return (
          <label key={v.key} className="block">
            <span className="flex justify-between text-sm font-semibold">
              <span>{v.emoji} {v.label}</span><span className="font-mono">{val ?? '—'}</span>
            </span>
            <input type="range" min={1} max={10} value={val ?? 5} aria-label={v.label}
              onChange={(e) => c.update((a) => ({ ...a, vibeRatings: { ...a.vibeRatings, [v.key]: +e.target.value } }))}
              className="h-11 w-full accent-[var(--terracotta)]" />
          </label>
        );
      })}
    </div>
  );
}

export function ReflectionCard({ id, c }: { id: string; c: CardCtx }) {
  const q = REFLECTION_BY_ID[id];
  const cur = c.answers.reflections[id] ?? { chips: [], note: '' };
  const set = (next: typeof cur) => c.update((a) => ({ ...a, reflections: { ...a.reflections, [id]: next } }));
  return (
    <div className="space-y-4">
      <Prompt>{q.prompt}</Prompt>
      <Hint>Pick all that fit</Hint>
      <div className="flex flex-wrap gap-2">
        {q.chips.map((chip) => (
          <Chip key={chip} active={cur.chips.includes(chip)}
            onClick={() => set({ ...cur, chips: cur.chips.includes(chip) ? cur.chips.filter((x) => x !== chip) : [...cur.chips, chip] })}>{chip}</Chip>
        ))}
      </div>
      <Note value={cur.note} onChange={(note) => set({ ...cur, note })} placeholder="Want to say more? (optional)" />
      <Shuffle onClick={c.shuffle} />
    </div>
  );
}

export function MoneyCard({ c }: { c: CardCtx }) {
  const f = c.answers.financials;
  const set = (p: Partial<typeof f>) => c.update((a) => ({ ...a, financials: { ...a.financials, ...p } }));
  const num = (v: string) => (v === '' ? null : Math.max(0, +v));
  return (
    <div className="space-y-4">
      <p className="font-hand text-xl text-terracotta">🔒 Private until the reveal</p>
      <Prompt>Money check, no judgment.</Prompt>
      {([['savedAmount', 'Saved this year (₱)'], ['guiltFreeBudget', 'Guilt-free fun budget / month (₱)']] as const).map(([k, label]) => (
        <label key={k} className="block space-y-1 text-sm font-semibold">{label}
          <input inputMode="numeric" type="number" min={0} value={f[k] ?? ''} onChange={(e) => set({ [k]: num(e.target.value) })}
            className="min-h-11 w-full rounded-2xl border border-line bg-canvas px-4 text-base" placeholder="Skip if you like" />
        </label>
      ))}
      <div className="flex flex-wrap gap-2">
        {DEBT_CHIPS.map((d) => <Chip key={d} active={f.debtStatus === d} onClick={() => set({ debtStatus: f.debtStatus === d ? '' : d })}>{d}</Chip>)}
      </div>
    </div>
  );
}

/** Tag-team card. A = partnerIds[0]. Round 1: A starts, B finishes. Round 2: B starts, A finishes. */
export function HalfCard({ c }: { c: CardCtx }) {
  const ref = doc(db, 'yearReviews', c.rid, 'coop', 'halfAndHalf');
  const [shared, setShared] = useState<Partial<HalfAndHalfDoc>>({});
  const [mine, setMine] = useState<Record<string, string> | null>(null);
  useEffect(() => onSnapshot(ref, (s) => {
    const d = (s.data() ?? {}) as Partial<HalfAndHalfDoc>;
    setShared(d);
    setMine((m) => m ?? { start: (c.iAmA ? d.aStart : d.bStart) ?? '', finish: (c.iAmA ? d.aFinish : d.bFinish) ?? '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [c.rid]);

  const myStart = c.iAmA ? 'aStart' : 'bStart';
  const myFinish = c.iAmA ? 'aFinish' : 'bFinish';
  const theirStart = shared[c.iAmA ? 'bStart' : 'aStart'];
  const save = (k: string, v: string) => {
    const cur = (shared as Record<string, string>)[k];
    if (mine && v !== (cur ?? '')) setDoc(ref, { [k]: v }, { merge: true });
  };
  useDebounced(mine?.start ?? '', 600, (v) => save(myStart, v));
  useDebounced(mine?.finish ?? '', 600, (v) => save(myFinish, v));
  // Round 1 is A starting; round 2 is B starting. Mine = whichever round I start.
  const myRound = HALF_PROMPTS[c.iAmA ? 0 : 1];
  const theirRound = HALF_PROMPTS[c.iAmA ? 1 : 0];
  if (!mine) return null;
  return (
    <div className="space-y-4">
      <p className="font-hand text-xl text-terracotta">Tag-team card 🤝</p>
      <p className="text-sm font-semibold">You start</p>
      <Prompt>{myRound.start}</Prompt>
      <Note value={mine.start} onChange={(start) => setMine({ ...mine, start })} placeholder="Write the first half…" />
      <p className="text-sm font-semibold">{c.partnerName} started:</p>
      <p className="rounded-2xl bg-butter/25 p-3 font-hand text-xl">
        {theirStart ? `${theirRound.start} ${theirStart}` : `Waiting for ${c.partnerName} to write theirs…`}
      </p>
      {theirStart && <>
        <p className="font-serif text-lg font-bold">{theirRound.finish}</p>
        <Note value={mine.finish} onChange={(finish) => setMine({ ...mine, finish })} placeholder="Finish their sentence…" />
      </>}
    </div>
  );
}

/** 100-Coin Fun Budget Splitter: one shared board, both partners tap coins live. */
export function CoinsCard({ c }: { c: Pick<CardCtx, 'cid'> }) {
  const ref = doc(db, GOALS, c.cid);
  const [split, setSplit] = useState<Partial<Record<BudgetBucket, number>>>({});
  useEffect(() => onSnapshot(ref, (s) => setSplit((s.data()?.funBudgetSplit ?? {}) as typeof split)), [c.cid]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = BUDGET_BUCKETS.reduce((n, b) => n + (split[b.key] ?? 0), 0);
  const bump = (k: BudgetBucket, d: number) => {
    const v = Math.max(0, (split[k] ?? 0) + d);
    if (d > 0 && total >= 100) return;
    setDoc(ref, { funBudgetSplit: { [k]: v } }, { merge: true });
  };
  return (
    <div className="space-y-4">
      <p className="font-hand text-xl text-terracotta">Co-op: {PLAN_YEAR} Fun Budget 🪙</p>
      <Prompt>Spend 100 coins together.</Prompt>
      <p className="rounded-2xl bg-butter/30 px-3 py-2 text-center font-mono text-sm" aria-live="polite">
        {total === 100 ? '🎉 All 100 coins placed!' : total > 100 ? `Over by ${total - 100}. Trim together.` : `${100 - total} coins left, you both see changes live`}
      </p>
      <ul className="space-y-1">
        {BUDGET_BUCKETS.map((b) => (
          <li key={b.key} className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{b.emoji} {b.label}</span>
            <span className="flex items-center gap-2">
              <button aria-label={`Fewer coins for ${b.label}`} onClick={() => bump(b.key, -5)} className="size-11 rounded-full border border-line text-xl">−</button>
              <span className="w-10 text-center font-mono text-lg">{split[b.key] ?? 0}</span>
              <button aria-label={`More coins for ${b.label}`} onClick={() => bump(b.key, 5)} className="size-11 rounded-full border border-line text-xl">+</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
