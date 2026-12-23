import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BookOpen, Check, CircleHelp, ChevronsUpDown, Compass, Heart, Home, Image, Lightbulb, Layers, ListChecks, Lock, LogOut, MessageSquarePlus, PanelLeftClose, PanelLeftOpen, Scissors, Settings as Cog, WifiOff, ScrollText, Sparkles, Terminal, type LucideIcon } from 'lucide-react';
import { logOut } from '../hooks/useAuth';
import type { Couple } from '../hooks/useCouple';
import { useYearReview } from '../hooks/useYearReview';
import { useReadiness } from '../features/journey/ReadinessProvider';
import { JourneyBar } from '../features/journey/JourneyBar';
import type { OutputId } from '../features/journey/readiness';
import { FeedbackSheet } from '../features/feedback/FeedbackSheet';
import { GuideProvider, useGuide } from '../features/guide/GuideModal';
import { useOnline } from '../hooks/usePwaInstall';
import { PLAN_YEAR, REVIEW_YEAR } from '../lib/year';
import { Popover } from './Popover';
import { LogoMark, Wordmark } from './ui';

interface Item { to: string; label: string; Icon: LucideIcon; phone?: boolean; output?: OutputId }
// phone = shown in the bottom bar; the sidebar (iPad / laptop) shows everything, grouped.
const GROUPS: { title: string; items: Item[] }[] = [
  { title: 'Play', items: [
    { to: '/', label: 'Home', Icon: Home, phone: true },
    { to: '/cards', label: 'Cards', Icon: Layers, phone: true },
    { to: '/realizations', label: 'Realizations', Icon: Lightbulb },
    { to: '/scrapbook', label: 'Scrapbook', Icon: Image, phone: true },
  ] },
  { title: 'Plan', items: [
    { to: '/plan', label: `Plan ${PLAN_YEAR}`, Icon: Compass },
    { to: '/tracker', label: 'Tracker', Icon: ListChecks, phone: true },
    { to: '/learn', label: 'Learn', Icon: BookOpen, phone: true },
  ] },
  { title: 'Our outputs', items: [
    { to: '/together', label: 'Our answers', Icon: Heart, output: 'answers' },
    { to: '/wrapped', label: `${REVIEW_YEAR} Wrapped`, Icon: Sparkles, output: 'wrapped' },
    { to: '/report', label: 'Blueprint Report', Icon: ScrollText, output: 'report' },
    { to: '/vision-board', label: 'Vision Board', Icon: Scissors, output: 'vision' },
  ] },
];

// Short rows so the whole sidebar fits a 720px-high window without scrolling.
const SOFT_FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink/50'; // sidebar controls: a soft inset ring instead of the page-wide dark outline
const linkCls = (active: boolean, rail: boolean) => `${SOFT_FOCUS} group relative flex min-h-11 items-center gap-3 rounded-2xl text-sm font-bold transition [@media(max-height:800px)]:min-h-9 ${rail ? 'justify-center px-0' : 'px-3'} ${active ? 'bg-terracotta text-on-accent' : 'text-ink hover:bg-tray'}`;
const menuItem = `${'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink/50'} flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-bold hover:bg-tray`;
const dangerItem = 'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-bold text-danger hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-danger/50';
const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
const RAIL_KEY = 'tg-sidebar';

function Shell({ couple, uid, name, isDev, children }: { couple: Couple; uid: string; name: string; isDev: boolean; children: ReactNode }) {
  const review = useYearReview(couple.id);
  const { outputs, phases, facts, personal } = useReadiness();
  const online = useOnline();
  const guide = useGuide();
  const { pathname } = useLocation();
  const scroller = useRef<HTMLDivElement>(null);
  const [feedback, setFeedback] = useState(false);
  const [rail, setRail] = useState(() => { try { return localStorage.getItem(RAIL_KEY) === 'rail'; } catch { return false; } });
  const phoneItems = GROUPS.flatMap((g) => g.items).filter((i) => i.phone);
  const partnerId = couple.partnerIds.find((p) => p !== uid);
  const subtitle = isDev ? 'Developer' : partnerId ? `Paired with ${couple.partnerNames[partnerId] ?? 'your partner'}` : 'Waiting for partner';

  // the couple's theme (shared on the review) is applied to the whole document
  useEffect(() => { document.documentElement.dataset.theme = review?.theme ?? 'cream-sage'; }, [review?.theme]);
  useEffect(() => { document.documentElement.dataset.sidebar = rail ? 'rail' : 'full'; try { localStorage.setItem(RAIL_KEY, rail ? 'rail' : 'full'); } catch { /* storage blocked */ } }, [rail]);
  // the page scrolls inside the content column on iPad / laptop, so a new page starts at the top
  useEffect(() => { scroller.current?.scrollTo(0, 0); }, [pathname]);

  const stepDone = (id: string) => phases.flatMap((p) => p.steps).find((s) => s.id === id)?.state === 'done';
  /** Small progress hint next to a nav link: a ✓, a count, or nothing. */
  const hint = (to: string): string | true | undefined => {
    switch (to) {
      case '/cards': return stepDone('cards') ? true : `${personal.done}/${personal.total || 12}`;
      case '/realizations': return stepDone('realizations') ? true : undefined;
      case '/scrapbook': return facts.photos >= 3 ? true : `${facts.photos}/3+`;
      case '/plan': return stepDone('plan') ? true : undefined;
      case '/tracker': return facts.goals ? String(facts.goals) : undefined;
    }
  };

  const link = ({ to, label, Icon, output }: Item) => {
    const missing = output ? outputs[output].needs.find((n) => !n.done) : undefined;
    const h = hint(to);
    const tip = [label, h === true ? 'done' : h, missing && `needs: ${missing.label}`].filter(Boolean).join(' · ');
    return (
      <li key={to}>
        <NavLink to={to} end={to === '/'} className={({ isActive }) => linkCls(isActive, rail)}>
          <Icon size={20} aria-hidden className="shrink-0" />
          <span className={rail ? 'sr-only' : ''}>{label}</span>
          {!rail && h === true && <Check size={16} strokeWidth={3} className="ml-auto opacity-70" aria-label="Done" />}
          {!rail && typeof h === 'string' && <span className="ml-auto font-mono text-xs opacity-70">{h}</span>}
          {!rail && missing && <Lock size={14} className="ml-auto opacity-60" aria-label={`Locked. Needs: ${missing.label}`} />}
          {rail && <span role="tooltip" className="pointer-events-none absolute left-full z-40 ml-3 hidden whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-xs font-bold text-canvas group-hover:block group-focus-visible:block">{tip}</span>}
        </NavLink>
      </li>
    );
  };

  return (
    <>
      <a href="#main-content" className="sr-only z-50 rounded-xl bg-ink px-4 py-3 font-bold text-canvas focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to main content</a>
      {/* iPad / laptop: fixed sidebar (collapsible to an icon rail) */}
      <aside aria-label="Main" className={`fixed inset-y-0 left-0 z-20 hidden w-[var(--sidebar)] flex-col gap-3 border-r border-line bg-card py-4 md:flex ${rail ? 'items-stretch overflow-visible px-2' : 'scroll-quiet overflow-y-auto px-3'}`}>
        <div className={`flex items-center ${rail ? 'justify-center' : 'justify-between px-1'}`}>
          {!rail && <Wordmark className="text-2xl" />}
          {/* collapsed: the logo mark is the expand button (it swaps to the expand icon on hover or focus) */}
          <button onClick={() => setRail(!rail)} aria-label={rail ? 'Expand sidebar' : 'Collapse sidebar'} title={rail ? 'Expand sidebar' : 'Collapse sidebar'} className={`${SOFT_FOCUS} group grid size-11 shrink-0 place-items-center rounded-2xl ${rail ? 'hover:bg-tray' : 'text-muted hover:bg-tray hover:text-ink'}`}>
            {rail ? <><LogoMark className="group-hover:hidden group-focus-visible:hidden" /><PanelLeftOpen size={20} aria-hidden className="hidden group-hover:block group-focus-visible:block" /></> : <PanelLeftClose size={20} aria-hidden />}</button>
        </div>
        <nav className="flex min-h-0 flex-1 flex-col">
          {GROUPS.map((g, gi) => (
            <div key={g.title}>
              {rail ? <hr className={`mx-2 mb-1 border-line ${gi ? 'mt-3' : ''}`} /> : <p className={`mb-1.5 px-3 font-mono text-xs uppercase tracking-widest text-muted ${gi ? 'mt-3 [@media(max-height:800px)]:mt-2' : ''}`}>{g.title}</p>}
              <ul className="space-y-1">{g.items.map(link)}</ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-line pt-2">
          <Popover label="Account menu" placement={rail ? 'right-up' : 'up'} buttonClassName={`${SOFT_FOCUS} flex min-h-12 w-full items-center gap-3 rounded-2xl text-left hover:bg-tray aria-expanded:bg-tray ${rail ? 'justify-center px-0' : 'px-2'}`} panelClassName="!rounded-2xl !border-edge/50 !bg-canvas !shadow-[var(--shadow-pop)]"
            button={() => <>
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border border-ink/40 bg-lavender text-sm font-bold text-on-accent">{initials(name)}</span>
              {!rail && <><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{name}</span><span className="block truncate text-xs text-muted">{subtitle}</span></span><ChevronsUpDown size={16} className="shrink-0 text-muted" aria-hidden /></>}
            </>}>
            {(close) => (
              <>
              {rail && ( // expanded: the trigger button already shows who you are; collapsed: it is only an avatar, so the menu says it
                <div className="mb-1 flex items-center gap-2.5 border-b border-line px-2 pb-2 pt-1">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border border-ink/40 bg-lavender text-sm font-bold text-on-accent">{initials(name)}</span>
                  <span className="min-w-0"><span className="block truncate text-sm font-extrabold">{name}</span><span className="block truncate text-xs text-muted">{subtitle}</span></span>
                </div>)}
              <div role="menu" aria-label="Account" className="space-y-0.5">
                <button role="menuitem" className={menuItem} onClick={() => { close(); guide.open(); }}><CircleHelp size={18} aria-hidden />How it works</button>
                <NavLink role="menuitem" to="/settings" className={menuItem} onClick={close}><Cog size={18} aria-hidden />Settings</NavLink>
                {isDev && <NavLink role="menuitem" to="/dev" className={menuItem} onClick={close}><Terminal size={18} aria-hidden />Developer</NavLink>}
                <button role="menuitem" className={menuItem} onClick={() => { close(); setFeedback(true); }}><MessageSquarePlus size={18} aria-hidden />Send feedback</button>
                <hr className="my-1 border-line" />
                <button role="menuitem" className={dangerItem} onClick={logOut}><LogOut size={18} aria-hidden />Sign out</button>
              </div>
              </>
            )}
          </Popover>
        </div>
      </aside>

      {/* iPad / laptop: a fixed-height column (banner, journey bar, then the page that scrolls); phones scroll normally */}
      <div className="md:flex md:h-dvh md:flex-col md:pl-[var(--sidebar)]">
        {!online && <div role="status" className="flex shrink-0 items-center gap-2 bg-butter px-4 py-2 text-sm font-semibold text-on-accent"><WifiOff size={16} aria-hidden /> You&apos;re offline. Your answers are saved on this device and will sync when you&apos;re back.</div>}
        <JourneyBar />
        <div id="main-content" ref={scroller} tabIndex={-1} className="outline-none md:min-h-0 md:flex-1 md:overflow-y-auto">{children}</div>
      </div>

      {/* phones: bottom bar */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="flex justify-around">
          {phoneItems.map(({ to, label, Icon }) => (
            <li key={to}>
              <NavLink to={to} end={to === '/'} className={({ isActive }) =>
                `flex min-h-14 min-w-16 flex-col items-center justify-center gap-0.5 px-2 text-xs font-bold ${isActive ? 'text-terracotta' : 'text-muted'}`}>
                <Icon size={22} aria-hidden />{label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {feedback && <FeedbackSheet uid={uid} onClose={() => setFeedback(false)} />}
    </>
  );
}

export function AppShell(props: { couple: Couple; uid: string; name: string; isDev: boolean; children: ReactNode }) {
  return <GuideProvider><Shell {...props} /></GuideProvider>;
}
