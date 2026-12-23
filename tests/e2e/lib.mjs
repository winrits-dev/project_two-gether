// Shared helpers for the end-to-end scripts. Needs: `npm run emulators` and `npm run dev` running, and a Chromium from Playwright's cache.
import { chromium } from 'playwright-core';
import { readdirSync, existsSync, mkdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

export const BASE = process.env.BASE ?? 'http://localhost:5173';
export const OUT = process.env.OUT ?? join(tmpdir(), 'two-gether-e2e');
mkdirSync(OUT, { recursive: true });

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const root = join(homedir(), 'Library/Caches/ms-playwright');
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root).sort().reverse()) for (const sub of readdirSync(join(root, d))) { const p = join(root, d, sub, 'chrome-headless-shell'); if (existsSync(p)) return p; }
}
export const launch = () => chromium.launch({ executablePath: findChrome() });

export async function newUser(browser, label, viewport = { width: 420, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.label = label; page.ctx = ctx; page.errs = [];
  page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|ERR_INTERNET|net::/.test(m.text())) page.errs.push('console: ' + m.text().slice(0, 200)); });
  return page;
}
export async function signIn(page) {
  await page.goto(BASE);
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.click('text=Continue with Google')]);
  await popup.waitForLoadState();
  await popup.click('text=Add new account'); await popup.click('text=Auto-generate user information'); await popup.click('text=Sign in with Google.com');
}
export const shot = (page, name) => page.screenshot({ path: join(OUT, `${name}.png`) });
export const clearEmulators = async () => {
  await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-two-gether/databases/(default)/documents', { method: 'DELETE' });
  await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-two-gether/accounts', { method: 'DELETE' });
};
/** Read straight from the Firestore emulator (bypasses rules), to check what really reached the server. */
export const serverDump = async (collectionId) => {
  const r = await fetch('http://127.0.0.1:8080/v1/projects/demo-two-gether/databases/(default)/documents:runQuery', { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId, allDescendants: true }] } }) });
  return JSON.stringify(await r.json());
};
