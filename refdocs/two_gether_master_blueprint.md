# 📘 Two-Gether — Master Technical & Design Blueprint

## 1. Product Vision & Core Principles

* **App Name:** **Two-Gether** (stylized as `Two-Gether` or `2-Gether` — a witty nod to *It Takes Two* co-op energy)
* **Tagline:** *"Co-op life review, scrapbook & 2027 plan for two."*
* **Target Audience:** Millennial to Gen Z couples (ages 18–40+)
* **Core Vibe:** *Spotify Wrapped × Digital Polaroid Scrapbook × Co-op Game* (warm, playful, nostalgic—never corporate, clinical, or like a long Google Form).
* **Primary Goals:**
  1. Make year-end review genuinely fun via bite-sized swipe cards, a **Pre-Game Teaser**, and real-time co-op games.
  2. Work seamlessly on **mobile (solo, anytime/anywhere)** and **web/tablet (sit-down "Couch Mode" date)**.
  3. Educate couples softly along the way with bite-sized, context-aware tips on **finances, gala/travel planning, fitness, and relationship habits**.
  4. Turn answers into **4 concrete outputs**:
     * **`2026 Wrapped`** (shareable IG Story recap)
     * **`Paper-Cut 2027 Vision Board`** (wallpapers & printable A4 poster)
     * **`Couple Blueprint Report`** (Financial Blueprint-style assessment + 3-tier Action Plan)
     * **`2027 Living Tracker`** (all-year interactive checklist with quarterly check-ins)
  5. Maintain **strict zero-knowledge privacy** with a dedicated **Developer/Admin Role (`/dev`)** that sees only anonymous usage metrics, storage health, and user feedback—never private couple answers, photos, or finances.

---

## 2. Brand Identity, Logo & Favicon Spec

### A. Visual Concept: "Cutout Hearts / Two Puzzle Keys"
Matches the **Paper-Cut Magazine Collage** + **It Takes Two co-op** vibe:
* Two overlapping, slightly tilted **rounded paper-cut shapes** representing **Player 1 (Terracotta `#D9826C`)** and **Player 2 (Sage `#8FA998`)**, joined by a small **Butter Yellow (`#F4D37B`)** spark/sticker in the center.
* Feels tactile, warm, handmade, and unmistakably playful even at `16×16` favicon size.

### B. Full Wordmark Layout
* **`Two`** — `Plus Jakarta Sans` Bold in Terracotta `#D9826C` (or Espresso `#2B2623`) inside a slight `-2°` tilted rounded pill/paper scrap
* **`-`** — Tiny Butter Yellow `#F4D37B` cutout dot/dash
* **`Gether`** — `Fraunces` / `Plus Jakarta Sans` ExtraBold in Espresso `#2B2623` (or Cream `#FAF6F0` on dark mode)

### C. Favicon & PWA App Icon SVG (`public/favicon.svg`)
```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <rect width="128" height="128" rx="32" fill="#FAF6F0" />
  <g transform="translate(0, 3)" opacity="0.14">
    <rect x="20" y="34" width="52" height="60" rx="18" transform="rotate(-10 46 64)" fill="#2B2623" />
    <rect x="56" y="34" width="52" height="60" rx="18" transform="rotate(10 82 64)" fill="#2B2623" />
  </g>
  <rect x="20" y="32" width="52" height="60" rx="18" transform="rotate(-10 46 64)" fill="#D9826C" />
  <rect x="56" y="32" width="52" height="60" rx="18" transform="rotate(10 82 64)" fill="#8FA998" />
  <rect x="52" y="42" width="24" height="42" rx="12" fill="#FAF6F0" opacity="0.28" />
  <path d="M64 49 L68.2 58.2 L78 62.5 L68.2 66.8 L64 76 L59.8 66.8 L50 62.5 L59.8 58.2 Z" fill="#F4D37B" />
  <rect x="46" y="16" width="36" height="12" rx="3" transform="rotate(-3 64 22)" fill="#C5B4E3" opacity="0.75" />
</svg>
```

### D. Required PWA Assets (`public/`)
* `favicon.svg` — Vector icon above
* `apple-touch-icon.png` — `180×180` export of the SVG above (full-bleed cream background `#FAF6F0`)
* `pwa-192x192.png` & `pwa-512x512.png` — For Android/Chrome install prompts (`purpose: "any maskable"`)
* `og-image.png` — `1200×630` link preview card (*"Two-Gether — Co-op Year-End Review & 2027 Vision Board"*)

---

## 3. Tech Stack & Zero-Cost Architecture

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | React 18+ + Vite + TypeScript | Fast SPA/PWA with strict type safety |
| **Styling** | Tailwind CSS | Responsive mobile-first + Bento desktop layouts |
| **PWA** | `vite-plugin-pwa` | Installable to iOS/Android Home Screen + offline draft support |
| **Backend & Auth** | Firebase Auth (Google Sign-In) + Cloud Firestore | Zero-cost DB, real-time `onSnapshot` co-op sync, never pauses |
| **Image Engine** | `browser-image-compression` | Client-side resize + WebP conversion (zero Storage bucket needed) |
| **Motion & FX** | `framer-motion` + `canvas-confetti` | Story swipe cards, 3-2-1 countdown reveal, confetti burst |
| **Export Engine** | `html-to-image` + `jsPDF` | High-DPI PNG (Wrapped IG Stories & wallpapers) + A4 PDF yearbook |
| **Icons** | `lucide-react` | Clean, rounded modern iconography |

### Strict Photo Storage Strategy (Zero External Bucket)
* **Limit:** Max **20 photos per couple per year**.
* **Compression Target:** `maxWidthOrHeight: 1080`, `fileType: 'image/webp'`, `initialQuality: 0.72` → **~100–120 KB per photo**.
* **Firestore Rule:** Because Firestore has a **1 MB limit per document**, **1 photo = 1 document** inside a subcollection (`/photos/{photoId}`), storing the base64 `dataUrl`.
* **Storage Math:** `20 × 120 KB = ~2.4 MB / couple / year` (~400+ couples fit in Firebase's 1 GB free tier).

---

## 4. Firestore Database Schema & Security

```text
users/{uid}
  - displayName: string
  - email: string
  - photoURL: string
  - role: "user" | "developer"      // Set "developer" manually in Firebase Console only
  - ageGroup: "18-24" | "25-29" | "30-35" | "36+"
  - coupleId: string | null

couples/{coupleId}
  - inviteCode: string              // 6-char uppercase, e.g., "2G2027"
  - partnerIds: string[]            // [uidA, uidB] (max 2)
  - partnerNames: Record<uid, string>
  - lifeStage: "dating" | "living-in" | "engaged" | "married"
  - createdAt: Timestamp

yearReviews/{coupleId}_{year}       // e.g., "abc123_2026"
  - year: number
  - status: "in-progress" | "ready-to-reveal" | "revealed"
  - theme: "cream-sage" | "espresso-gold" | "lavender-cloud"
  - visionBoardLayout: "paper-cut" | "bento-grid" | "corkboard" | "film-strip" | "editorial-poster"
  - reportLayout: "paper-cut-zine" | "editorial-spread" | "bento-summary" | "story-deck"
  - wordOfTheYear: string           // e.g., "INTENTIONAL"
  - coupleMantra: string
  - revealCountdownAt: Timestamp | null
  - revealedAt: Timestamp | null
  - coupleArchetype: string         // computed post-reveal

  // Subcollection: 1 doc per partner (Blind Lock & Reveal)
  /partners/{uid}
    - currentCardIndex: number      // for live presence indicator
    - lastActiveAt: Timestamp
    - isOnline: boolean
    - submitted: boolean
    - lockedRevealReady: boolean    // for double-key vault unlock
    - icebreakers: Record<qId, "me" | "partner" | "both">
    - vibeRatings: { romance: number, comms: number, fun: number, health: number, money: number }
    - reflections: Record<qId, { chips: string[], note: string }>
    - halfAndHalfPart: string       // Partner A writes challenge, Partner B writes win
    - financials: { savedAmount: number | null, debtStatus: string, guiltFreeBudget: number | null }

  // Subcollection: Real-time emoji nudges / pings
  /nudges/{nudgeId}
    - fromUid: string
    - emoji: "👀" | "😂" | "☕" | "❤️" | "⏰"
    - label: string
    - createdAt: Timestamp

  // Subcollection: Max 20 documents per year
  /photos/{photoId}
    - dataUrl: string               // compressed WebP base64 (~100-120 KB)
    - caption: string               // max 80 chars
    - month: string                 // "2026-01" .. "2026-12"
    - tag: "travel" | "food" | "milestone" | "random"
    - uploadedBy: string
    - frameStyle: "polaroid" | "washi-tape" | "film-strip" | "torn-paper"
    - rotation: number              // random integer -6 to +6 deg
    - createdAt: Timestamp

goals2027/{coupleId}
  - funBudgetSplit: { travel: number, dates: number, hobbies: number, staycations: number, gifts: number } // sums to 100 coins
  - checkIns: { q1?: string, q2?: string, q3?: string } // quarterly pulse notes
  /items/{goalId}
    - category: "savings" | "fitness" | "travel" | "us" | "career"
    - title: string
    - owner: "both" | uidA | uidB
    - quarter: "Q1" | "Q2" | "Q3" | "Q4"
    - priority: "p1-immediate" | "p2-consistency" | "p3-big-dream"
    - firstTinyStep: string         // concrete action, e.g., "Auto-save ₱2k/payday"
    - supportChip: string           // partner's co-op support promise
    - currentValue?: number         // optional measurable progress (e.g., 45000)
    - targetValue?: number          // optional target (e.g., 150000)
    - unit?: string                 // e.g., "₱" or "km"
    - status: "planned" | "in-progress" | "done"
    - completedAt?: Timestamp

// Dynamic Educational Tips Collection (Read-Only for users; writable by developer)
tipsLibrary/{tipId}
  - category: "money" | "travel" | "fitness" | "relationship" | "planning"
  - ageGroups: string[]             // e.g., ["25-29", "30-35"]
  - title: string
  - body: string                    // bite-sized 2-3 sentence tip
  - actionLabel: string             // e.g., "Add to 2027 Plan"
  - source: string                  // optional attribution / URL
  - active: boolean

// Anonymous Usage & Storage Health Metrics (Developer Dashboard)
analytics/summary
  - totalUsers: number
  - totalCouples: number
  - soloWaitingCount: number
  - totalSignIns: number
  - totalPhotosStored: number
  - estimatedPhotoMB: number        // track against 1,024 MB Firestore free tier
  - pwaInstalls: number
  - updatedAt: Timestamp

analytics/daily/{YYYY-MM-DD}
  - visits: number
  - signIns: number
  - newCouples: number
  - icebreakersStarted: number
  - wrapsUnlocked: number
  - visionBoardsExported: number

// User Feedback & Bug Reports (Submitted by users, triaged by developer)
feedback/{feedbackId}
  - uid: string | null              // null if user checks "Send Anonymously"
  - category: "bug" | "feature" | "ux" | "other"
  - message: string
  - rating: number | null           // 1-5 mood rating
  - status: "new" | "in-review" | "planned" | "fixed"
  - meta: { route: string, device: string, appVersion: string }
  - createdAt: Timestamp

// Global App Controls & Error Logs
appConfig/global
  - maintenanceMode: boolean
  - bannerMessage: string | null
  - bannerActive: boolean

errorLogs/{logId}
  - message: string
  - route: string
  - device: string
  - appVersion: string
  - createdAt: Timestamp
```

### Security Rules Principle (Zero-Knowledge Privacy)
* Only authenticated users whose `uid` is in `couples/{coupleId}.partnerIds` can read/write couple data.
* **Developer Role Hard Block:** Users with `role === "developer"` are explicitly **DENIED** read/write access to `yearReviews/{id}/partners/*`, `yearReviews/{id}/photos/*`, and `goals2027/*` (unless they are themselves one of the two partners in that couple).
* Enforce **blind privacy**: while `yearReviews.status === "in-progress"`, a partner **cannot** read the other partner's `reflections`, `icebreakers`, `vibeRatings`, or `financials` (only `currentCardIndex`, `submitted`, and `isOnline`).
* `tipsLibrary` is publicly readable by authenticated users and writable only by `role === "developer"`.
* `analytics/*`, `feedback/*`, `errorLogs/*`, and `appConfig/global` are readable/manageable by `role === "developer"`. Authenticated users can create `feedback` and `errorLogs` docs and increment anonymous `analytics` counters via safe transactions/Cloud Functions or constrained rules.

---

## 5. Design Criteria (Visual & UX Standards)

### A. Visual Identity & Color Tokens
| Token | Light Mode (*Warm Cream Scrapbook* — Default) | Dark Mode (*Espresso Night*) |
| :--- | :--- | :--- |
| **Background (`bg-canvas`)** | `#FAF6F0` (textured scrapbook paper feel) | `#1E1B18` |
| **Card Surface (`bg-card`)** | `#FFFFFF` | `#2A2521` |
| **Primary Text** | `#2B2623` | `#F5EFE6` |
| **Muted Text** | `#7A7067` | `#A89E93` |
| **Accent 1 (Sage — Growth/Savings)** | `#8FA998` | `#9DB8A6` |
| **Accent 2 (Terracotta — Romance/Us)** | `#D9826C` | `#E49580` |
| **Accent 3 (Butter Yellow — Fun/Wins)** | `#F4D37B` | `#E6C463` |
| **Accent 4 (Soft Lavender — Wellness/Rest)** | `#C5B4E3` | `#B8A4DA` |

### B. Typography & Micro-Copy
* **UI & Headings:** `Plus Jakarta Sans` (Weights: 500, 600, 700, 800) — bold, friendly, modern.
* **Polaroid Captions & Stickers:** `Caveat` (Weights: 500, 700) — handwritten scrapbook feel.
* **Ransom/Cutout Accent (for Paper-Cut Vision Board):** Pair bold serif (`Fraunces` / `Playfair Display`) + monospace (`Space Mono`) for torn-magazine headline tiles.
* **Modern Micro-Copy Rules:**
  * *"Annual Report"* → **"Our 2026 Wrapped"**
  * *"Relationship Evaluation"* → **"Vibe Check (1–10)"**
  * *"2027 Objectives"* → **"2027 Main Character Plan"**
  * *"Submit Form"* → **"Lock My Answers 🔒"**
  * *"Travel Planning"* → **"Gala & Trips Guide"**

### C. Layout, Spacing & Responsive Rules
* **Mobile (`< 768px`):**
  * Single-card swipe/tap layout (fits cleanly within `100dvh`).
  * Thumb-friendly bottom navigation bar (`Home`, `Cards`, `Scrapbook`, `Tracker`, `Learn`).
  * Touch targets minimum **`44px × 44px`**.
* **Tablet / Desktop (`>= 1024px`):**
  * **"Couch Mode" Split-Screen** during Reveal & 2027 Planning (Partner A left, Partner B right).
  * Spacious **Bento Grid** for Dashboard, 20-Photo Scrapbook Board, Vision Board Studio, and `/dev` Dashboard.
* **Cards & Borders:** Rounded corners (`rounded-3xl` on main cards, `rounded-2xl` on inputs/chips), soft warm drop shadows (`shadow-[0_8px_30px_rgba(43,38,35,0.06)]`), zero harsh `#000` borders.

### D. Anti-Boring Interaction Rules & Pre-Game Teaser
1. **Pre-Game Output Teaser ("What You'll Unlock Together"):** Blurred/locked preview carousel of the 4 outputs (*2026 Wrapped*, *Paper-Cut Vision Board*, *Couple Blueprint Report*, *2027 Living Checklist*) shown right after pairing, plus an unlock progress meter on Home.
2. **1 prompt per swipe card** with slim progress bar and estimated time pill (`~2 mins`).
3. **Chips first, typing second:** Every reflection card displays **5–8 clickable quick-tap chips**; note is optional.
4. **Shuffle Button:** Every deep reflection card has a `Shuffle 🔄` button.
5. **Live Co-op Presence:** Pill at top (`"🟢 [Partner] is here — Card 4/10"`) + floating emoji nudge drawer (`👀`, `😂`, `☕`, `❤️`).
6. **Double-Key Reveal:** Synchronized `3... 2... 1...` countdown + confetti burst when both tap **"Ready to Reveal"**.

---

## 6. Complete Question Bank

### Part A: Warm-Up Icebreaker — "Who's More Likely?" (5 Quick Taps)
Buttons: `[Partner A]` | `[Partner B]` | `[Both of Us]`
1. Who spent more on iced coffee / milk tea this year? ☕
2. Who said *"let's just stay home tonight"* more often? 🛋️
3. Who got hungry first on trips or errands? 🍜
4. Who took the better photos of the other person? 📸
5. Who was the bigger overthinker—and who was the calmer one? 🧘
6. *(Shuffle pool)* Who fell asleep first during movie nights? 🎬
7. *(Shuffle pool)* Who suggested more spontaneous dates or trips? ✈️

### Part B: Age-Tailored Reflection Cards
* **18–24 (Early Gen Z):** Firsts & milestones, broke-but-happy dates, communication habits, first ipon mood, small things that feel safe.
* **25–29 (Zillennials):** Adulting wins (career/EF/trip), zero-stress moments, energy drains (burnout/doomscrolling), savings vs. guilt-free fun, partner admiration.
* **30–35 (Millennials):** Big life milestones (home/wedding/debt), protecting quality time, 2027 boundaries, financial realizations, teammate gratitude.
* **36+ (Seasoned):** Peace & security, hobbies that feel young again, simplifying life, long-term confidence, qualities that aged like fine wine.

### Part C: Co-op "Half & Half" Prompts (Tag-Team Card)
1. **Partner A starts:** *"The hardest plot twist of our 2026 was..."* → **Partner B finishes:** *"...and we got through it because..."*
2. **Partner B starts:** *"Our most chaotic but funny memory was..."* → **Partner A finishes:** *"...and the lesson/quote we still laugh about is..."*

### Part D: Co-op 100-Coin Fun Budget Splitter (2027)
Allocate **100 total coins** across 5 buckets:
`✈️ Travel & Trips` | `🍜 Dates & Food` | `🎮 Hobbies & Self-Care` | `🏨 Staycations` | `🎁 Gifts & Celebrations`

---

## 7. Post-Answer Outputs (All 4 Core Deliverables)

### Output 1: "Our 2026 Wrapped" (6-Slide IG Story Spec)
Exportable as `9:16` PNGs (**strictly hides private ₱ financial figures**):
1. Cover (`Partner A & B: Our 2026 Era` + Archetype Badge)
2. By the Numbers (Photos `X/20`, top Vibe Check category, Match Score %)
3. Core Memories (tilted Polaroid collage)
4. Plot Twist & Comeback (combined *Half & Half* card)
5. Gratitude Exchange (side-by-side quote cards)
6. Next Up: 2027 (Word of the Year + Top 3 non-money goals)

### Output 2: Paper-Cut Vision Board Generator (5 Layouts + 4 Export Presets)
* **Default Style — Paper-Cut Magazine Collage (Zine Style):**
  * Torn/irregular paper edges (`clip-path` / SVG masks)
  * Ransom-note cutout typography for `2027` & Word of the Year
  * Overlapping depth (`-6°` to `+6°` rotation) with **`filter: drop-shadow(...)`** on parent wrappers
  * Washi tape strips, subtle paper-grain texture, doodle stickers, and **Shuffle Layout** button
* **Other Layouts:** `Clean Bento Grid`, `Corkboard / Pinboard`, `Film Strip / Polaroid Spread`, `Editorial Poster (Type-First)`.
* **Export Presets:** Phone (`9:16`, top 28% clock safe-zone), iPad (`4:3`), Laptop (`16:9`), Printable Poster (`A4` 300 DPI PNG/PDF).

### Output 3: "Couple Blueprint Report" (Assessment + 3-Tier Action Plan)
* **Part A — Couple Alignment Snapshot:** Side-by-side 1–10 Vibe Check comparison bars with `🟢 Strong / Aligned`, `🟡 Needs Check-in`, and `🔴 Priority Gap` badges + Financial Pulse Summary.
* **Part B — Prioritized 2027 Action Plan:** `Priority 1: Immediate (Q1)`, `Priority 2: Protection & Consistency (Q2–Q3)`, `Priority 3: Big Dreams & Enjoyment (Q4+)`.
* **Report Layout Options:** `Paper-Cut Zine (Default)`, `Editorial Magazine Spread`, `Clean Bento Summary`, `Story Deck`.

### Output 4: "2027 Living Tracker" (All-Year Interactive Checklist)
* Filterable by Quarter (`Q1–Q4`) & Category, showing `First Tiny Step` and Partner `Support Chip`.
* Simple progress sliders/counters for measurable goals (e.g., `₱45,000 / ₱150,000` or `120 / 500 km`).
* Built-in **March (Q1)**, **June (Mid-Year Reset)**, and **September (Q3 Push)** mini check-ins + confetti milestones feeding next year's Wrapped.

---

## 8. Educational "Learn & Tips Hub" (Dynamic, Not Hardcoded)
* **Primary Source:** Firestore `tipsLibrary` collection (age-tagged, updatable via `/dev`, cached offline).
* **Optional Free External APIs:** `Quotable`/`ZenQuotes` (daily quote), `REST Countries API` (trip info), `Frankfurter API` (live PHP FX estimator), `Open-Meteo API` (travel weather).
* **1-Click Action:** Every tip card has a **`+ Add as 2027 Goal`** button that pre-fills the Goal Planner.

---

## 9. Developer Role, `/dev` Dashboard & User Feedback System

### A. In-App User Feedback Widget
Accessible from the Profile menu (and subtle `"Send Feedback 💡"` link):
* Category pills: `🐛 Bug Report` | `✨ Feature Idea` | `🎨 Design / UX` | `💬 Other`
* Optional 1–5 emoji rating + short message + `"Send Anonymously"` checkbox.
* Auto-captures non-private metadata: `route`, `device/OS`, `appVersion`, `timestamp`.

### B. Protected `/dev` Dashboard (Strictly Zero-Knowledge)
Route guard checks `user.role === "developer"`. **Never displays any couple answers, reflections, photos, or financial data.** Includes:
1. **Usage Metrics Overview:** Total Users, Total Couples (Paired vs. Solo Waiting), Total Sign-Ins / Visits (Today, 7d, 30d, All-Time), Device & PWA Install split.
2. **Engagement Funnel (Anonymous):** Paired → Started Icebreakers → Reached Reflections → Uploaded Photos → Unlocked Reveal/Wrapped → Created Vision Board.
3. **Storage & Quota Health Monitor:** Total Photos Stored + **Estimated Firestore Size (MB / 1,024 MB)** progress bar so the developer sees free-tier capacity early.
4. **Feedback Inbox & Triage Table:** Filter by category/status (`new`, `in-review`, `planned`, `fixed`), search, update status, and export anonymous CSV.
5. **Tips CMS (`tipsLibrary` Manager):** Add/edit/toggle educational tips without redeploying code.
6. **App Controls & Error Logs:** Global announcement banner toggle, maintenance mode toggle, and lightweight client-side JS/compression error log viewer.

---

## 10. Recommended Claude Skills / Plugins (Install Before Building)
1. **`frontend-design`** (Official Anthropic / Claude Code plugin) — Ensures warm, tactile, magazine-cutout visual polish rather than generic SaaS cards.
2. **`react-best-practices` / `vite-pwa`** (if available) — Clean TypeScript architecture and offline-ready PWA setup.
3. **Browser / Visual Verification (`playwright` MCP or Claude preview)** — Screenshot and verify both Mobile (`390×844`) and Desktop (`1440×900`) layouts, Paper-Cut Vision Board export, and `/dev` dashboard.
4. **Optional `firebase` MCP / CLI** — Faster testing of `firestore.rules` and local emulators.

---

## 11. Copy-Paste Kickoff Prompt for Claude Code

```markdown
Read `BLUEPRINT.md` carefully before writing any code. We are building **"Two-Gether"**, a responsive mobile-first & desktop-compatible PWA for couples (Spotify Wrapped × Digital Paper-Cut Scrapbook × Co-op Game × All-Year Living Tracker) with a privacy-first **Developer Dashboard (`/dev`)**.

### Before We Start (Setup & Skills)
1. Check if you have the **`frontend-design`** skill/plugin (and any Playwright/browser preview tools) available; use them to ensure warm, tactile, magazine-cutout visual polish rather than generic SaaS cards.
2. First, propose the **folder structure**, **TypeScript interfaces**, and **`firestore.rules`** (enforcing blind-answer privacy while `status === "in-progress"`, max 20 photo docs, and **strictly blocking `role === "developer"` from reading private couple answers, photos, or goals**). Wait for my confirmation before generating all feature code.

### Key Architectural Non-Negotiables
- **Branding & Assets:** Use the **Two-Gether** wordmark and drop in the SVG logo/favicon from Section 2 (`public/favicon.svg`, `manifest` icons).
- **Zero-Bucket Photo Storage:** Compress uploads client-side to WebP (`maxWidthOrHeight: 1080`, quality `0.72`, ~100–120 KB). Store max **20 photos per couple per year** inside `yearReviews/{coupleId}_{year}/photos/{photoId}` (**1 photo = 1 document**).
- **Pre-Game Output Teaser:** Right after pairing, show a locked/blurred preview carousel of the 4 outputs (*2026 Wrapped*, *Paper-Cut Vision Board*, *Couple Blueprint Report*, *2027 Living Tracker*).
- **Anti-Boring & Real-Time Co-op:** 1 swipeable card per prompt with clickable chips + optional note, `Shuffle` button, live Firestore `onSnapshot` presence pill, floating emoji nudges, *Half & Half* tag-team card, *100-Coin Fun Budget Splitter*, and synchronized `3-2-1` reveal.
- **Paper-Cut Vision Board (Default):** Organic torn-paper `clip-path`/SVG masks, ransom-note cutout typography, overlapping rotations (`-6°` to `+6°`), `filter: drop-shadow(...)`, washi tape, **Shuffle Layout** button, 4 alternate layouts (`Bento Grid`, `Corkboard`, `Film Strip`, `Editorial Poster`), and 4 export presets (`9:16` Phone with top clock safe-zone, `4:3` iPad, `16:9` Laptop, `A4` Print).
- **Couple Blueprint Report + 2027 Living Tracker:** Financial Blueprint-style alignment assessment (1–10 bars with `Strong / Needs Check-in / Priority Gap` badges + 3-tier Action Plan) AND interactive all-year checklist with progress counters and quarterly check-ins.
- **Learn & Tips Hub:** Dynamic age-tagged tips from Firestore `tipsLibrary` with 1-click `+ Add as 2027 Goal`, plus optional free APIs (`Frankfurter`, `REST Countries`, `Open-Meteo`).
- **Developer Role (`/dev`) & User Feedback Widget:** In-app feedback form (`bug`, `feature`, `ux`, `other`) + protected `/dev` dashboard showing **only anonymous data** (usage metrics, sign-ins, engagement funnel, Firestore storage quota health in MB/1,024 MB, feedback triage table, `tipsLibrary` CMS, announcement banner toggle, and basic client error logs).

### Build Order
1. Folder structure, TypeScript types & `firestore.rules`
2. Brand Assets (`favicon.svg`, PWA manifest) + Design System tokens (`index.css`, Tailwind config, Google Fonts: `Plus Jakarta Sans`, `Caveat`, `Fraunces`, `Space Mono`) + Auth, Pairing & Pre-Game Teaser
3. Swipeable Cards + Live Co-op Presence + Co-op Games
4. 20-Photo Compressed WebP Scrapbook Board
5. `3-2-1` Reveal + 6-Slide **2026 Wrapped** + **Paper-Cut Vision Board** Studio
6. **Couple Blueprint Report** (PDF/PNG) + **2027 Living Tracker** + **Learn & Tips Hub**
7. In-App Feedback Widget + Zero-Knowledge **`/dev` Developer Dashboard**
```