import { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { Check, Download, LogOut, MessageSquarePlus, Share } from 'lucide-react';
import { db } from '../../lib/firebase';
import { logOut } from '../../hooks/useAuth';
import type { Couple } from '../../hooks/useCouple';
import { usePwaInstall, useOnline } from '../../hooks/usePwaInstall';
import { reviewId, useYearReview } from '../../hooks/useYearReview';
import { Button, Card, Chip, PageHeader } from '../../components/ui';
import { useGuide } from '../guide/GuideModal';
import type { AgeGroup, UserDoc, YearReviewDoc } from '../../types';
import { FeedbackSheet } from '../feedback/FeedbackSheet';
import { resetHints } from '../../components/PageHint';

const AGES: AgeGroup[] = ['18-24', '25-29', '30-35', '36+'];
export const THEMES: { id: YearReviewDoc['theme']; label: string; note: string; swatch: string[] }[] = [
  { id: 'cream-sage', label: 'Cream Sage', note: "Warm paper. Follows your device's dark mode.", swatch: ['#FAF6F0', '#D9826C', '#8FA998', '#F4D37B'] },
  { id: 'espresso-gold', label: 'Espresso Gold', note: 'Cozy dark with a golden accent.', swatch: ['#1E1B18', '#E6B94A', '#9DB8A6', '#F5EFE6'] },
  { id: 'lavender-cloud', label: 'Lavender Cloud', note: 'Soft, airy and purple.', swatch: ['#F4F0FA', '#B39CE6', '#9CC4B2', '#2B2640'] },
];
const field = 'min-h-11 w-full rounded-2xl border-[1.5px] border-edge bg-tray px-4';

export function Settings({ couple, uid, profile, isDev }: { couple: Couple; uid: string; profile: UserDoc; isDev: boolean }) {
  const rid = reviewId(couple.id);
  const review = useYearReview(couple.id);
  const install = usePwaInstall();
  const online = useOnline();
  const [name, setName] = useState(profile.displayName);
  const [saved, setSaved] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [tips, setTips] = useState(false);
  const guide = useGuide();

  const saveName = async () => {
    const n = name.trim();
    if (!n || n === profile.displayName) return;
    await updateDoc(doc(db, 'users', uid), { displayName: n });
    await updateDoc(doc(db, 'couples', couple.id), { [`partnerNames.${uid}`]: n }); // so your partner sees the new name too
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  return (
    <main className="w-full space-y-6 px-4 pb-28 pt-0 md:px-8 md:pb-10 lg:px-10">
      <PageHeader kicker="Make it yours" title="Settings" />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="font-bold">Profile</h2>
          <label className="block text-sm font-semibold">Your name <span className="font-normal text-muted">(your partner sees this)</span>
            <div className="mt-1 flex gap-2"><input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveName()} className={field} />
              <Button onClick={saveName} disabled={!name.trim() || name.trim() === profile.displayName} className="shrink-0">{saved ? 'Saved ✓' : 'Save'}</Button></div>
          </label>
          <div><p className="mb-1 text-sm font-semibold">Age group <span className="font-normal text-muted">(picks your tips and future cards; your current deck stays as it is)</span></p>
            <div role="group" aria-label="Age group" className="flex flex-wrap gap-2">{AGES.map((a) => <Chip key={a} active={profile.ageGroup === a} onClick={() => updateDoc(doc(db, 'users', uid), { ageGroup: a })}>{a}</Chip>)}</div></div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-bold">Theme <span className="font-normal text-muted">(shared, so you both see the same one)</span></h2>
          <div role="radiogroup" aria-label="Theme" className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
            {THEMES.map((t) => { const on = (review?.theme ?? 'cream-sage') === t.id; return (
              <button key={t.id} role="radio" aria-checked={on} onClick={() => updateDoc(doc(db, 'yearReviews', rid), { theme: t.id })}
                className={`space-y-2 rounded-2xl border-[1.5px] p-3 text-left ${on ? 'border-ink bg-sage/30 shadow-[0_3px_0_rgba(43,38,35,0.25)]' : 'border-edge bg-tray hover:border-ink/60'}`}>
                <span className="flex gap-1" aria-hidden>{t.swatch.map((c) => <span key={c} className="size-6 rounded-full border border-edge" style={{ background: c }} />)}</span>
                <span className="flex items-center gap-1 font-bold">{on && <Check size={16} strokeWidth={3} aria-hidden />}{t.label}</span><span className="block text-xs text-muted">{t.note}</span>
              </button>); })}
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-bold">App</h2>
          <p className="text-sm" role="status"><span aria-hidden>{online ? '🟢' : '🟠'}</span> {online ? 'Online. Everything syncs live.' : 'Offline. Your answers are saved on this device and will sync when you reconnect.'}</p>
          {install.installed ? <p className="text-sm font-semibold">✅ Installed on this device.</p>
            : install.canInstall ? <Button className="inline-flex items-center gap-2" onClick={install.install}><Download size={18} aria-hidden /> Install Two-Gether</Button>
            : install.ios ? <p className="flex items-start gap-2 rounded-2xl bg-butter/30 p-3 text-sm"><Share size={18} className="mt-0.5 shrink-0" aria-hidden /> To install on iPhone or iPad, tap the Share button in Safari, then &ldquo;Add to Home Screen&rdquo;.</p>
            : <p className="text-sm text-muted">Install isn&apos;t available in this browser. Chrome, Edge and Safari on iOS can install it.</p>}
        </Card>


        <Card className="space-y-2">
          <h2 className="font-bold">Help &amp; account</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={guide.open}>How it works</Button>
            <Button variant="outline" onClick={() => { resetHints(); setTips(true); setTimeout(() => setTips(false), 2500); }}>{tips ? 'Tips are back ✓' : 'Show page tips again'}</Button>
            <Button variant="outline" className="inline-flex items-center gap-2" onClick={() => setFeedback(true)}><MessageSquarePlus size={18} aria-hidden /> Send feedback</Button>
            {isDev && <Link to="/dev" className="inline-flex min-h-11 items-center rounded-2xl border-[1.5px] border-edge bg-tray px-5 font-bold">Developer dashboard</Link>}
            <Button variant="outline" className="inline-flex items-center gap-2" onClick={logOut}><LogOut size={18} aria-hidden /> Sign out</Button>
          </div>
        </Card>
      </div>
      {feedback && <FeedbackSheet uid={uid} onClose={() => setFeedback(false)} />}
    </main>
  );
}
