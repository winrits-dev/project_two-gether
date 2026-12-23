import { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { BUDGET_BUCKETS } from '../../content/questions';
import { reviewId, useYearReview } from '../../hooks/useYearReview';
import type { Couple } from '../../hooks/useCouple';
import type { AnswersDoc, GoalItem, GoalsDoc, HalfAndHalfDoc } from '../../types';
import { usePhotos } from '../scrapbook/api';
import { coupleStats } from '../reveal/stats';
import type { WrappedData } from './slides';
import { GOALS } from '../../lib/year';

// The "partner appreciation" card is the 5th prompt of every age pool (ids end in -5).
function quote(a?: AnswersDoc) {
  const thanks = a?.realizations?.find((r) => r.tag === 'thanks');
  if (thanks) return thanks.text;
  const r = Object.entries(a?.reflections ?? {});
  const pick = r.find(([id, v]) => id.endsWith('-5') && (v.note || v.chips.length)) ?? r.find(([, v]) => v.note);
  return pick ? pick[1].note || pick[1].chips.join(' · ') : 'Said it with a look 💛';
}

type Extra = { a?: AnswersDoc; b?: AnswersDoc; half: WrappedData['half']; goals: string[]; split: Partial<GoalsDoc['funBudgetSplit']> };

/** Everything the post-reveal outputs (Wrapped, Vision Board) draw from. Only readable once the review is revealed. */
export function useWrappedData(couple: Couple) {
  const rid = reviewId(couple.id);
  const review = useYearReview(couple.id);
  const photos = usePhotos(rid);
  const [extra, setExtra] = useState<Extra | null>(null);
  const [error, setError] = useState('');
  const [idA, idB] = couple.partnerIds;
  const revealed = review?.status === 'revealed';

  useEffect(() => {
    if (!revealed) return;
    (async () => {
      const get = async (id: string) => (await getDoc(doc(db, 'yearReviews', rid, 'answers', id))).data() as AnswersDoc | undefined;
      const [a, b, half, items, coins] = await Promise.all([
        get(idA), get(idB), getDoc(doc(db, 'yearReviews', rid, 'coop', 'halfAndHalf')),
        getDocs(collection(db, GOALS, couple.id, 'items')), getDoc(doc(db, GOALS, couple.id)),
      ]);
      // Non-money goals first; if none yet, show where the shared fun-budget coins went.
      const split: Partial<GoalsDoc['funBudgetSplit']> = (coins.data() as GoalsDoc | undefined)?.funBudgetSplit ?? {};
      let goals = items.docs.map((d) => d.data() as GoalItem).filter((g) => g.category !== 'savings').slice(0, 3).map((g) => g.title);
      if (!goals.length) {
        goals = BUDGET_BUCKETS.filter((x) => (split[x.key] ?? 0) > 0).sort((x, y) => (split[y.key] ?? 0) - (split[x.key] ?? 0)).slice(0, 3).map((x) => `${x.emoji} ${x.label}`);
      }
      setExtra({ a, b, half: (half.data() ?? {}) as HalfAndHalfDoc, goals, split });
    })().catch(() => setError("Couldn't load your answers. Try refreshing."));
  }, [revealed, rid, couple.id, idA, idB]);

  let data: WrappedData | null = null;
  if (review && photos && extra) {
    const st = coupleStats(extra.a, extra.b);
    data = {
      year: review.year, nameA: couple.partnerNames[idA], nameB: couple.partnerNames[idB], archetype: review.coupleArchetype ?? st.archetype,
      matchScore: st.matchScore, topVibe: st.top, photos, half: extra.half, quoteA: quote(extra.a), quoteB: quote(extra.b),
      word: review.wordOfTheYear, mantra: review.coupleMantra, goals: extra.goals,
    };
  }
  return { review, data, error, rid, raw: extra };
}
