import { useEffect, useRef, useState } from 'react';
import { addDoc, collection, deleteDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { AnimatePresence, motion } from 'framer-motion';
import { db } from '../../lib/firebase';
import type { NudgeDoc, NudgeEmoji } from '../../types';

const NUDGES: { emoji: NudgeEmoji; label: string }[] = [
  { emoji: '👀', label: 'Psst, look here' }, { emoji: '😂', label: 'This is funny' },
  { emoji: '☕', label: 'Coffee break?' }, { emoji: '❤️', label: 'Thinking of you' }, { emoji: '⏰', label: 'Hurry up!' },
];

export function Nudges({ rid, uid, partnerName }: { rid: string; uid: string; partnerName: string }) {
  const [open, setOpen] = useState(false);
  const [floating, setFloating] = useState<{ key: string; emoji: string; label: string }[]>([]);
  const first = useRef(true);

  useEffect(() => onSnapshot(collection(db, 'yearReviews', rid, 'nudges'), (s) => {
    // The first snapshot is whatever was left behind while we were away: don't replay it.
    if (first.current) { first.current = false; return; }
    for (const c of s.docChanges()) {
      if (c.type !== 'added') continue;
      const n = c.doc.data() as NudgeDoc;
      if (n.fromUid === uid) continue;
      setFloating((f) => [...f, { key: c.doc.id, emoji: n.emoji, label: n.label }]);
      setTimeout(() => setFloating((f) => f.filter((x) => x.key !== c.doc.id)), 4000);
      deleteDoc(c.doc.ref).catch(() => {}); // receiver cleans up so the collection stays empty
    }
  }), [rid, uid]);

  const send = (n: (typeof NUDGES)[number]) => {
    addDoc(collection(db, 'yearReviews', rid, 'nudges'), { fromUid: uid, ...n, createdAt: serverTimestamp() });
    setOpen(false);
  };

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-28 z-30 flex flex-col items-center gap-2" aria-live="polite">
        <AnimatePresence>
          {floating.map((f) => (
            <motion.div key={f.key} initial={{ y: 40, opacity: 0, scale: 0.6 }} animate={{ y: -20, opacity: 1, scale: 1 }}
              exit={{ y: -80, opacity: 0 }} transition={{ type: 'spring', stiffness: 120 }}
              className="rounded-full bg-card px-4 py-2 text-center shadow-card">
              <span className="text-4xl">{f.emoji}</span>
              <p className="font-hand text-lg">{partnerName}: {f.label}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="relative">
        <button aria-expanded={open} aria-label={`Send ${partnerName} a nudge`} onClick={() => setOpen(!open)}
          className="grid size-11 place-items-center rounded-full bg-butter text-2xl shadow-card active:scale-90">👋</button>
        {open && (
          <div role="menu" className="absolute right-0 top-12 z-30 flex gap-1 rounded-full bg-card p-1.5 shadow-card">
            {NUDGES.map((n) => (
              <button key={n.emoji} role="menuitem" aria-label={`Nudge ${partnerName}: ${n.label}`} onClick={() => send(n)}
                className="grid size-11 place-items-center rounded-full text-2xl active:scale-90">{n.emoji}</button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
