import { Link } from 'react-router-dom';
import { Wordmark } from '../../components/ui';
import { Controls } from './Controls';
import { FeedbackInbox } from './FeedbackInbox';
import { Metrics } from './Metrics';
import { TipsCms } from './TipsCms';

/** Route guard lives in App (role === 'developer'); the real enforcement is firestore.rules. */
export function Dev() {
  return (
    <main className="w-full space-y-5 px-4 pb-6 pt-0 md:px-8 lg:px-10">
      <header className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/95 px-4 py-2 backdrop-blur md:-mx-8 md:px-8 lg:-mx-10 lg:px-10"><div><Wordmark className="text-2xl" /><h1 className="mt-1 text-2xl font-extrabold">Developer dashboard</h1></div>
        <Link to="/" className="font-bold text-terracotta">← Back to the app</Link></header>
      <p className="rounded-2xl bg-sage/25 p-3 text-sm">🔒 Anonymous data only. Couple answers, photos, goals and user profiles are blocked from this role by the database security rules, not just hidden here.</p>
      <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3"><Metrics /><Controls /><FeedbackInbox /><TipsCms /></div>
    </main>
  );
}
