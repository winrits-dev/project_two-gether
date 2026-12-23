import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { useCouple } from './hooks/useCouple';
import { useAppConfig } from './hooks/useAppConfig';
import { Banner } from './components/Banner';
import { Dev } from './features/dev/Dev';
import { SignIn } from './features/auth/SignIn';
import { ProfileSetup } from './features/auth/ProfileSetup';
import { Pairing } from './features/pairing/Pairing';
import { TeaserScreen } from './features/teaser/Teaser';
import { Home } from './features/home/Home';
import { Welcome } from './features/guide/Welcome';
import { WELCOME_KEY } from './features/guide/guideContent';
import { Cards } from './features/cards/Cards';
import { Scrapbook } from './features/scrapbook/Scrapbook';
import { Reveal } from './features/reveal/Reveal';
import { Wrapped } from './features/wrapped/Wrapped';
import { VisionBoard } from './features/visionBoard/VisionBoard';
import { Report } from './features/report/Report';
import { Tracker } from './features/tracker/Tracker';
import { Learn } from './features/learn/Learn';
import { AppShell } from './components/AppShell';
import { ReadinessProvider } from './features/journey/ReadinessProvider';
import { OutputGate } from './features/journey/OutputGate';
import { Realizations } from './features/realizations/Realizations';
import { Together } from './features/together/Together';
import { PlanWizard } from './features/plan/PlanWizard';
import { Settings } from './features/settings/Settings';
import { PresentRoute } from './features/present/Presentation';

const seenKey = (cid: string) => `tg-teaser-${cid}`;
const hasSeen = (key: string) => { try { return !!localStorage.getItem(key); } catch { return true; } };

function Gate() {
  const { user, profile, loading } = useAuth();
  const couple = useCouple(profile?.coupleId);
  const [, bump] = useState(0);
  const cfg = useAppConfig(!!user);
  const { pathname } = useLocation();

  if (loading) return <div className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">Cutting paper…</div>;
  if (!user || !profile) return <SignIn />;
  const isDev = profile.role === 'developer';
  if (cfg.maintenanceMode && !isDev) return <main className="grid min-h-dvh place-items-center px-6 text-center"><div><p className="text-5xl">🛠️</p><h1 className="font-serif text-3xl font-extrabold">Back soon</h1><p className="font-hand text-2xl text-muted">We're tidying up the scrapbook. Your answers are safe.</p></div></main>;
  if (isDev && pathname.startsWith('/dev')) return <Dev />;
  if (!profile.ageGroup) return <ProfileSetup uid={user.uid} initialName={profile.displayName} />;
  if (!profile.coupleId) return <Pairing uid={user.uid} name={profile.displayName} />;
  if (!couple) return <div className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">Cutting paper…</div>;
  if (couple.partnerIds.length === 2 && !hasSeen(seenKey(couple.id)))
    return <TeaserScreen onDone={() => { try { localStorage.setItem(seenKey(couple.id), '1'); } catch { /* private mode */ } bump((n) => n + 1); }} />;
  if (couple.partnerIds.length === 2 && !hasSeen(WELCOME_KEY(user.uid))) // only once you're paired, like the teaser; before that the invite code must be the first thing you see
    return <Welcome onDone={() => { try { localStorage.setItem(WELCOME_KEY(user.uid), '1'); } catch { /* private mode */ } bump((n) => n + 1); }} />;
  return (
    <ReadinessProvider couple={couple} uid={user.uid}>
    <AppShell couple={couple} uid={user.uid} name={profile.displayName} isDev={isDev}>
      {cfg.bannerActive && cfg.bannerMessage && <Banner message={cfg.bannerMessage} />}
      <Routes>
        <Route path="/" element={<Home couple={couple} uid={user.uid} isDev={isDev} />} />
        <Route path="/cards" element={<Cards couple={couple} uid={user.uid} name={profile.displayName} age={profile.ageGroup} />} />
        <Route path="/realizations" element={<Realizations couple={couple} uid={user.uid} age={profile.ageGroup} />} />
        <Route path="/together" element={<OutputGate id="answers"><Together couple={couple} /></OutputGate>} />
        <Route path="/reveal" element={<Reveal couple={couple} uid={user.uid} />} />
        <Route path="/wrapped" element={<OutputGate id="wrapped"><Wrapped couple={couple} /></OutputGate>} />
        <Route path="/vision-board" element={<OutputGate id="vision"><VisionBoard couple={couple} /></OutputGate>} />
        <Route path="/report" element={<OutputGate id="report"><Report couple={couple} /></OutputGate>} />
        <Route path="/present" element={<PresentRoute couple={couple} full />} />
        <Route path="/present/:output" element={<PresentRoute couple={couple} />} />
        <Route path="/guide" element={<Navigate to="/" replace />} />
        <Route path="/settings" element={<Settings couple={couple} uid={user.uid} profile={profile} isDev={isDev} />} />
        <Route path="/plan" element={<PlanWizard couple={couple} uid={user.uid} age={profile.ageGroup} />} />
        <Route path="/tracker" element={<Tracker couple={couple} uid={user.uid} />} />
        <Route path="/learn" element={<Learn age={profile.ageGroup} />} />
        <Route path="/scrapbook" element={<Scrapbook couple={couple} uid={user.uid} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
    </ReadinessProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </BrowserRouter>
  );
}
