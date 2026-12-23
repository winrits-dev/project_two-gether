import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { CoupleDoc } from '../types';

export type Couple = CoupleDoc & { id: string };

export function useCouple(coupleId: string | null | undefined) {
  const [couple, setCouple] = useState<Couple | null>(null);
  useEffect(() => {
    if (!coupleId) { setCouple(null); return; }
    return onSnapshot(doc(db, 'couples', coupleId), (s) =>
      setCouple(s.exists() ? { id: s.id, ...(s.data() as CoupleDoc) } : null));
  }, [coupleId]);
  return couple;
}
