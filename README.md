# Two-Gether

Co-op life review, scrapbook & 2027 plan for two. React + Vite + TypeScript PWA on Firebase (Auth + Firestore, free Spark plan, no Cloud Functions, no Storage bucket).
Design references live in `refdocs/`.

## Run it locally (no Firebase project needed)

Needs Node 20+ and **Java 25+** for the Firestore emulator. `scripts/with-java.sh` uses your system Java, or falls back to a portable JRE in `~/.local/share/two-gether/jre25` if you have one.

```bash
npm install
npm run emulators      # terminal 1: Auth + Firestore emulators
npm run dev            # terminal 2: http://localhost:5173
```

With `VITE_FIREBASE_API_KEY` empty the app talks to the emulators. "Continue with Google" opens the emulator's fake account picker (Add new account → Auto-generate → Sign in).
To use a real project, copy `.env.example` to `.env.local`, fill it in and deploy `firestore.rules`.

> The app keeps an offline copy of your data in the browser. If you restart the emulators (which wipes their data), clear the site's data in your browser too, or you'll see stale documents.

## What's in it

| Where | What |
| :-- | :-- |
| Home → Your journey | Five phases (pair → fill in → lock & reveal → plan → outputs) with the one next step; outputs stay locked and list what's missing (e.g. Vision Board needs a Word of the Year, 3 photos and a goal). Rules live in `src/features/journey/readiness.ts` |
| Cards, Realizations | Swipe cards (tap to answer), Half & Half, 100-coin budget, plus a private list of up to 10 realizations per partner. Blind until you both lock and reveal |
| Reveal → Our answers | Synchronized 3-2-1, then both partners' answers side by side (Couch Mode on wide screens) |
| Outputs | 2026 Wrapped (9:16 PNGs), Paper-Cut Vision Board (5 layouts, phone/iPad/laptop/A4), Blueprint Report (4 layouts, PNG/PDF/story slides) |
| Plan 2027, Tracker | Guided planning wizard, then a Q1–Q4 board with quick add, one-tap done, inline edit, check-ins |
| Scrapbook, Learn | 20 compressed photos per year; tips + trip guide |
| Settings | Name, age group, 3 themes (shared), install app, feedback |
| `/dev` | Anonymous usage, funnel, storage health, feedback inbox, tips CMS, banner, maintenance mode, error log |

Phones get a bottom bar; iPad and laptop get a sidebar and full-width pages.

## Tests

```bash
npm run test:rules        # security rules against the emulator (needs Java)
npx vitest run $(ls tests/*.test.ts | grep -v rules)   # unit tests (no emulator needed)
npm run e2e:bounds        # worst-case text/names/photos: every Wrapped slide, Vision Board layout and report slide stays inside the paper (needs `npm run dev`)
npm run e2e               # two people + a developer use the real app (needs emulators + `npm run dev` running; wipes emulator data first)
```

`e2e` and `e2e:bounds` use a Chromium from Playwright's cache (`~/Library/Caches/ms-playwright`); set `CHROME=/path/to/chrome-headless-shell` otherwise.
`stress.html` is a dev-only page that the bounds check renders.

## Becoming the developer

`role` can't be written from the app (rules forbid it). In the Firebase console (or emulator UI at :4000) set `users/<your uid>.role` to `"developer"`, then open `/dev`.
First visit: click **Set up counters**, then **Import them here** in the Tips CMS if you want to keep the starter tips.

## Privacy model

Developers get no access to couple data: couple answers, realizations, photos, goals and user profiles are only readable by the two partners (see `firestore.rules` and `tests/rules.test.ts`). `/dev` only reads anonymous counters, feedback, error logs, tips and app config.
Known limits: counters are client-written (±1 per write, spoofable); the Firebase project owner can always read everything in the console; if someone unticks "Send anonymously" their user id is stored with the feedback (the dashboard never shows or exports it).
