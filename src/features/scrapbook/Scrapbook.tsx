import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { compressToDataUrl } from '../../lib/compressPhoto';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { reviewId, useYearReview } from '../../hooks/useYearReview';
import type { Couple } from '../../hooks/useCouple';
import { Button, Chip, ChipGroup, PageHeader } from '../../components/ui';
import { Modal } from '../../components/Modal';
import { REVIEW_YEAR } from '../../lib/year';
import type { PhotoDoc } from '../../types';
import { addPhoto, MAX_PHOTOS, removePhoto, updatePhoto, usePhotos, type Photo } from './api';
import { PhotoFrame } from './PhotoFrame';
import { PageHint } from '../../components/PageHint';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthKey = (i: number) => `${REVIEW_YEAR}-${String(i + 1).padStart(2, '0')}`;
const TAGS: PhotoDoc['tag'][] = ['travel', 'food', 'milestone', 'random'];
const FRAMES: [PhotoDoc['frameStyle'], string][] = [['polaroid', 'Polaroid'], ['washi-tape', 'Washi tape'], ['film-strip', 'Film strip'], ['torn-paper', 'Torn paper']];

// Use the photo's own date when it's from the review year; otherwise fall back to the latest month.
function guessMonth(f: File) {
  const d = new Date(f.lastModified);
  return d.getFullYear() === REVIEW_YEAR ? monthKey(d.getMonth()) : monthKey(11);
}

function Sheet({ photo, rid, mine, onClose }: { photo: Photo; rid: string; mine: boolean; onClose: () => void }) {
  const [caption, setCaption] = useState(photo.caption);
  const [month, setMonth] = useState(photo.month);
  const [tag, setTag] = useState(photo.tag);
  const [frame, setFrame] = useState(photo.frameStyle);
  const [err, setErr] = useState('');

  const save = async () => {
    try { await updatePhoto(rid, photo.id, { caption: caption.trim(), month, tag, frameStyle: frame }); onClose(); }
    catch { setErr("Couldn't save. Try again?"); }
  };
  const del = async () => { if (confirm('Remove this photo from your scrapbook?')) { await removePhoto(rid, photo.id); onClose(); } };

  return (
    <Modal title={mine ? 'Make it yours' : 'Photo'} onClose={onClose} footer={mine ? <Button className="w-full" onClick={save}>Save</Button> : undefined}>
        <div className="mx-auto w-48"><PhotoFrame photo={{ ...photo, caption, frameStyle: frame, rotation: 0 }} /></div>
        {mine ? (
          <>
            <label className="block text-sm font-semibold">Caption <span className="font-normal text-muted">({caption.length}/80)</span>
              <input value={caption} maxLength={80} onChange={(e) => setCaption(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-2xl border border-line bg-canvas px-4 font-hand text-xl" placeholder="The day we…" />
            </label>
            <label className="block text-sm font-semibold">Month
              <select value={month} onChange={(e) => setMonth(e.target.value)} className="mt-1 min-h-11 w-full rounded-2xl border border-line bg-canvas px-3">
                {MONTHS.map((m, i) => <option key={m} value={monthKey(i)}>{m} {REVIEW_YEAR}</option>)}
              </select>
            </label>
            <ChipGroup label="Tag">{TAGS.map((t) => <Chip key={t} active={tag === t} onClick={() => setTag(t)}>{t}</Chip>)}</ChipGroup>
            <ChipGroup label="Frame">{FRAMES.map(([v, l]) => <Chip key={v} active={frame === v} onClick={() => setFrame(v)}>{l}</Chip>)}</ChipGroup>
            {err && <p role="alert" className="text-sm text-terracotta">{err}</p>}
            <div className="flex justify-end border-t border-line pt-2"><Button variant="ghost" onClick={del} aria-label="Remove photo"><Trash2 size={18} aria-hidden /></Button></div>
          </>
        ) : (
          <>
            <p className="text-center font-hand text-xl text-muted">{photo.caption || 'No caption yet'}. Only the person who added a photo can edit it.</p>
            <Button variant="ghost" className="w-full" onClick={del}>Remove photo</Button>
          </>
        )}
    </Modal>
  );
}

export function Scrapbook({ couple, uid }: { couple: Couple; uid: string }) {
  const rid = reviewId(couple.id);
  const photos = usePhotos(rid);
  const review = useYearReview(couple.id);
  // self-heal: the real list is right here, so fix the counter if it ever drifted (or never existed)
  useEffect(() => { if (photos && review && review.photoCount !== photos.length) updateDoc(doc(db, 'yearReviews', rid), { photoCount: photos.length }).catch(() => {}); }, [photos?.length, review?.photoCount]); // eslint-disable-line react-hooks/exhaustive-deps
  const input = useRef<HTMLInputElement>(null);
  const [tag, setTag] = useState<PhotoDoc['tag'] | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  const count = photos?.length ?? 0;
  const shown = (photos ?? []).filter((p) => tag === 'all' || p.tag === tag);
  const open = photos?.find((p) => p.id === openId) ?? null;

  const onFiles = async (files: FileList | null) => {
    if (!files?.length || !photos) return;
    const taken = new Set(photos.map((p) => p.id));
    const list = [...files].slice(0, MAX_PHOTOS - taken.size);
    if (!list.length) { setStatus('Your board is full (20/20). Remove a photo to add another.'); return; }
    let last = '';
    try {
      for (const [n, f] of list.entries()) {
        setStatus(`Shrinking & pinning ${n + 1}/${list.length}…`);
        last = await addPhoto(rid, uid, await compressToDataUrl(f), guessMonth(f), taken);
        taken.add(last);
      }
      setStatus(files.length > list.length ? `Added ${list.length}. The board holds ${MAX_PHOTOS} max.` : '');
      if (list.length === 1) setOpenId(last); // single upload: jump straight to captioning
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Upload failed.'); }
    if (input.current) input.current.value = '';
  };

  return (
    <main className="w-full space-y-5 px-4 pb-28 pt-0 md:px-8 md:pb-10 lg:px-10">
      <PageHeader hint={<PageHint id="scrapbook">Pin 3 or more favorite photos from {REVIEW_YEAR}. Your Wrapped and Vision Board need them, and you both see this board.</PageHint>} kicker={<>Our {REVIEW_YEAR}</>} title="Scrapbook" actions={<>
          <span className="rounded-full bg-butter/40 px-3 py-1 font-mono text-sm" aria-label={`${count} of ${MAX_PHOTOS} photos`}>{count}/{MAX_PHOTOS}</span>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
          <Button disabled={!photos || count >= MAX_PHOTOS} onClick={() => input.current?.click()} className="inline-flex items-center gap-2"><ImagePlus size={18} /><span className="sr-only sm:not-sr-only">Add photos</span></Button></>} />

      <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-sage transition-all" style={{ width: `${(count / MAX_PHOTOS) * 100}%` }} /></div>
      {status && <p role="status" className="text-sm font-semibold text-muted">{status}</p>}

      <div className="flex flex-wrap gap-2">
        {(['all', ...TAGS] as const).map((t) => <Chip key={t} active={tag === t} onClick={() => setTag(t)}>{t === 'all' ? 'All' : t}</Chip>)}
      </div>

      {photos && !count ? (
        <div className="rounded-3xl border-2 border-dashed border-line p-10 text-center">
          <p className="font-hand text-3xl">Nothing pinned yet</p>
          <p className="mt-1 text-muted">Add up to 20 favorite moments from {REVIEW_YEAR}. They&apos;re shrunk on your device before saving.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 px-3 pt-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {shown.map((p) => <li key={p.id}><PhotoFrame photo={p} onClick={() => setOpenId(p.id)} /></li>)}
        </ul>
      )}

      {open && <Sheet key={open.id} photo={open} rid={rid} mine={open.uploadedBy === uid} onClose={() => setOpenId(null)} />}
    </main>
  );
}
