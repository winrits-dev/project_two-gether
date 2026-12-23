// Two people (A, B) and a developer (C) use the real app against the local emulators. Run: npm run e2e
import { BASE, OUT, clearEmulators, launch, newUser, serverDump, shot, signIn } from './lib.mjs';

const results = [];
async function step(name, fn, pages = []) {
  try { await fn(); results.push(['PASS', name]); console.log('PASS', name); }
  catch (e) { results.push(['FAIL', name]); console.log('FAIL', name, '->', e.message.split('\n').slice(0, 8).join(' // ').slice(0, 900)); for (const p of pages) await shot(p, 'fail-' + name.replace(/\W+/g, '_').slice(0, 40) + '-' + p.label).catch(() => {}); }
}
await clearEmulators();
const b = await launch();
const A = await newUser(b, 'A'), B = await newUser(b, 'B'), C = await newUser(b, 'C');
const T = 25000, NAV = 'nav[aria-label="Main"]'; // the bottom bar (phones). The sidebar is an <aside>.
let code;
const wait = (p, ms = 500) => p.waitForTimeout(ms); // card animations take ~0.4s
const next = async (p) => { await p.click('button[aria-label="Next card"]'); await wait(p); };

await step('pairing + teaser', async () => {
  await signIn(A); await A.waitForSelector('text=Player 1, who are you?', { timeout: T });
  await A.fill('input[maxlength="30"]', 'Mia'); await A.click('button:has-text("25-29")'); await A.click('button:has-text("Next")');
  await A.click('button:has-text("Get our invite code")'); await A.waitForSelector('text=Waiting for Player 2');
  code = (await A.locator('p[aria-label^="Invite code"]').textContent()).trim();
  await signIn(B); await B.waitForSelector('text=Player 1, who are you?', { timeout: 45000 });
  await B.fill('input[maxlength="30"]', 'Leo'); await B.click('button:has-text("30-35")'); await B.click('button:has-text("Next")');
  await B.click('button:has-text("I have a code")'); await B.fill('input[placeholder="ABC123"]', code); await B.click('button:has-text("Join them")');
  await A.waitForSelector("text=What you'll unlock together", { timeout: T }); await B.waitForSelector("text=What you'll unlock together", { timeout: T });
  await A.click("button:has-text(\"Let's play\")"); await B.click("button:has-text(\"Let's play\")");
  await A.waitForSelector('text=How Two-Gether works'); await B.waitForSelector('text=How Two-Gether works'); // one-time welcome
  await A.click('button:text-is("Skip")'); await B.click('button:text-is("Skip")');
  await A.waitForSelector('text=Your next step'); await B.waitForSelector('text=Your next step');
  await A.reload(); await A.waitForSelector('text=Your next step'); if (await A.locator('text=How Two-Gether works').count() > 1) throw new Error('welcome shows again');
}, [A, B]);

await step('lock is gated: skipping everything leaves the button disabled and says what is missing', async () => {
  await A.click(`${NAV} >> text=Cards`); await A.waitForSelector("text=Who's more likely", { timeout: T });
  await A.waitForSelector('div[role=note]'); await A.waitForSelector('div[role=note]', { state: 'detached', timeout: 8000 }); // the page tip floats open on a first visit and dismisses itself after 5 s
  for (let i = 0; i < 14; i++) await next(A);
  await A.waitForSelector('ul[aria-label="Before you lock"]', { timeout: T });
  if (!(await A.locator('button:has-text("Lock My Answers")').isDisabled())) throw new Error('lock button should be disabled with nothing answered');
  const txt = await A.locator('ul[aria-label="Before you lock"]').innerText();
  if (!/Vibe Check: rate at least 3 areas/.test(txt) || !/Answer at least 6 of 12 cards \(0 so far\)/.test(txt)) throw new Error('checklist wrong: ' + txt);
  await A.click(`${NAV} >> text=Home`);
  await A.goto(BASE + '/cards'); await A.waitForSelector("text=Who's more likely"); if (await A.locator('aside[role=note]').count()) throw new Error('dismissed tip came back');
  await A.click(`${NAV} >> text=Home`);
}, [A]);

async function playCards(p, dir) {
  await p.click(`${NAV} >> text=Cards`); await p.waitForSelector("text=Who's more likely", { timeout: T });
  // the next button says Skip until the card is answered, then Next
  if (!/Skip/.test(await p.locator('button[aria-label="Next card"]').textContent())) throw new Error('unanswered card should offer "Skip"');
  for (let i = 0; i < 5; i++) {
    await p.click('button[role=radio]:has-text("Both of us")'); // a real mouse click on the visible answer
    if (i === 0) { await p.waitForSelector('button[role=radio][aria-checked=true]:has-text("Both of us")', { timeout: 3000 }); if (!/Next/.test(await p.locator('button[aria-label="Next card"]').textContent())) throw new Error('answered card should offer "Next"'); }
    await next(p);
  }
  await p.waitForSelector('text=Vibe Check');
  for (const r of await p.locator('input[type=range]').all()) { await r.focus(); await r.press(dir); await r.press(dir); }
  await next(p);
  for (let i = 0; i < 5; i++) { await p.locator('button[aria-pressed]').first().click(); await p.fill('textarea', 'note ' + i); await next(p); }
  await p.waitForSelector('text=Tag-team card');
}
await step('cards: pick answers with a real click; Skip/Next label; shuffle', async () => {
  await playCards(A, 'ArrowRight');
  await A.click(`${NAV} >> text=Home`); await A.click(`${NAV} >> text=Cards`); await A.waitForSelector("text=Who's more likely");
  const before = await A.locator('h2').first().textContent();
  await A.click('button:has-text("Shuffle")'); await wait(A, 400);
  if (before === (await A.locator('h2').first().textContent())) throw new Error('shuffle did not change the card');
  // keyboard: pressing 2 picks the second option
  await A.keyboard.press('2'); await A.waitForSelector('button[role=radio][aria-checked=true]:has-text("Leo")', { timeout: 3000 });
}, [A]);

await step('presence pill + nudge between partners', async () => {
  await B.click(`${NAV} >> text=Cards`); await B.waitForSelector("text=Who's more likely", { timeout: T });
  await A.waitForSelector('text=Leo is here', { timeout: T }); await B.waitForSelector('text=Mia is here', { timeout: T });
  await A.click('button[aria-label^="Send Leo a nudge"]'); await A.click('button[aria-label*="Thinking of you"]');
  await B.waitForSelector('text=Mia: Thinking of you', { timeout: T });
}, [A, B]);

await step('B plays the whole deck: half & half, money, coins', async () => {
  for (let i = 0; i < 5; i++) { await B.click('button[role=radio]:has-text("Both of us")'); await next(B); }
  await B.waitForSelector('text=Vibe Check');
  for (const r of await B.locator('input[type=range]').all()) { await r.focus(); await r.press('ArrowLeft'); await r.press('ArrowLeft'); }
  await next(B);
  for (let i = 0; i < 5; i++) { await B.locator('button[aria-pressed]').first().click(); await B.fill('textarea', 'b note ' + i); await next(B); }
  await B.waitForSelector('text=Tag-team card'); await B.locator('textarea').first().fill('we moved cities'); await wait(B, 1200); await next(B);
  await B.waitForSelector('text=Money check'); const nums = await B.locator('input[type=number]').all(); await nums[0].fill('120000'); await nums[1].fill('5000'); await B.click('button:has-text("Debt-free")'); await next(B);
  await B.waitForSelector('text=Spend 100 coins together'); for (let i = 0; i < 3; i++) await B.click('button[aria-label^="More coins for Travel"]');
  await next(B); await B.waitForSelector('text=Lock My Answers');
}, [B]);

await step('A walks to half & half, sees B live, then money and coins', async () => {
  for (let i = 0; i < 30 && !(await A.locator('text=Tag-team card').count()); i++) { await next(A); }
  await A.waitForSelector('text=we moved cities', { timeout: T });
  await A.locator('textarea').first().fill('airport sprint'); await wait(A, 1200); await next(A);
  await A.waitForSelector('text=Money check'); const nums = await A.locator('input[type=number]').all(); await nums[0].fill('45000'); await nums[1].fill('3000'); await next(A);
  await A.waitForSelector('text=Spend 100 coins together'); await A.waitForSelector('text=/85 coins left/', { timeout: T });
  await next(A); await A.waitForSelector('text=Lock My Answers');
}, [A]);

await step('realizations: blind between partners, edit, offline draft syncs later', async () => {
  for (const [p, text, tag] of [[A, 'we need slower mornings', 'Win'], [B, 'we grew by talking more', 'Thank you']]) {
    await p.click('text=Our realizations'); await p.waitForSelector('h1:has-text("Realizations")');
    await p.click('button:has-text("We realized…")'); await p.fill('textarea[maxlength="140"]', text); await p.click(`button[aria-pressed]:has-text("${tag}")`); await p.click('button:has-text("Add to our list")');
    await p.waitForSelector(`text=${text}`, { timeout: T });
  }
  if (await B.locator('text=we need slower mornings').count()) throw new Error("A's realization is visible to B before the reveal");
  // offline: the draft is kept on this device and reaches the server after reconnecting
  await A.ctx.setOffline(true); await A.waitForSelector("text=You're offline", { timeout: T });
  await A.fill('textarea[maxlength="140"]', 'written while offline'); await A.click('button:has-text("Add to our list")'); await A.waitForSelector('text=written while offline');
  await wait(A, 1500); if ((await serverDump('answers')).includes('written while offline')) throw new Error('offline write reached the server while offline');
  await A.ctx.setOffline(false);
  for (let i = 0; i < 20 && !(await serverDump('answers')).includes('written while offline'); i++) await wait(A, 700);
  if (!(await serverDump('answers')).includes('written while offline')) throw new Error('offline draft never synced');
  await A.click('button[aria-label="Edit realization 1"]'); await A.fill('textarea[aria-label="Edit realization"]', 'we need slower, softer mornings'); await A.click('button:has-text("Save")');
  await A.waitForSelector('text=we need slower, softer mornings');
}, [A, B]);

await step('lock both, then the synchronized reveal lands on Our answers', async () => {
  await A.click(`${NAV} >> text=Cards`); await A.waitForSelector('text=Lock My Answers', { timeout: T }).catch(async () => { for (let i = 0; i < 16 && !(await A.locator('text=Lock My Answers').count()); i++) await next(A); });
  await A.click('button:has-text("Lock My Answers")'); await A.waitForSelector('text=Answers locked');
  await B.click(`${NAV} >> text=Cards`); await B.waitForSelector('text=Lock My Answers', { timeout: T }).catch(async () => { for (let i = 0; i < 16 && !(await B.locator('text=Lock My Answers').count()); i++) await next(B); });
  await B.click('button:has-text("Lock My Answers")'); await B.waitForSelector('text=Answers locked');
  await A.waitForSelector('text=Go to the reveal', { timeout: T }); await B.waitForSelector('text=Go to the reveal', { timeout: T });
  await A.click('text=Go to the reveal'); await B.click('text=Go to the reveal');
  await A.click('button:has-text("Ready to Reveal")'); await A.waitForSelector('text=Waiting for Leo'); await B.click('button:has-text("Ready to Reveal")');
  await A.waitForSelector('h1:has-text("Our answers, side by side")', { timeout: 30000 }); await B.waitForSelector('h1:has-text("Our answers, side by side")', { timeout: 30000 });
}, [A, B]);

await step('Our answers: matches, vibe, both partners realizations, half & half, no money', async () => {
  const txt = await A.locator('main').innerText();
  for (const need of ['✅ Same answer!', 'Vibe Check', 'we need slower, softer mornings', 'written while offline', 'Half & Half']) if (!txt.includes(need)) throw new Error('missing: ' + need);
  await A.click('main button:has-text("Leo")'); await A.waitForSelector('text=we grew by talking more', { timeout: T });
  if (/120,?000|45,?000/.test(await A.locator('main').innerText())) throw new Error('MONEY LEAKED onto Our answers');
  // laptop: both partners' sections sit in paired rows, so the two Reflections cards start on the same line
  await A.setViewportSize({ width: 1440, height: 900 }); await wait(A, 400);
  const tops = await A.evaluate(() => [...document.querySelectorAll('h3')].filter((h) => h.textContent.startsWith('Reflections')).map((h) => Math.round(h.getBoundingClientRect().top)));
  if (tops.length !== 2 || tops[0] !== tops[1]) throw new Error('Reflections do not line up: ' + tops);
  // every "who's more likely" card has a result pill and one pill per partner; every realization has a category pill
  const ice = await A.evaluate(() => [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('more likely')).parentElement.querySelectorAll('ul > li').length);
  if (!ice || (await A.locator('text=/✓ Match|≠ Split/').count()) !== ice) throw new Error('ice-breaker cards need exactly one match pill each');
  for (const t of ['Win', 'Thank you']) if (!(await A.locator(`span.rounded-full:has-text("${t}")`).count())) throw new Error('realization category pill missing: ' + t);
  // both cards end on the same line, and the ice-breaker card ends with its summary strip
  const edges = await A.evaluate(() => ['more likely', 'Vibe Check'].map((x) => Math.round([...document.querySelectorAll('h2')].find((h) => h.textContent.includes(x)).parentElement.getBoundingClientRect().bottom)));
  if (Math.abs(edges[0] - edges[1]) > 1) throw new Error('Who\'s more likely and Vibe Check do not end on the same line: ' + edges);
  if (!(await A.locator('text=/\\d+ of \\d+ matched · \\d+ splits?/').count())) throw new Error('ice-breaker summary strip missing');
  const vibe = await A.evaluate(() => [...document.querySelectorAll('[data-vibe-row]')].map((e) => e.textContent));
  if (!vibe.length || vibe.some((t) => !/Match!|Aligned|Check in · Δ\d/.test(t))) throw new Error('Vibe Check cards missing or without a status: ' + JSON.stringify(vibe));
  if (!(await A.locator('text=/Closest:/').count())) throw new Error('Vibe Check summary strip missing');
  await A.setViewportSize({ width: 420, height: 900 });
  await shot(A, 'together');
}, [A]);

await step('outputs stay locked until they have their ingredients, and say exactly what is missing', async () => {
  await A.goto(BASE + '/wrapped'); await A.waitForSelector('text=Not ready yet', { timeout: T }); await A.waitForSelector('text=Pin at least 3 photos (0/3)');
  await A.goto(BASE + '/vision-board'); await A.waitForSelector('text=Not ready yet', { timeout: T });
  for (const need of ['Choose your Word of the Year', 'Pin at least 3 photos', 'Add at least 1 goal to your 2027 plan']) await A.waitForSelector(`text=${need}`);
  if (await A.locator('button:has-text("Share / save")').count()) throw new Error('vision board exports while locked');
  await A.goto(BASE + '/'); await A.waitForSelector('text=Your journey'); await A.waitForSelector('text=Plan 2027 together'); await A.waitForSelector('text=/Still needs:/');
  const next = await A.locator('text=Your next step').locator('..').innerText(); if (!/Plan 2027 together/.test(next)) throw new Error('next step should be the plan, got: ' + next);
  // plan comes before outputs in the journey
  const phases = await A.locator('ol[aria-label="Phases"] button').allInnerTexts(); if (phases.findIndex((x) => /Plan 2027/.test(x)) > phases.findIndex((x) => /Outputs/.test(x))) throw new Error('Plan must come before Outputs');
}, [A]);

await step('report is ready right after the reveal (4 layouts) + add to plan', async () => {
  await A.goto(BASE + '/report'); await A.waitForSelector('h1:has-text("Couple Blueprint Report")', { timeout: T });
  for (const [label, probe] of [['Editorial Spread', 'The Blueprint'], ['Story Deck', 'Couple Blueprint Report'], ['Bento Summary', 'Couple Alignment Snapshot'], ['Paper-Cut Zine', 'Couple Alignment Snapshot']]) { await A.click(`button:has-text("${label}")`); await A.waitForSelector(`text=${probe}`, { timeout: T }); }
  // the Layout selector never shifts: switching layouts changes no chip's position or width
  const chipBoxes = () => A.evaluate(() => ['Paper-Cut Zine', 'Editorial Spread', 'Bento Summary', 'Story Deck'].map((t) => { const r = [...document.querySelectorAll('button[aria-pressed]')].find((x) => x.textContent.includes(t)).getBoundingClientRect(); return `${Math.round(r.top)},${Math.round(r.left)},${Math.round(r.width)}`; }).join('|'));
  const boxes0 = await chipBoxes();
  for (const t of ['Editorial Spread', 'Story Deck', 'Bento Summary', 'Paper-Cut Zine']) { await A.click(`button[aria-pressed]:has-text("${t}")`); await wait(A, 150); if ((await chipBoxes()) !== boxes0) throw new Error('Layout chips moved after choosing ' + t); }
  // Export is one menu: PNG of this page, PNG of all pages, and (not for Story) the A4 PDF
  await A.click('button:has-text("Story Deck")'); await A.click('button[aria-label="Export"]');
  if ((await A.locator('[role=menuitem]').count()) !== 2) throw new Error('Story export menu should have 2 items');
  await A.keyboard.press('Escape'); await A.click('button:has-text("Paper-Cut Zine")'); await A.click('button[aria-label="Export"]');
  if ((await A.locator('[role=menuitem]').count()) !== 3) throw new Error('Report export menu should have 3 items');
  await A.keyboard.press('Escape');
  const txt = await A.locator('main').innerText(); if (!/Priority gap|Check in|Aligned/.test(txt)) throw new Error('no badges'); if (!/45,000/.test(txt) || !/120,000/.test(txt)) throw new Error('financial pulse missing');
  await A.locator('button:has-text("+ Add")').first().click(); await A.waitForSelector('text=Added ✓', { timeout: T });
}, [A]);

await step('plan wizard: word, focus, pick + write goals, budget, finish', async () => {
  await A.goto(BASE + '/plan'); await A.waitForSelector('h1:has-text("Main Character Plan")', { timeout: T });
  await A.click('button:has-text("BRAVE")'); await B.goto(BASE + '/plan'); await B.waitForSelector('button[aria-pressed=true]:has-text("BRAVE")', { timeout: T }); // the word is shared live
  await A.click('button:has-text("Next")'); await A.waitForSelector('text=What matters most next year?');
  await A.click('button[aria-pressed]:has-text("Travel")'); await A.click('button:has-text("Next")'); await A.click('button[aria-expanded]:has-text("Starter ideas")'); await A.waitForSelector('section[aria-label="Starter goals"]'); // phones start with the ideas drawer closed; laptops show it beside the plan
  const starter = 'section[aria-label="Starter goals"] button[aria-pressed=false]';
  await A.locator(starter).first().click(); await A.waitForSelector('section[aria-label="Starter goals"] button[aria-pressed=true]', { timeout: T });
  await A.locator('section[aria-label="Starter goals"] button[aria-pressed=true]').first().click(); await A.waitForSelector('section[aria-label="Starter goals"] button[aria-pressed=true]', { state: 'detached', timeout: T }); // tap again takes an untouched starter back
  await A.locator(starter).first().click(); await A.waitForSelector('section[aria-label="Starter goals"] button[aria-pressed=true]', { timeout: T });
  await A.click('[role=tab]:has-text("💞 Us")'); // the plan below shows one category at a time
  await A.click('button[aria-label="New Us goal"]'); await A.fill('input[aria-label="Add a goal for Us"]', 'Learn to surf together'); await A.keyboard.press('Enter'); await A.waitForSelector('input[aria-label="Goal title: Learn to surf together"]', { timeout: T });
  const title = A.locator('input[aria-label="Goal title: Learn to surf together"]'); await title.fill('Learn to surf together 🏄'); await title.press('Enter'); await A.waitForSelector('input[aria-label="Goal title: Learn to surf together 🏄"]', { timeout: T }); // inline edit saves
  await A.click('button:has-text("Next")'); await A.waitForSelector('text=Spend your fun budget together');
  await A.click('button:has-text("Finish")'); await A.waitForURL('**/tracker', { timeout: T });
}, [A]);

await step('home now asks for photos; pin 3; outputs unlock and the journey says all set', async () => {
  await A.goto(BASE + '/'); await A.waitForSelector('text=/Pin 3 more photos/', { timeout: T });
  await A.screenshot({ path: OUT + '/photo.png', clip: { x: 0, y: 0, width: 420, height: 420 } });
  await A.click(`${NAV} >> text=Scrapbook`); await A.waitForSelector('text=Nothing pinned yet', { timeout: T });
  await A.setInputFiles('input[type=file]', OUT + '/photo.png'); await A.waitForSelector('h2:has-text("Make it yours")', { timeout: 30000 });
  await A.fill('input[maxlength="80"]', 'Our first photo'); await A.click('button:has-text("Save")'); await A.waitForSelector('text=1/20', { timeout: T });
  await A.setInputFiles('input[type=file]', [OUT + '/photo.png', OUT + '/photo.png']); await A.waitForSelector('text=3/20', { timeout: 40000 });
  await B.goto(BASE + '/scrapbook'); await B.waitForSelector('img[alt="Our first photo"]', { timeout: T }); await B.waitForSelector('text=3/20', { timeout: T });
  await A.goto(BASE + '/'); await A.waitForSelector("text=You're all set", { timeout: T });
  // the Outputs phase: 5 equal cards in ONE row on laptops, and the "Your outputs" previews stay fully visible (nothing clipped, no scrolling)
  for (const [w, h] of [[1280, 720], [1440, 900]]) {
    await A.setViewportSize({ width: w, height: h }); await A.goto(BASE + '/'); await A.waitForSelector('ul[aria-label$="outputs"] > li', { timeout: T }); await wait(A, 600);
    const m = await A.evaluate(() => {
      const cards = [...document.querySelectorAll('ul[aria-label$="outputs"] > li')].map((e) => e.getBoundingClientRect());
      const main = document.querySelector('main'), sec = [...document.querySelectorAll('main section')].find((x) => x.textContent.includes('Your outputs'));
      return { n: cards.length, tops: new Set(cards.map((r) => Math.round(r.top))).size, heights: new Set(cards.map((r) => Math.round(r.height))).size, previewBottom: sec.getBoundingClientRect().bottom, vh: innerHeight, clipped: main.scrollHeight - main.clientHeight };
    });
    if (m.n !== 5 || m.tops !== 1 || m.heights !== 1) throw new Error(`outputs cards not one equal row at ${w}x${h}: ${JSON.stringify(m)}`);
    if (m.previewBottom > m.vh + 1 || m.clipped > 1) throw new Error(`"Your outputs" is cut off at ${w}x${h}: ${JSON.stringify(m)}`);
    // switching phases must not move anything below the journey: same step-list height, same "Your outputs" position
    const seen = [];
    for (let i = 0; i < 5; i++) {
      await A.locator('ol[aria-label="Phases"] li button').nth(i).click(); await wait(A, 250);
      seen.push(await A.evaluate(() => ({ list: Math.round(document.querySelector('ol[aria-label="Phases"]').parentElement.querySelector('ul').getBoundingClientRect().height), top: Math.round([...document.querySelectorAll('main section')].find((x) => x.textContent.includes('Your outputs')).getBoundingClientRect().top) })));
    }
    if (seen.some((x) => x.list !== 96 || x.top !== seen[0].top)) throw new Error(`journey height jumps between phases at ${w}x${h}: ${JSON.stringify(seen)}`);
  }
  await A.setViewportSize({ width: 420, height: 900 });
}, [A, B]);

await step('wrapped: 6 slides, real data, Next leads to the report', async () => {
  await A.goto(BASE + '/wrapped'); await A.waitForSelector('h1:has-text("Wrapped")', { timeout: T }); await wait(A, 1500);
  const txt = await A.locator('main').innerText();
  if (!/Mia\s*&\s*Leo/.test(txt) || !/Our 2026 Era/.test(txt)) throw new Error('cover missing'); if (!/(\d+)%/.test(txt)) throw new Error('no match score');
  if (/120,?000|45,?000/.test(txt)) throw new Error('MONEY LEAKED into Wrapped');
  await B.goto(BASE + '/wrapped'); await B.waitForSelector('h1:has-text("Wrapped")', { timeout: T });
  if (await A.locator('button:has-text("STEADY")').count()) throw new Error('Word of the Year editor should live in Plan only');
  await A.waitForSelector('a:has-text("Next: Blueprint Report")', { timeout: T });
}, [A]);

await step('vision board opens with real ingredients; layout choice syncs', async () => {
  await A.goto(BASE + '/vision-board'); await A.waitForSelector('h1:has-text("Vision Board")', { timeout: T }); await A.waitForSelector('button:has-text("Share / save")'); await A.click('button:has-text("Corkboard")');
  for (const [g, n] of [['Layout style', 5], ['Canvas size', 5]]) if ((await A.locator(`[role=group][aria-label="${g}"] button`).count()) !== n) throw new Error(`Vision Board panel: expected ${n} tiles in ${g}`);
  await B.goto(BASE + '/vision-board'); await B.waitForSelector('button[aria-pressed="true"]:has-text("Corkboard")', { timeout: T });
}, [A, B]);

await step('tracker board: quick add, one-tap done (partner sees it), expand + edit measurable', async () => {
  await A.goto(BASE + '/tracker'); await A.waitForSelector('h1:has-text("Living Tracker")', { timeout: T });
  await A.click('[role=tab]:has-text("Board")'); await A.click('button[aria-label="New goal in Q3"]'); await A.fill('input[aria-label="Add a goal for Q3"]', 'Save for Japan'); await A.keyboard.press('Enter'); await A.waitForSelector('text=Save for Japan', { timeout: T });
  await B.goto(BASE + '/tracker'); await B.waitForSelector('h1:has-text("Living Tracker")', { timeout: T }); await B.waitForSelector('input[aria-label="Goal title: Save for Japan"]', { timeout: T }); // the List view is the default
  await B.click('[role=checkbox][aria-label^="Mark \\"Save for Japan\\""]'); await A.click('button[aria-controls^="done-"]', { timeout: T }); await A.waitForSelector('[role=checkbox][aria-checked=true][aria-label*="Save for Japan"]', { timeout: T });
  await A.click('button[aria-label="Open \\"Save for Japan\\""]');
  await A.fill('input[aria-label="Current"]', '45000'); await A.fill('input[aria-label="Target"]', '150000'); await A.fill('input[aria-label="Unit"]', '₱'); await A.click('button:has-text("Save details")');
  await A.waitForSelector('text=₱45,000 / ₱150,000', { timeout: T });
}, [A, B]);

await step('learn: tips + add-as-goal sheet; feedback dialog', async () => {
  await A.click(`${NAV} >> text=Learn`); await A.waitForSelector('text=Showing our starter tips', { timeout: T });
  await A.locator('button:has-text("Add as 2027 Goal")').first().click(); await A.waitForSelector('h2:has-text("Add to our 2027 plan")', { timeout: T });
  if (!(await A.locator('[role=dialog] input[maxlength="80"]').first().inputValue())) throw new Error('sheet not prefilled'); await A.keyboard.press('Escape');
  await A.click(`${NAV} >> text=Home`); await A.click('button[aria-label="Send feedback"]'); await A.click('button:has-text("Bug Report")');
  await A.fill('textarea', 'Cards are much clearer now but the e2e says hi.'); await A.click('button:has-text("😍")'); await A.click('[role=dialog] button:text-is("Send")'); await A.waitForSelector('text=Thank you!', { timeout: T });
}, [A, B]);

await step('settings: theme is shared live; name change reaches the partner', async () => {
  await A.goto(BASE + '/settings'); await A.waitForSelector('h1:has-text("Settings")', { timeout: T });
  await A.click('[role=radio]:has-text("Espresso Gold")');
  await B.waitForFunction(() => document.documentElement.dataset.theme === 'espresso-gold', null, { timeout: T });
  await A.click('[role=radio]:has-text("Lavender Cloud")'); await B.waitForFunction(() => document.documentElement.dataset.theme === 'lavender-cloud', null, { timeout: T });
  await A.click('[role=radio]:has-text("Cream Sage")'); await B.waitForFunction(() => document.documentElement.dataset.theme === 'cream-sage', null, { timeout: T });
  await A.fill('input[maxlength="30"]', 'Mia R'); await A.click('button:has-text("Save")'); await A.waitForSelector('text=Saved ✓', { timeout: T });
  await B.goto(BASE + '/cards'); await B.waitForSelector('text=Mia R >> visible=true', { timeout: T });
}, [A, B]);

await step('accessibility basics: skip link, visible focus ring, dialog focus trap + restore, reduced motion', async () => {
  await A.goto(BASE + '/'); await A.waitForSelector('text=Your journey'); await A.keyboard.press('Tab');
  if ((await A.evaluate(() => document.activeElement?.textContent?.trim())) !== 'Skip to main content') throw new Error('first Tab should reach the skip link');
  const ring = await A.evaluate(() => { const s = getComputedStyle(document.activeElement); return { w: s.outlineWidth, c: s.outlineColor }; });
  if (ring.w !== '3px' || ring.c !== 'rgb(43, 38, 35)') throw new Error('focus ring is ' + JSON.stringify(ring));
  if (!(await A.locator('h1').first().innerText())) throw new Error('home has no h1');
  const opener = A.locator('button[aria-label="Send feedback"]'); await opener.focus(); await A.keyboard.press('Enter'); await A.waitForSelector('[role=dialog]');
  if (!(await A.evaluate(() => !!document.activeElement?.closest('[role=dialog]')))) throw new Error('focus did not move into the dialog');
  for (let i = 0; i < 25; i++) { await A.keyboard.press('Tab'); if (!(await A.evaluate(() => !!document.activeElement?.closest('[role=dialog]')))) throw new Error('Tab escaped the dialog'); }
  await A.keyboard.press('Escape'); await A.waitForSelector('[role=dialog]', { state: 'detached' });
  if (!(await A.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Send feedback'))) throw new Error('focus not restored to the opener');
  await A.emulateMedia({ reducedMotion: 'reduce' }); const dur = await A.evaluate(() => getComputedStyle(document.querySelector('button')).transitionDuration);
  await A.emulateMedia({ reducedMotion: 'no-preference' }); if (parseFloat(dur) > 0.001) throw new Error('reduced motion ignored: ' + dur);
  await A.goto(BASE + '/'); await A.click('button:has-text("How it works")'); await A.waitForSelector('[role=dialog] h2:has-text("How Two-Gether works")'); await A.keyboard.press('Escape'); await A.waitForSelector('[role=dialog]', { state: 'detached' }); // the guide is a modal now
}, [A]);

await step('every page fits the window at phone, tablet and laptop sizes (no sideways scroll; wide pages fill the screen)', async () => {
  const ROUTES = ['/', '/cards', '/realizations', '/together', '/scrapbook', '/tracker', '/plan', '/learn', '/wrapped', '/vision-board', '/report', '/settings'];
  const problems = [];
  for (const [label, w, h] of [['phone', 390, 844], ['tablet', 768, 1024], ['laptop', 1440, 900]]) {
    await A.setViewportSize({ width: w, height: h });
    for (const r of ROUTES) {
      await A.goto(BASE + r); await A.waitForSelector('main', { timeout: T }); await wait(A, 900);
      const m = await A.evaluate(() => { const main = document.querySelector('main'); const mr = main.getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, left: mr.left, width: mr.width }; });
      if (m.sw > m.iw + 1) problems.push(`${label} ${r}: scrolls sideways (${m.sw} > ${m.iw})`);
      if (r === '/scrapbook') { // every photo says something readable: its caption (or its month), dark on light / light on dark, visible and inside the frame
        const bad = await A.evaluate(() => {
          const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
          const out = [];
          for (const btn of document.querySelectorAll('ul button[aria-label^="Open"]')) {
            const p = [...btn.querySelectorAll('p')].pop(), frame = btn.firstElementChild;
            if (!p || !p.textContent.trim()) { out.push(btn.getAttribute('aria-label') + ': no caption text'); continue; }
            const cs = getComputedStyle(p), bg = getComputedStyle(frame).backgroundColor, pr = p.getBoundingClientRect(), fr = frame.getBoundingClientRect();
            const [hi, lo] = [lum(cs.color), lum(bg)].sort((x, y) => y - x);
            if ((hi + 0.05) / (lo + 0.05) < 3 || pr.height < 8 || pr.bottom > fr.bottom + 2 || cs.visibility !== 'visible') out.push(`${p.textContent}: unreadable (contrast ${((hi + 0.05) / (lo + 0.05)).toFixed(1)}, h ${Math.round(pr.height)})`);
          }
          return out;
        });
        if (bad.length) problems.push(`${label} /scrapbook captions: ${bad.join('; ')}`);
      }
      const sidebar = w >= 768 ? 256 : 0;
      if (w >= 768 && !['/wrapped'].includes(r) && m.width < w - sidebar - 8) problems.push(`${label} ${r}: content is ${Math.round(m.width)}px wide, window leaves ${w - sidebar}px`);
      await A.screenshot({ path: `${OUT}/${label}${r === '/' ? '-home' : r.replace(/\//g, '-')}.png` });
    }
  }
  await A.setViewportSize({ width: 420, height: 900 });
  if (problems.length) throw new Error(problems.join(' | '));
}, [A]);

await step('non-dev cannot open /dev; developer dashboard shows anonymous data only', async () => {
  await A.goto(BASE + '/dev'); await wait(A, 1500); if (await A.locator('text=Developer dashboard').count()) throw new Error('regular user saw the dashboard');
  await signIn(C); await C.waitForSelector('text=Player 1, who are you?', { timeout: 45000 });
  const r = await fetch('http://127.0.0.1:8080/v1/projects/demo-two-gether/databases/(default)/documents/users', { headers: { Authorization: 'Bearer owner' } }).then((x) => x.json());
  const cDoc = r.documents.filter((d) => d.fields.ageGroup === undefined || d.fields.ageGroup.nullValue !== undefined).sort((x, y) => y.createTime.localeCompare(x.createTime))[0]; if (!cDoc) throw new Error('user C not found'); // newest user without an age group = C
  await fetch('http://127.0.0.1:8080/v1/' + cDoc.name + '?updateMask.fieldPaths=role', { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { role: { stringValue: 'developer' } } }) });
  await C.goto(BASE + '/dev'); await C.waitForSelector('h1:has-text("Developer dashboard")', { timeout: T });
  await C.click('button:has-text("Set up counters")'); await C.waitForSelector('text=Storage health', { timeout: T }); await C.waitForSelector('text=Cards are much clearer now', { timeout: T });
  const dash = await C.locator('main').innerText();
  for (const secret of ['Save for Japan', '120,000', '120000', '45000', 'note 0', 'airport sprint', 'we moved cities', 'Our first photo', 'slower, softer mornings', 'we grew by talking more', 'Learn to surf']) if (dash.includes(secret)) throw new Error('PRIVATE DATA visible on /dev: ' + secret);
  await C.click('button:has-text("Import them here")'); await C.waitForSelector('text=Tips CMS 16', { timeout: T });
  await C.fill('input[placeholder^="Shown to everyone"]', 'e2e banner hello'); await C.locator('input[placeholder^="Shown to everyone"]').blur(); await C.click('button:has-text("Banner off")');
  await A.goto(BASE); await A.waitForSelector('text=e2e banner hello', { timeout: T });
  C.once('dialog', (d) => d.accept()); await C.click('button:has-text("Maintenance off")'); await A.waitForSelector('text=Back soon', { timeout: T });
  C.once('dialog', (d) => d.accept()); await C.click('button:has-text("Maintenance ON")'); await A.waitForSelector('text=e2e banner hello', { timeout: T });
  await A.evaluate(() => { setTimeout(() => { throw new Error('e2e boom'); }, 10); }); await C.waitForSelector('text=e2e boom', { timeout: T });
}, [C, A]);

const real = (p) => p.errs.filter((e) => !/e2e boom/.test(e));
console.log('\nerrors A:', JSON.stringify(real(A)), '\nerrors B:', JSON.stringify(real(B)), '\nerrors C:', JSON.stringify(real(C)));
const failed = results.filter((r) => r[0] === 'FAIL').length + (real(A).length + real(B).length + real(C).length ? 1 : 0);
console.log(failed ? 'SOME FAILED' : 'ALL PASSED', `(screenshots in ${OUT})`);
await b.close(); process.exit(failed ? 1 : 0);
