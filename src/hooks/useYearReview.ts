import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { REVIEW_YEAR } from '../lib/year';
import type { YearReviewDoc } from '../types';

export const reviewId = (coupleId: string) => `${coupleId}_${REVIEW_YEAR}`;

export function useYearReview(coupleId: string) {
  const [review, setReview] = useState<YearReviewDoc | null>(null);
  useEffect(() => onSnapshot(doc(db, 'yearReviews', reviewId(coupleId)), (s) => setReview(s.exists() ? (s.data() as YearReviewDoc) : null)), [coupleId]);
  return review;
}
