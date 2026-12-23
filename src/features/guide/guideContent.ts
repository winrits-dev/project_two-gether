import { PLAN_YEAR } from '../../lib/year';
// The five phases, in plain words. Used by the welcome, the "How it works" page, and kept in step with features/journey/readiness.ts.
export const GUIDE = [
  { emoji: '💞', title: 'Pair up', body: "You each have your own account but share one space. You're paired once you've both joined with the invite code.", to: '/', cta: 'Home' },
  { emoji: '✍️', title: 'Fill in, privately', body: 'Answer the swipe cards (tap to choose), list what you realized this year, and pin your favorite photos. Nothing you write is visible to your partner until the reveal.', to: '/cards', cta: 'Open the cards' },
  { emoji: '🔒', title: 'Lock and reveal together', body: "When you're both done, lock your answers (you need the Vibe Check and half the cards), then tap Ready to Reveal at the same time. You'll see each other's answers side by side.", to: '/reveal', cta: 'The reveal' },
  { emoji: '🧭', title: `Plan ${PLAN_YEAR} together`, body: "Choose your Word of the Year and your goals as a couple, then give each goal a quarter. Your Vision Board is built from this plan, so do it before you make your outputs.", to: '/plan', cta: `Plan ${PLAN_YEAR}` },
  { emoji: '✨', title: 'Make your outputs', body: "Wrapped, the Vision Board and the Blueprint Report open when they have what they need: photos, your Word of the Year, a goal. Each page shows you exactly what's missing.", to: '/', cta: 'See your journey' },
] as const;

export const WELCOME_KEY = (uid: string) => `tg-welcome-${uid}`;
