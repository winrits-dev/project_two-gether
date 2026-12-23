import type { Timestamp } from 'firebase/firestore';

export type AgeGroup = '18-24' | '25-29' | '30-35' | '36+';
export type Who = 'me' | 'partner' | 'both';
export type ReviewStatus = 'in-progress' | 'ready-to-reveal' | 'revealed';

export interface UserDoc {
  displayName: string; email: string; photoURL: string;
  role: 'user' | 'developer'; // never client-writable; set in Firebase Console
  ageGroup: AgeGroup | null; coupleId: string | null;
}
export interface CoupleDoc {
  inviteCode: string; partnerIds: string[]; partnerNames: Record<string, string>;
  lifeStage: 'dating' | 'living-in' | 'engaged' | 'married'; createdAt: Timestamp;
}
export interface InviteCodeDoc { coupleId: string }
export interface YearReviewDoc {
  year: number; status: ReviewStatus;
  theme: 'cream-sage' | 'espresso-gold' | 'lavender-cloud';
  visionBoardLayout: 'paper-cut' | 'bento-grid' | 'corkboard' | 'film-strip' | 'editorial-poster';
  reportLayout: 'paper-cut-zine' | 'editorial-spread' | 'bento-summary' | 'story-deck';
  wordOfTheYear: string; coupleMantra: string;
  photoCount?: number; // kept in step with the photos subcollection so screens can count photos without downloading them
  revealCountdownAt: Timestamp | null; revealedAt: Timestamp | null; coupleArchetype: string | null;
}
/** Always readable by both partners. Online = lastActiveAt < 60s old (30s heartbeat). */
export interface PartnerDoc {
  currentCardIndex: number; totalCards: number; lastActiveAt: Timestamp;
  submitted: boolean; lockedRevealReady: boolean;
}
export type RealizationTag = 'win' | 'lesson' | 'surprise' | 'hard-truth' | 'thanks';
export interface Realization { id: string; text: string; tag: RealizationTag }
export type VibeKey = 'romance' | 'comms' | 'fun' | 'health' | 'money';
/** Blind: owner-only while review is in-progress. */
export interface AnswersDoc {
  deck: string[]; // this partner's card ids, in order (shuffles persist here)
  realizations?: Realization[]; // up to 10, blind like the rest of this doc until the reveal
  icebreakers: Record<string, Who>;
  vibeRatings: Partial<Record<VibeKey, number>>;
  reflections: Record<string, { chips: string[]; note: string }>;
  financials: { savedAmount: number | null; debtStatus: string; guiltFreeBudget: number | null };
}
/** Shared tag-team doc; A = partnerIds[0], B = partnerIds[1]. */
export interface HalfAndHalfDoc { aStart: string; bFinish: string; bStart: string; aFinish: string }
export type NudgeEmoji = '👀' | '😂' | '☕' | '❤️' | '⏰';
export interface NudgeDoc { fromUid: string; emoji: NudgeEmoji; label: string; createdAt: Timestamp }
/** Doc id must be slot-01 .. slot-20 (enforces the 20-photo cap). */
export interface PhotoDoc {
  dataUrl: string; caption: string; month: string;
  tag: 'travel' | 'food' | 'milestone' | 'random'; uploadedBy: string;
  frameStyle: 'polaroid' | 'washi-tape' | 'film-strip' | 'torn-paper';
  rotation: number; createdAt: Timestamp;
}
export type BudgetBucket = 'travel' | 'dates' | 'hobbies' | 'staycations' | 'gifts';
export interface GoalsDoc {
  funBudgetSplit: Record<BudgetBucket, number>; // sums to 100
  checkIns: { q1?: string; q2?: string; q3?: string };
}
export interface GoalItem {
  category: 'savings' | 'fitness' | 'travel' | 'us' | 'career';
  title: string; owner: string; // 'both' | uid
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  priority: 'p1-immediate' | 'p2-consistency' | 'p3-big-dream';
  firstTinyStep: string; supportChip: string;
  currentValue?: number; targetValue?: number; unit?: string;
  status: 'planned' | 'in-progress' | 'done'; completedAt?: Timestamp;
}
export interface TipDoc {
  category: 'money' | 'travel' | 'fitness' | 'relationship' | 'planning';
  ageGroups: AgeGroup[]; title: string; body: string; actionLabel: string; source: string; active: boolean;
}
export interface AnalyticsSummary {
  totalUsers: number; totalCouples: number; soloWaitingCount: number; totalSignIns: number;
  totalPhotosStored: number; pwaInstalls: number; updatedAt: Timestamp;
}
export interface AnalyticsDaily {
  visits: number; signIns: number; newCouples: number; icebreakersStarted: number;
  reflectionsReached: number; photosUploaded: number; wrapsUnlocked: number; visionBoardsExported: number;
}
export interface FeedbackDoc {
  uid: string | null; category: 'bug' | 'feature' | 'ux' | 'other'; message: string;
  rating: number | null; status: 'new' | 'in-review' | 'planned' | 'fixed';
  meta: { route: string; device: string; appVersion: string }; createdAt: Timestamp;
}
export interface AppConfig { maintenanceMode: boolean; bannerMessage: string | null; bannerActive: boolean }
export interface ErrorLog { message: string; route: string; device: string; appVersion: string; createdAt: Timestamp }
