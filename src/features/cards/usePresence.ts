import { useEffect, useRef, useState } from 'react';
import { collection, doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { PartnerDoc } from '../../types';

const HEARTBEAT_MS = 30_000;
const ONLINE_WINDOW_MS = 60_000;

export function usePartnerDocs(rid: string) {
  const [partners, setPartners] = useState<Record<string, PartnerDoc>>({});
  useEffect(() => onSnapshot(collection(db, 'yearReviews', rid, 'partners'), (s) =>
    setPartners(Object.fromEntries(s.docs.map((d) => [d.id, d.data() as PartnerDoc])))), [rid]);
  return partners;
}

/** Heartbeats my own partner doc and streams both partner docs. Online = last heartbeat < 60s ago. */
export function usePresence(rid: string, uid: string, cardIndex: number, totalCards: number) {
  const partners = usePartnerDocs(rid);
  const [ready, setReady] = useState(false);
  const latest = useRef({ cardIndex, totalCards });
  latest.current = { cardIndex, totalCards };
  const ref = doc(db, 'yearReviews', rid, 'partners', uid);

  useEffect(() => {
    let off = false;
    const beat = () => { if (!document.hidden) updateDoc(ref, { ...latest.current, lastActiveAt: serverTimestamp() }).catch(() => {}); };
    (async () => {
      if (!(await getDoc(ref)).exists())
        await setDoc(ref, { ...latest.current, lastActiveAt: serverTimestamp(), submitted: false, lockedRevealReady: false } satisfies Record<string, unknown>);
      if (!off) setReady(true);
    })();
    const t = setInterval(beat, HEARTBEAT_MS);
    document.addEventListener('visibilitychange', beat);
    return () => { off = true; clearInterval(t); document.removeEventListener('visibilitychange', beat); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rid, uid]);

  useEffect(() => { // push progress immediately when the card changes
    if (ready) updateDoc(ref, { currentCardIndex: cardIndex, totalCards, lastActiveAt: serverTimestamp() }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, cardIndex, totalCards]);

  return partners;
}

/** Re-renders every 15s so "online" can expire without a new snapshot. */
export function useNow(ms = 15_000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export function isOnline(p: PartnerDoc | undefined, now: number) {
  if (!p) return false;
  const t = p.lastActiveAt?.toMillis?.() ?? now; // null while the server timestamp is still pending
  return now - t < ONLINE_WINDOW_MS;
}
