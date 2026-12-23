import { collection, doc, increment, onSnapshot, runTransaction, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from '../../lib/firebase';
import { bump, bumpDaily } from '../../lib/analytics';
import type { PhotoDoc } from '../../types';

export type Photo = PhotoDoc & { id: string };
export const MAX_PHOTOS = 20;
const SLOTS = Array.from({ length: MAX_PHOTOS }, (_, i) => `slot-${String(i + 1).padStart(2, '0')}`);

export function usePhotos(rid: string) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  useEffect(() => onSnapshot(collection(db, 'yearReviews', rid, 'photos'), (s) =>
    setPhotos(s.docs.map((d) => ({ id: d.id, ...(d.data() as PhotoDoc) })).sort((a, b) => a.month.localeCompare(b.month) || a.id.localeCompare(b.id)))), [rid]);
  return photos;
}

/** Takes the first free slot. The transaction refuses to overwrite, so two partners uploading at once can't clobber each other. */
export async function addPhoto(rid: string, uid: string, dataUrl: string, month: string, taken: Set<string>) {
  for (const slot of SLOTS.filter((s) => !taken.has(s))) {
    const ref = doc(db, 'yearReviews', rid, 'photos', slot);
    try {
      await runTransaction(db, async (tx) => {
        if ((await tx.get(ref)).exists()) throw new Error('slot-taken');
        tx.update(doc(db, 'yearReviews', rid), { photoCount: increment(1) });
        tx.set(ref, {
          dataUrl, caption: '', month, tag: 'random', uploadedBy: uid, frameStyle: 'polaroid',
          rotation: Math.floor(Math.random() * 13) - 6, createdAt: serverTimestamp(),
        });
      });
      bump('totalPhotosStored'); bumpDaily('photosUploaded');
      return slot;
    } catch (e) { if (!(e instanceof Error && e.message === 'slot-taken')) throw e; }
  }
  throw new Error('Your board is full (20/20). Remove a photo to add another.');
}

export const updatePhoto = (rid: string, id: string, patch: Partial<Pick<PhotoDoc, 'caption' | 'month' | 'tag' | 'frameStyle'>>) =>
  updateDoc(doc(db, 'yearReviews', rid, 'photos', id), patch);

export async function removePhoto(rid: string, id: string) {
  const b = writeBatch(db);
  b.delete(doc(db, 'yearReviews', rid, 'photos', id));
  b.update(doc(db, 'yearReviews', rid), { photoCount: increment(-1) });
  await b.commit();
  bump('totalPhotosStored', -1);
}
