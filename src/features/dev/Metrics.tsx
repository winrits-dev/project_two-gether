import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Button, Card } from '../../components/ui';
import { estimatedMB, FUNNEL, QUOTA_MB, sumDays } from './calc';
import { useDaily, useSummary } from './data';

const Stat = ({ label, value, note }: { label: string; value: string | number; note?: string }) => (
  <div className="rounded-2xl bg-canvas p-3"><p className="font-mono text-xs uppercase text-muted">{label}</p><p className="text-2xl font-extrabold">{value}</p>{note && <p className="text-xs text-muted">{note}</p>}</div>
);

export function Metrics() {
  const summary = useSummary();
  const { rows: daily, error } = useDaily();
  const days = daily ?? [];

  if (summary === null || error) return (
    <Card className="space-y-3"><h2 className="font-bold">Counters aren&apos;t set up yet</h2>
      <p className="text-sm text-muted">Create the anonymous summary document (all zeros). Users&apos; apps then add to it as they use Two-Gether.</p>
      <Button onClick={() => setDoc(doc(db, 'analytics', 'summary'), { totalUsers: 0, totalCouples: 0, soloWaitingCount: 0, totalSignIns: 0, totalPhotosStored: 0, pwaInstalls: 0, updatedAt: serverTimestamp() })}>Set up counters</Button></Card>
  );
  if (summary === undefined) return <Card>Loading…</Card>;

  const paired = Math.max(0, summary.totalCouples - summary.soloWaitingCount);
  const mb = estimatedMB(Math.max(0, summary.totalPhotosStored)), pct = Math.min(100, (mb / QUOTA_MB) * 100);
  const funnel = FUNNEL.map(([k, label]) => [label, sumDays(days, k)] as const), top = Math.max(1, ...funnel.map((f) => f[1]));
  const last30 = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.now() - (29 - i) * 86400000).toISOString().slice(0, 10); return { d, v: days.find((r) => r.id === d)?.visits ?? 0 }; });
  const peak = Math.max(1, ...last30.map((x) => x.v));

  return (
    <>
      <Card className="space-y-4">
        <h2 className="font-bold">Usage</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Users" value={summary.totalUsers} /><Stat label="Couples" value={summary.totalCouples} note={`${paired} paired · ${summary.soloWaitingCount} waiting`} />
          <Stat label="Sign-ins" value={summary.totalSignIns} /><Stat label="PWA installs" value={summary.pwaInstalls} />
          <Stat label="Visits today" value={sumDays(days, 'visits', 1)} /><Stat label="Visits 7d / 30d" value={`${sumDays(days, 'visits', 7)} / ${sumDays(days, 'visits', 30)}`} note={`${sumDays(days, 'visits')} all-time`} />
        </div>
        <div><p className="mb-1 font-mono text-xs uppercase text-muted">Visits, last 30 days</p>
          <div className="flex h-20 items-end gap-0.5" role="img" aria-label={`Daily visits for the last 30 days, peak ${peak}`}>
            {last30.map((x) => <div key={x.d} title={`${x.d}: ${x.v}`} className="flex-1 rounded-t bg-sage" style={{ height: `${Math.max(3, (x.v / peak) * 100)}%`, opacity: x.v ? 1 : 0.3 }} />)}
          </div></div>
      </Card>

      <Card className="space-y-3">
        <div><h2 className="font-bold">Engagement funnel</h2><p className="text-xs text-muted">Anonymous event counts across all days. Not unique couples.</p></div>
        <ul className="space-y-2">{funnel.map(([label, n]) => (
          <li key={label}><div className="flex justify-between text-sm"><span>{label}</span><span className="font-mono">{n}</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-terracotta" style={{ width: `${(n / top) * 100}%` }} /></div></li>))}</ul>
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">Storage health</h2>
        <p className="font-mono text-sm">≈ {mb.toFixed(1)} MB of {QUOTA_MB.toLocaleString()} MB · {summary.totalPhotosStored} photos</p>
        <div className="h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Firestore storage used"><div className={`h-full rounded-full ${pct > 80 ? 'bg-terracotta' : 'bg-sage'}`} style={{ width: `${pct}%` }} /></div>
        <p className="text-xs text-muted">Estimate from the photo counter only (about {0.16} MB each). Text answers are tiny and not counted. Counters are approximate; check the Firebase console for the exact figure.</p>
      </Card>
    </>
  );
}
