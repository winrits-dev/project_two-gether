import type { AgeGroup, BudgetBucket, VibeKey } from '../types';
import { PLAN_YEAR, REVIEW_YEAR } from '../lib/year';
import { rng, shuffled } from '../lib/rng';

export const ICEBREAKERS = [
  { id: 'ib1', emoji: '☕', text: 'Who spent more on iced coffee / milk tea this year?' },
  { id: 'ib2', emoji: '🛋️', text: 'Who said "let\'s just stay home tonight" more often?' },
  { id: 'ib3', emoji: '🍜', text: 'Who got hungry first on trips or errands?' },
  { id: 'ib4', emoji: '📸', text: 'Who took the better photos of the other person?' },
  { id: 'ib5', emoji: '🧘', text: 'Who was the bigger overthinker, and who was the calmer one?' },
  { id: 'ib6', emoji: '🎬', text: 'Who fell asleep first during movie nights?' }, // shuffle pool
  { id: 'ib7', emoji: '✈️', text: 'Who suggested more spontaneous dates or trips?' },
  // The bank: each couple gets 5 per year from here, in their own order, and a different 5 next year.
  { id: 'ib8', emoji: '🛒', text: 'Who bought something "just because it was on sale"?' },
  { id: 'ib9', emoji: '⏰', text: 'Who was late more often?' },
  { id: 'ib10', emoji: '🍳', text: 'Who cooked more meals at home?' },
  { id: 'ib11', emoji: '📱', text: 'Who spent more time on their phone during dinner?' },
  { id: 'ib12', emoji: '🎁', text: 'Who planned the better surprise?' },
  { id: 'ib13', emoji: '🧹', text: 'Who noticed the mess first (and actually did something)?' },
  { id: 'ib14', emoji: '🌅', text: 'Who woke up earlier on weekends?' },
  { id: 'ib15', emoji: '🎶', text: 'Who picked the music on every drive?' },
  { id: 'ib16', emoji: '💌', text: 'Who said "I love you" first, most days?' },
  { id: 'ib17', emoji: '🗺️', text: 'Who was the better navigator on trips?' },
  { id: 'ib18', emoji: '😂', text: 'Who laughed at their own jokes the most?' },
  { id: 'ib19', emoji: '🛍️', text: 'Who said "ang mahal naman!" the most?' },
  { id: 'ib20', emoji: '🌧️', text: 'Who handled the stressful days better?' },
];

export interface Reflection { id: string; prompt: string; chips: string[] }
const r = (age: string, n: number, prompt: string, chips: string[]): Reflection => ({ id: `${age}-${n}`, prompt, chips });

export const REFLECTIONS: Record<AgeGroup, Reflection[]> = {
  '18-24': [
    r('18-24', 1, `Our best "first" of ${REVIEW_YEAR} was…`, ['First trip together', 'First "I love you"', 'First fight survived', 'Meeting the family', 'Shared playlist', 'First place together']),
    r('18-24', 2, 'Our best broke-but-happy date was…', ['Street food crawl', 'Picnic in the park', 'Movie marathon at home', 'Free museum day', 'Sunset walk', 'Cooking together']),
    r('18-24', 3, 'We talk best when…', ['Late-night chats', 'Over food', 'On a walk', 'Through memes', 'Face to face', 'After a cooldown']),
    r('18-24', 4, 'Our first ipon (savings) mood this year was…', ['Proud', 'Stressed', 'Excited', '"What ipon?"', 'Learning', 'Motivated']),
    r('18-24', 5, 'Small things that make me feel safe with you…', ['You text back', 'You hold my hand', 'You remember details', 'You say sorry', 'You show up', 'You laugh at my jokes']),
    r('18-24', 6, 'Something I learned about myself with you…', ['I can be patient', 'I need space sometimes', 'I\'m braver', 'I love deeply', 'I overthink', 'I listen better']),
    r('18-24', 7, 'Our inside-joke energy this year was…', ['Chaotic', 'Sweet', 'Sarcastic', 'Wholesome', 'Unhinged', 'Quiet']),
    r('18-24', 8, 'What I\'m most excited to try together next…', ['Road trip', 'Concert', 'Living together', 'Getting a pet', 'Side hustle', 'Learning a skill']),
    r('18-24', 9, 'Our favorite kilig moment was…', ['A surprise text', 'Holding hands in public', 'A song dedicated to me', 'A random "I miss you"', 'Sharing earphones', 'A sweet voice note']),
    r('18-24', 10, 'What we binged or played together…', ['A K-drama', 'A series marathon', 'Mobile games', 'Anime', 'Cooking shows', 'Movie nights']),
    r('18-24', 11, 'A habit of mine you helped me change…', ['Sleeping earlier', 'Spending less', 'Texting back', 'Eating better', 'Worrying less', 'Getting out more']),
    r('18-24', 12, 'Our best "pa-sweet" gesture was…', ['Surprise food delivery', 'A handwritten note', 'Fixing something for me', 'Picking me up late at night', 'Remembering a small detail', 'Saving my favorite seat']),
    r('18-24', 13, 'When we disagreed, we usually…', ['Took a break', 'Talked it out', 'Slept on it', 'Joked it off', 'Wrote it down', 'Asked for a hug']),
    r('18-24', 14, 'A dream I told you about this year…', ['A trip abroad', 'A dream job', 'Our own place', 'A business', 'Learning something new', 'Getting fit']),
    r('18-24', 15, 'Our go-to hangout spot became…', ['A milk tea shop', 'Home', 'The park', 'A cafe', 'The mall', 'A friend\'s place']),
    r('18-24', 16, 'What made me proud of us…', ['Finishing a hard semester', 'Staying close from afar', 'Meeting each other\'s friends', 'Saving for something', 'Being honest', 'Growing up a bit']),
    r('18-24', 17, 'The sweetest thing about our routine…', ['Good morning texts', 'Goodnight calls', 'Sharing meals', 'Weekend dates', 'Study or work sessions together', 'Silly voice notes']),
    r('18-24', 18, 'What I want to be better at as a partner…', ['Listening', 'Planning ahead', 'Saying how I feel', 'Being on time', 'Being patient', 'Showing thanks']),
    r('18-24', 19, `Our ${REVIEW_YEAR} soundtrack felt…`, ['Chill', 'Dramatic', 'Upbeat', 'Nostalgic', 'Romantic', 'All over the place']),
    r('18-24', 20, 'A tiny risk we took together…', ['Trying a new place', 'Saying hard things', 'Spending on an experience', 'Meeting the parents', 'A trip apart', 'Starting a project']),
  ],
  '25-29': [
    r('25-29', 1, `Our biggest adulting win of ${REVIEW_YEAR} was…`, ['Career move', 'Emergency fund', 'Big trip', 'Paid off a bill', 'Our own place', 'Healthier routine']),
    r('25-29', 2, 'A moment that felt totally stress-free…', ['Lazy Sunday', 'Beach day', 'Staycation', 'Cooking at home', 'Late-night drive', 'Cuddles + series']),
    r('25-29', 3, 'What drained our energy most…', ['Work burnout', 'Doomscrolling', 'Commutes', 'Family drama', 'Money worries', 'Too many plans']),
    r('25-29', 4, 'On money, we mostly felt…', ['Disciplined', 'Guilty about spending', 'Balanced', 'Behind', 'Proud', 'Carefree']),
    r('25-29', 5, 'What I admire most about you right now…', ['Your work ethic', 'Your kindness', 'Your humor', 'Your calm', 'Your ambition', 'How you show up']),
    r('25-29', 6, 'A habit we built that I love…', ['Sunday reset', 'Weekly date', 'Cooking together', 'Morning walks', 'Phone-free dinners', 'Budget check-ins']),
    r('25-29', 7, 'A conversation we kept avoiding…', ['Money', 'Future plans', 'Family', 'Moving', 'Marriage', 'Career change']),
    r('25-29', 8, `What I need more of in ${PLAN_YEAR}…`, ['Rest', 'Quality time', 'Adventure', 'Savings', 'Support', 'Fun']),
    r('25-29', 9, 'Where we grew most as a team…', ['Money talks', 'Handling stress', 'Splitting chores', 'Planning ahead', 'Supporting each other\'s careers', 'Saying sorry']),
    r('25-29', 10, 'The best way we recharged together…', ['Slow weekends', 'Short trips', 'Gym or runs', 'Date nights', 'Time with friends', 'Doing nothing']),
    r('25-29', 11, 'A small win I want you to know about…', ['A promotion talk', 'A new skill', 'Finishing a project', 'A tidy home', 'A healthier routine', 'A calmer mind']),
    r('25-29', 12, 'What I needed but didn\'t always ask for…', ['A hug', 'Space', 'Help with chores', 'A listening ear', 'A plan', 'A compliment']),
    r('25-29', 13, 'How we handled money surprises…', ['Calmly', 'With a plan', 'With some panic', 'We dipped into savings', 'We talked it through', 'We\'re still learning']),
    r('25-29', 14, 'Something that made home feel like home…', ['A shared routine', 'Our favorite corner', 'Cooking smells', 'A plant or pet', 'Soft lighting', 'Your presence']),
    r('25-29', 15, 'A time you showed up for me…', ['A bad day', 'A deadline week', 'A family thing', 'A sick day', 'A big decision', 'A quiet moment']),
    r('25-29', 16, 'The date that reminded me why I chose you…', ['A simple dinner', 'A surprise trip', 'A long walk', 'A home-cooked meal', 'A concert', 'A quiet night in']),
    r('25-29', 17, 'What we want to stop doing…', ['Overspending on food', 'Doomscrolling together', 'Saying yes to everything', 'Putting things off', 'Skipping rest', 'Avoiding hard talks']),
    r('25-29', 18, 'How we showed love when we were tired…', ['Small chores', 'A warm drink', 'A quiet cuddle', 'A short text', 'Taking over a task', 'Just being there']),
    r('25-29', 19, 'A future conversation we finally had…', ['Where to live', 'Marriage', 'Kids or pets', 'Career moves', 'Money goals', 'Family plans']),
    r('25-29', 20, `What would make ${PLAN_YEAR} feel like a win…`, ['Savings goal hit', 'More travel', 'Better health', 'A calmer home', 'A career step', 'More joy']),
  ],
  '30-35': [
    r('30-35', 1, 'The biggest milestone we handled was…', ['Home hunting', 'Wedding planning', 'Paying down debt', 'Starting a family', 'Career shift', 'Caring for family']),
    r('30-35', 2, 'We protected our time together by…', ['Date nights', 'Phone-free evenings', 'Weekend trips', 'Early bedtimes', 'Saying no', 'Shared hobbies']),
    r('30-35', 3, `A boundary we want for ${PLAN_YEAR}…`, ['Work hours', 'Family visits', 'Screen time', 'Spending limit', 'Social calendar', 'Personal time']),
    r('30-35', 4, 'A money realization that hit us…', ['We need a bigger EF', 'Debt is heavy', 'Insurance matters', 'Invest earlier', 'We spend on food', 'We\'re doing okay']),
    r('30-35', 5, 'I\'m grateful you handled…', ['The bills', 'The hard talks', 'The household', 'The family stuff', 'The planning', 'My bad days']),
    r('30-35', 6, 'Something that surprised me about us…', ['We\'re resilient', 'We\'re funnier', 'We drifted a bit', 'We got closer', 'We\'re good in a crisis', 'We need more fun']),
    r('30-35', 7, 'Where we felt like true partners…', ['Big decisions', 'Chores', 'Money', 'Pets or kids', 'Health scares', 'Celebrations']),
    r('30-35', 8, 'What we want to simplify…', ['Schedules', 'Spending', 'Commitments', 'Home', 'Social obligations', 'Decisions']),
    r('30-35', 9, 'Something we taught each other…', ['How to budget', 'How to rest', 'How to cook', 'How to say no', 'How to ask for help', 'How to play']),
    r('30-35', 10, 'A family moment we handled well…', ['A holiday', 'A hard conversation', 'A celebration', 'A health scare', 'A visit', 'Setting boundaries']),
    r('30-35', 11, 'The routine that kept us steady…', ['Sunday planning', 'Morning coffee', 'Weekly budget check', 'Evening walks', 'A shared calendar', 'Bedtime talks']),
    r('30-35', 12, 'A hard season we got through…', ['Work stress', 'Money pressure', 'Family needs', 'Health worries', 'Busy schedules', 'Too little sleep']),
    r('30-35', 13, 'What I appreciated about how we plan and prepare…', ['Teamwork', 'Patience', 'Shared goals', 'Clear roles', 'Flexibility', 'Humor']),
    r('30-35', 14, 'A way we invested in us…', ['Date nights', 'A short trip', 'Coaching or counseling', 'A class together', 'A shared hobby', 'Time offline']),
    r('30-35', 15, 'Our biggest financial win was…', ['A bigger emergency fund', 'Less debt', 'Insurance in place', 'Investing started', 'A budget that works', 'A big purchase planned']),
    r('30-35', 16, 'The part of our home life I\'m proudest of…', ['Our routines', 'Our space', 'Our traditions', 'Our meals', 'Our calm', 'Our laughter']),
    r('30-35', 17, 'What I\'d like us to protect…', ['Our sleep', 'Our weekends', 'Our savings', 'Our friendships', 'Our health', 'Our privacy']),
    r('30-35', 18, 'A decision we made together that I\'m glad about…', ['A move', 'A purchase', 'A career choice', 'Saying no', 'A health habit', 'A budget rule']),
    r('30-35', 19, `A tradition we want to start in ${PLAN_YEAR}…`, ['A monthly date', 'A yearly trip', 'A family dinner', 'A gratitude jar', 'A tech-free day', 'A money meeting']),
    r('30-35', 20, 'What made us laugh the hardest…', ['A kitchen fail', 'A travel mix-up', 'An inside joke', 'A kid or pet moment', 'A misheard word', 'A silly dance']),
  ],
  '36+': [
    r('36+', 1, 'What gave us peace this year…', ['A stable home', 'Good health', 'Savings', 'Routine', 'Family close by', 'Quiet evenings']),
    r('36+', 2, 'A hobby that made us feel young again…', ['Dancing', 'Hiking', 'Gaming', 'Cooking classes', 'Road trips', 'Concerts']),
    r('36+', 3, 'What we simplified in life…', ['Possessions', 'Schedules', 'Friend circle', 'Finances', 'Meals', 'Expectations']),
    r('36+', 4, 'Our long-term confidence feels…', ['Strong', 'Growing', 'Shaky on money', 'Solid on love', 'Health-focused', 'Unsure']),
    r('36+', 5, 'A quality of ours that aged like fine wine…', ['Patience', 'Humor', 'Loyalty', 'Understanding', 'Gratitude', 'Calm']),
    r('36+', 6, 'A ritual we never want to lose…', ['Morning coffee', 'Sunday meals', 'Evening walk', 'Yearly trip', 'Goodnight talks', 'Kitchen dancing']),
    r('36+', 7, 'Something we\'re proud of building…', ['Our home', 'Our family', 'Our savings', 'Our friendship', 'Our routine', 'Our trust']),
    r('36+', 8, 'What we want more of in the next chapter…', ['Travel', 'Rest', 'Adventure', 'Health', 'Time with family', 'Time just us']),
    r('36+', 9, 'A memory from this year I\'ll keep…', ['A family gathering', 'A quiet morning', 'A trip', 'A celebration', 'A small kindness', 'A long talk']),
    r('36+', 10, 'How we took care of our health…', ['Walks', 'Better meals', 'Check-ups', 'More sleep', 'Less stress', 'Staying active']),
    r('36+', 11, 'A lesson our years together taught us…', ['Listen first', 'Be gentle', 'Stay curious', 'Keep laughing', 'Say thank you', 'Forgive fast']),
    r('36+', 12, 'Something we let go of this year…', ['Old grudges', 'Extra commitments', 'Unused things', 'Worry about money', 'Perfect plans', 'People-pleasing']),
    r('36+', 13, 'A way we stayed connected…', ['Daily check-ins', 'Shared meals', 'Weekend rituals', 'Calls and texts', 'Small surprises', 'Time outdoors']),
    r('36+', 14, 'What I admire about how you handle hard days…', ['Your calm', 'Your humor', 'Your strength', 'Your patience', 'Your honesty', 'Your kindness']),
    r('36+', 15, 'A new thing we tried that surprised us…', ['A class', 'A cuisine', 'A place', 'A hobby', 'An app', 'A routine']),
    r('36+', 16, 'What our home needs more of…', ['Laughter', 'Quiet', 'Guests', 'Music', 'Green things', 'Fresh air']),
    r('36+', 17, 'Where we found extra time…', ['Mornings', 'Weekends', 'Evenings', 'Commutes', 'Saying no', 'Letting go of chores']),
    r('36+', 18, 'What I want us to celebrate more…', ['Small wins', 'Anniversaries', 'Birthdays', 'Good health', 'Family', 'Ordinary days']),
    r('36+', 19, `A gentle goal for ${PLAN_YEAR}…`, ['Walk daily', 'Travel once', 'Cook together', 'Save a bit more', 'Call family more', 'Learn something new']),
    r('36+', 20, 'Our story in one word this year…', ['Steady', 'Grateful', 'Gentle', 'Growing', 'Resilient', 'Joyful']),
  ],
};
export const REFLECTION_BY_ID = Object.fromEntries(Object.values(REFLECTIONS).flat().map((x) => [x.id, x]));

export const VIBES: { key: VibeKey; label: string; emoji: string }[] = [
  { key: 'romance', label: 'Romance & closeness', emoji: '💞' },
  { key: 'comms', label: 'Communication', emoji: '💬' },
  { key: 'fun', label: 'Fun & play', emoji: '🎈' },
  { key: 'health', label: 'Health & energy', emoji: '🌿' },
  { key: 'money', label: 'Money & stability', emoji: '🪙' },
];

export const DEBT_CHIPS = ['Debt-free', 'Paying it down', 'Feeling stuck', 'Prefer not to say'];

// Half & Half: the starter writes the first half, the other partner finishes it.
export const HALF_PROMPTS = [
  { start: `The hardest plot twist of our ${REVIEW_YEAR} was…`, finish: '…and we got through it because…' },
  { start: 'Our most chaotic but funny memory was…', finish: '…and the lesson/quote we still laugh about is…' },
];

export const BUDGET_BUCKETS: { key: BudgetBucket; label: string; emoji: string }[] = [
  { key: 'travel', label: 'Travel & Trips', emoji: '✈️' },
  { key: 'dates', label: 'Dates & Food', emoji: '🍜' },
  { key: 'hobbies', label: 'Hobbies & Self-Care', emoji: '🎮' },
  { key: 'staycations', label: 'Staycations', emoji: '🏨' },
  { key: 'gifts', label: 'Gifts & Celebrations', emoji: '🎁' },
];

const hash = (str: string) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
/** `n` ids from a pool: this couple's own shuffle of it, read through a window that moves on every year (so next year is a different set, with no repeats until the pool runs out). */
export function pickCards(pool: string[], n: number, seed: string, year: number): string[] {
  const order = shuffled(pool, rng(hash(seed)));
  const start = (((year - 2000) * n) % order.length + order.length) % order.length;
  return Array.from({ length: n }, (_, i) => order[(start + i) % order.length]);
}

/** Warm-up, vibe check, 5 age-tailored reflections, then the private money card and the two co-op cards.
 *  The questions are picked per couple and per year. Icebreakers depend on the couple only (partners compare them, so both must get the same ones). */
export const buildDeck = (age: AgeGroup, coupleId: string, year = REVIEW_YEAR) => [
  ...pickCards(ICEBREAKERS.map((i) => i.id), 5, `${coupleId}:ib`, year), 'vibe',
  ...pickCards(REFLECTIONS[age].map((x) => x.id), 5, `${coupleId}:${age}`, year), 'half', 'money', 'coins',
];

/** Swap the card at `index` for an unused one from its pool; returns the same deck if the pool is exhausted. */
export function shuffleCard(deck: string[], index: number, age: AgeGroup): string[] {
  const id = deck[index];
  const pool = id.startsWith('ib') ? ICEBREAKERS.map((i) => i.id) : REFLECTIONS[age].map((x) => x.id);
  const fresh = pool.filter((p) => !deck.includes(p));
  if (!pool.includes(id) || !fresh.length) return deck;
  const next = [...deck];
  next[index] = fresh[Math.floor(Math.random() * fresh.length)];
  return next;
}
