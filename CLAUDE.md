# Two-Gether: guide for Claude

A couples' year-in-review app (React + Vite + Firebase). Keep the warm scrapbook look (Warm Cream canvas, Sage/Terracotta/Butter/Lavender, Plus Jakarta Sans + Caveat) and give it the structured UX of the Project Insurance Suite (Client Policy Review).

Before finishing: `npm run typecheck`, `npm run test:rules` (emulator needs Java, see `scripts/with-java.sh`), and `npm run e2e` for UI flows.

## UI/UX rules (drawers, modals, tables)
- **Drawers and sheets** use `Modal` (`src/components/Modal.tsx`) with `title`, `subtitle` and `footer`. Fields go in titled `Section`s. The main action (Save / Add) sits in `footer`, full width, and says "Saving…" while busy. Reference implementation: `GoalPeek` in `src/features/tracker/GoalViews.tsx`.
- **Never render an unlabeled input or pill/toggle row.** Use `Field` (label above the input) and `ChipGroup` (visible label + `aria-labelledby`) from `src/components/ui.tsx`. A placeholder is not a label.
- **Badges** (status, category, quarter) use `pill` or carry `whitespace-nowrap shrink-0`. They never wrap or crowd a neighbor. Status is shown as text plus color, never color alone.
- **Helper and template rails** (e.g. Starter ideas) start collapsed on dense views so the main content gets the width.
- **Bottom spacing:** scrollable containers and drawer footers keep `pb-4`/`pb-6`; footers also respect `env(safe-area-inset-bottom)`.
- Missing values show "—", never 0. Numbers use `tabular-nums`; numeric inputs are right-aligned.
- Long titles wrap (`break-words`); only fixed-size frames (polaroid captions, slide chrome) may `truncate`.
- Slides in Presentation Mode are scaled with an inline `transform`. Never put a `transform` in an animation on that element (it overrides the scale and the slide flashes small); animate opacity only.
