import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Chip, ChipGroup, Field } from '../../components/ui';
import type { YearReviewDoc } from '../../types';

const WORDS = ['INTENTIONAL', 'BRAVE', 'SOFT', 'ADVENTUROUS', 'STEADY', 'PLAYFUL', 'HOME', 'GROWTH'];

/** Shared by both partners: edits land on the review doc and show up live on the other screen. */
export function WordEditor({ rid, review }: { rid: string; review: YearReviewDoc }) {
  const [word, setWord] = useState<string | null>(null);
  const [mantra, setMantra] = useState<string | null>(null);
  const save = (patch: Partial<Pick<YearReviewDoc, 'wordOfTheYear' | 'coupleMantra'>>) => updateDoc(doc(db, 'yearReviews', rid), patch);
  return (
    <section className="space-y-3 rounded-3xl border border-line bg-card p-5 shadow-card">
      <h2 className="font-bold">Word of the Year</h2>
      <ChipGroup label="Pick a word">{WORDS.map((w) => <Chip key={w} active={review.wordOfTheYear === w} onClick={() => { setWord(null); save({ wordOfTheYear: w }); }}>{w}</Chip>)}</ChipGroup>
      <Field label="Or your own word"><input value={word ?? review.wordOfTheYear} maxLength={16} placeholder="LOVE" aria-label="Word of the year"
        onChange={(e) => setWord(e.target.value)} onBlur={() => word !== null && save({ wordOfTheYear: word.trim().toUpperCase() })}
        className="min-h-11 w-full rounded-2xl border border-line bg-canvas px-4 font-mono" /></Field>
      <Field label="Couple mantra" hint="(optional)"><input value={mantra ?? review.coupleMantra} maxLength={60} placeholder="Choose us, every day" aria-label="Couple mantra"
        onChange={(e) => setMantra(e.target.value)} onBlur={() => mantra !== null && save({ coupleMantra: mantra.trim() })}
        className="min-h-11 w-full rounded-2xl border border-line bg-canvas px-4 font-hand text-xl" /></Field>
      <p className="text-xs text-muted">You both see edits live. Money figures never appear on shared outputs.</p>
    </section>
  );
}
