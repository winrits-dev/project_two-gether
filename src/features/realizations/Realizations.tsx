import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Couple } from '../../hooks/useCouple';
import { reviewId, useYearReview } from '../../hooks/useYearReview';
import { Button, Card, Chip } from '../../components/ui';
import { REVIEW_YEAR } from '../../lib/year';
import type { AgeGroup, Realization, RealizationTag } from '../../types';
import { CardsTabs } from '../cards/Cards';
import { useAnswers } from '../cards/useAnswers';
import { PageHint } from '../../components/PageHint';

export const MAX_REALIZATIONS = 10;
export const TEXT_MAX = 140;
export const TAGS: { id: RealizationTag; label: string; emoji: string }[] = [
  { id: 'win', label: 'Win', emoji: '🏆' }, { id: 'lesson', label: 'Lesson', emoji: '📚' }, { id: 'surprise', label: 'Surprise', emoji: '🎁' },
  { id: 'hard-truth', label: 'Hard truth', emoji: '🪨' }, { id: 'thanks', label: 'Thank you', emoji: '💛' },
];
/** Soft colour per category (warm palette, never neon): a pill tint and a left accent stripe. */
export const TAG_STYLE: Record<RealizationTag, { pill: string; stripe: string }> = {
  win: { pill: 'bg-sage/40', stripe: 'border-l-sage' },
  lesson: { pill: 'bg-lavender/50', stripe: 'border-l-lavender' },
  thanks: { pill: 'bg-butter/50', stripe: 'border-l-butter' },
  surprise: { pill: 'bg-terracotta/30', stripe: 'border-l-terracotta' },
  'hard-truth': { pill: 'bg-ink/10', stripe: 'border-l-ink/40' },
};
export function TagBadge({ tag }: { tag: RealizationTag }) {
  const t = TAGS.find((x) => x.id === tag)!;
  return <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${TAG_STYLE[tag].pill}`}>{t.emoji} {t.label}</span>;
}
const STARTERS = ['We realized…', 'I learned that…', 'Something that surprised me…', 'A hard truth we faced…', "I'm grateful that…", 'Next year I want us to…'];
const tagOf = (t: RealizationTag) => TAGS.find((x) => x.id === t)!;

export function Realizations({ couple, uid, age }: { couple: Couple; uid: string; age: AgeGroup }) {
  const rid = reviewId(couple.id);
  const status = useYearReview(couple.id)?.status;
  const { answers, update } = useAnswers(rid, uid, age);
  const [text, setText] = useState('');
  const [tag, setTag] = useState<RealizationTag>('lesson');
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const list: Realization[] = answers?.realizations ?? [];
  const locked = status !== undefined && status !== 'in-progress'; // the rules also stop writes after the reveal opens
  const full = list.length >= MAX_REALIZATIONS;
  const partnerName = couple.partnerNames[couple.partnerIds.find((p) => p !== uid) ?? ''] ?? 'your partner';

  const add = () => {
    const t = text.trim();
    if (!t || full || locked) return;
    update((a) => ({ ...a, realizations: [...(a.realizations ?? []), { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: t.slice(0, TEXT_MAX), tag }] }));
    setText('');
  };
  const remove = (id: string) => update((a) => ({ ...a, realizations: (a.realizations ?? []).filter((r) => r.id !== id) }));
  const saveEdit = (id: string) => {
    const t = editText.trim();
    if (t) update((a) => ({ ...a, realizations: (a.realizations ?? []).map((r) => (r.id === id ? { ...r, text: t.slice(0, TEXT_MAX) } : r)) }));
    setEditing(null);
  };

  if (!answers) return <p className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">Opening the notebook…</p>;
  return (
    <main className="w-full px-4 pb-28 pt-0 md:px-8 md:pb-10 lg:px-10">
      <div className="sticky top-0 z-10 -mx-4 bg-canvas/95 px-4 py-2 backdrop-blur md:-mx-8 md:px-8 lg:-mx-10 lg:px-10"><CardsTabs /></div>
      <div className="mb-4 mt-3"><p className="font-hand text-xl text-terracotta md:text-2xl">What did {REVIEW_YEAR} teach us?</p>
        <div className="flex items-center gap-2"><h1 className="text-2xl font-extrabold md:text-3xl">Our {REVIEW_YEAR} Realizations</h1><PageHint id="realizations">Add up to 10, one short sentence each. Short and honest is perfect. You can't add more after the reveal.</PageHint></div>
        <p className="mt-1 max-w-2xl text-sm text-muted">Short and honest is perfect. 🔒 Private until you both lock and reveal.</p></div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]">
        <Card className="space-y-4 lg:sticky lg:top-20">
          <h2 className="font-bold">Add a realization <span className="font-mono text-sm font-normal text-muted">{list.length}/{MAX_REALIZATIONS}</span></h2>
          {locked ? <p className="rounded-2xl bg-butter/30 p-3 text-sm">The reveal has opened, so realizations are now read-only. See them side by side in <Link to="/together" className="font-bold underline">Our answers</Link>.</p> : (
            <>
              <div className="hide-scroll -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" aria-label="Sentence starters">
                {STARTERS.map((st) => <Chip key={st} className="shrink-0" onClick={() => setText((t) => (t ? t : st + ' '))}>{st}</Chip>)}
              </div>
              <label className="block text-sm font-semibold">Your realization <span className="font-normal text-muted">({text.length}/{TEXT_MAX})</span>
                <textarea value={text} maxLength={TEXT_MAX} rows={2} disabled={full} onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); add(); } }}
                  placeholder={full ? 'You reached 10. Edit or remove one to add more.' : 'We realized that…'}
                  className="mt-1 w-full rounded-2xl border-[1.5px] border-edge bg-tray p-3 font-hand text-xl placeholder:text-muted" />
              </label>
              <div role="group" aria-label="What kind of realization is it?" className="hide-scroll -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
                {TAGS.map((t) => { const on = tag === t.id; return (
                  <button key={t.id} type="button" aria-pressed={on} onClick={() => setTag(t.id)} className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl border-[1.5px] px-3 text-sm font-semibold transition active:scale-95 ${TAG_STYLE[t.id].pill} ${on ? 'border-ink shadow-[0_2px_0_rgba(43,38,35,0.25)]' : 'border-edge hover:border-ink/60'}`}>
                    <span className="grid size-4 shrink-0 place-items-center">{on && <Check size={16} strokeWidth={3} aria-hidden />}</span>{t.emoji} {t.label}</button>); })}
              </div>
              <Button className="inline-flex w-full items-center justify-center gap-2" disabled={!text.trim() || full} onClick={add}><Plus size={18} aria-hidden /> Add to our list</Button>
            </>
          )}
        </Card>

        <section aria-label="Your realizations" className="min-w-0 space-y-3">
          <h2 className="font-bold">Your list <span className="font-normal text-muted">(only you can see it until the reveal; {partnerName} is writing theirs too)</span></h2>
          {!list.length ? (
            <div className="rounded-3xl border-2 border-dashed border-edge p-10 text-center"><p className="font-hand text-3xl">Nothing here yet</p><p className="mt-1 text-muted">Start with a sentence starter on the left, then tap Add.</p></div>
          ) : (
            <Card className="!p-0">
              <ol className="divide-y divide-line">
                {list.map((r, i) => (
                  <li key={r.id} className={`flex items-start gap-2 border-l-4 px-3 py-2 ${TAG_STYLE[r.tag].stripe}`}>
                    <span className="mt-1.5 shrink-0"><TagBadge tag={r.tag} /></span>
                    {editing === r.id ? (
                      <div className="min-w-0 flex-1 space-y-2">
                        <textarea autoFocus value={editText} maxLength={TEXT_MAX} rows={2} onChange={(e) => setEditText(e.target.value)} aria-label="Edit realization"
                          className="w-full rounded-2xl border-[1.5px] border-edge bg-tray p-3 font-hand text-xl" />
                        <div className="flex gap-2"><Button onClick={() => saveEdit(r.id)}>Save</Button><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
                      </div>
                    ) : <p className="min-w-0 flex-1 break-words py-1 font-hand text-xl leading-snug">{r.text}</p>}
                    {!locked && editing !== r.id && (
                      <div className="flex shrink-0">
                        <button onClick={() => { setEditing(r.id); setEditText(r.text); }} aria-label={`Edit realization ${i + 1}`} className="grid size-11 place-items-center rounded-xl text-muted hover:text-ink"><Pencil size={18} /></button>
                        <button onClick={() => remove(r.id)} aria-label={`Delete realization ${i + 1}`} className="grid size-11 place-items-center rounded-xl text-muted hover:text-ink"><Trash2 size={18} /></button>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </section>
      </div>
    </main>
  );
}
