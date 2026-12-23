import { useState } from 'react';
import { signInWithGoogle } from '../../hooks/useAuth';
import { Button, Card, Washi, Wordmark } from '../../components/ui';
import { PLAN_YEAR } from '../../lib/year';

export function SignIn() {
  const [err, setErr] = useState('');
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-4 py-10">
      <Card tilt={-1} className="relative w-full space-y-6 text-center">
        <Washi className="-top-2 left-8" />
        <Wordmark className="text-4xl" />
        <p className="font-hand text-2xl text-muted">Co-op life review, scrapbook &amp; {PLAN_YEAR} plan for two.</p>
        <ul className="mx-auto w-fit space-y-1 text-left text-sm text-muted">
          <li>🎞️ A Wrapped of your year</li><li>✂️ A paper-cut vision board</li>
          <li>📋 A couple blueprint</li><li>✅ A {PLAN_YEAR} living tracker</li>
        </ul>
        <Button className="w-full" onClick={() => signInWithGoogle().catch((e) => setErr(e.message))}>
          Continue with Google
        </Button>
        {err && <p role="alert" className="text-sm text-terracotta">{err}</p>}
        <p className="text-xs text-muted">Your answers stay between the two of you. Nobody else in the app can read them.</p>
      </Card>
    </main>
  );
}
