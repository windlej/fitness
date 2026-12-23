// Drives the built app in Chrome the way she would use it. Needs `npm run build` first and Google Chrome installed.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type BrowserContext, type Page } from 'playwright-core';
import { preview } from 'vite';

const PORT = 4179;
const URL = `http://localhost:${PORT}/fitness/`;
const server = await preview({ preview: { port: PORT, strictPort: true } });
const profile = mkdtempSync(join(tmpdir(), 'fitness-e2e-'));
const open = (): Promise<BrowserContext> =>
  chromium.launchPersistentContext(profile, { channel: 'chrome', viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

let current: Page | null = null;
const problems: string[] = [];
const outside: string[] = [];
async function visit(ctx: BrowserContext, hash = ''): Promise<Page> {
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  current = page;
  // Fail fast: nothing in the app should take this long.
  page.setDefaultTimeout(6000);
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith(URL) && r.url().startsWith('http')) outside.push(r.url()); });
  await page.goto(URL + hash);
  return page;
}
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
const step = (text: string) => console.log(`  ok  ${text}`);
const saved = (page: Page) => page.evaluate(() => new Promise<any>((resolve) => {
  const r = indexedDB.open('fitness');
  r.onsuccess = () => {
    const tx = r.result.transaction(['kv', 'logs', 'overlays']);
    const active = tx.objectStore('kv').get('active'), logs = tx.objectStore('logs').getAll(), overlays = tx.objectStore('overlays').getAll();
    tx.oncomplete = () => { r.result.close(); resolve({ active: active.result, logs: logs.result, overlays: overlays.result }); };
  };
}));

try {
  let ctx = await open();
  let page = await visit(ctx);

  await button(page, 'Skip').click();
  await button(page, 'Start').waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  step('first run offers a short welcome, then Today is ready to start');

  // Airplane mode from here to the end of the session.
  await ctx.setOffline(true);
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
  step('opens with no connection');

  await page.getByRole('radio', { name: '8 minutes' }).click();
  await button(page, 'Start').click();
  await page.waitForURL(/#\/workout/);
  step('one tap on Start opens the workout');

  await button(page, /^Count a rep/).click();
  await button(page, /^Count a rep/).click();
  await button(page, 'Easier').click();
  await page.waitForTimeout(300);
  const before = (await saved(page)).active;
  assert.equal(before.items[0].repsDone, 2);
  assert.equal(before.items[0].level, 'easier');
  await ctx.close();

  ctx = await open();
  await ctx.setOffline(true);
  page = await visit(ctx);
  await button(page, 'Pick up where you left off').click();
  await button(page, 'Resume').first().waitFor();
  const after = (await saved(page)).active;
  assert.deepEqual({ ...after, paused: before.paused }, before);
  step('closing the browser mid-set resumes at the same rep, set and version');
  await button(page, 'Resume').first().click();

  // Finish set, skip rest, repeat.
  for (let i = 0; i < 60 && page.url().includes('/workout'); i++) {
    const act = page.locator('.player-actions .btn-main');
    const label = await act.textContent({ timeout: 2000 }).catch(() => null);
    if (label === null) break;
    if (label === 'Pause hold') { await page.waitForTimeout(500); continue; }
    await act.click();
    await page.waitForTimeout(60);
  }
  await page.waitForURL(/#\/finish/);
  await page.getByText('You showed up.').waitFor();
  await page.waitForTimeout(1600);
  await page.getByText('Just right', { exact: true }).click();
  await button(page, 'Save').click();
  await page.waitForTimeout(400);
  const one = await saved(page);
  assert.equal(one.logs.length, 1);
  assert.equal(one.logs[0].rating, 'right');
  assert.equal(one.active ?? null, null);
  step('a full session is finished and saved in airplane mode');

  // A stopped session offers no way to carry on.
  await page.goto(`${URL}#/today`);
  await button(page, 'Start').click();
  await button(page, 'Something doesn’t feel right').click();
  await button(page, 'Chest pain or pressure').click();
  await page.getByText('Stop and get emergency help').first().waitFor();
  assert.equal(await button(page, /Resume|Continue/).count(), 0);
  await button(page, /End|Stop|Finish/).first().click();
  await page.waitForTimeout(300);
  const two = await saved(page);
  assert.equal(two.logs.at(-1).status === 'stopped' || two.logs.some((l: any) => l.status === 'stopped'), true);
  step('an emergency symptom stops the session, with no way to continue');

  // Coach publishes while she has edits.
  await ctx.setOffline(false);
  const planFile = 'dist/data/plans/main.json';
  const original = readFileSync(planFile, 'utf8');
  const worker = readFileSync('dist/sw.js', 'utf8');
  try {
    const plan = JSON.parse(original);
    const session = plan.phases[0].sessions[0];
    const mine = session.items[1];
    await page.evaluate(([planId, sessionId, itemId]) => new Promise<void>((resolve) => {
      const r = indexedDB.open('fitness');
      r.onsuccess = () => {
        const tx = r.result.transaction('overlays', 'readwrite');
        tx.objectStore('overlays').put({ planId, sessions: { [sessionId]: { items: { [itemId]: { sets: 4 } }, added: [], order: null } }, moves: {} });
        tx.oncomplete = () => { r.result.close(); resolve(); };
      };
    }), [plan.id, session.id, mine.id]);
    plan.version += 1;
    plan.changeNote = 'A little more rest.';
    session.items[0].restSeconds += 15;
    writeFileSync(planFile, JSON.stringify(plan));
    // A deploy changes the file and its revision in the service worker.
    writeFileSync('dist/sw.js', worker.replace(/(url:"data\/plans\/main\.json",revision:")[^"]+/, '$1next').replace(/(revision:")[^"]+(",url:"data\/plans\/main\.json)/, '$1next$2'));
    assert.notEqual(readFileSync('dist/sw.js', 'utf8'), worker);
    await page.goto(`${URL}#/today`);
    await button(page, 'Start').click();
    await page.waitForTimeout(300);
    await page.reload(); // the browser looks for a new version here
    await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);
    await page.waitForTimeout(1500);
    assert.match(page.url(), /#\/workout/);
    assert.equal(await button(page, 'Update').count(), 0);
    step('an update stays quiet during a workout');
    await button(page, /^Close/).click();
    await button(page, 'Start fresh instead').click();
    await button(page, 'Update').click();
    await page.getByText('Your coach updated the plan').waitFor();
    await page.goto(`${URL}#/plan/${session.id}`);
    await page.getByText(/4 sets instead of/).waitFor();
    const three = await saved(page);
    assert.equal(three.logs.length, two.logs.length);
    step('a new plan version shows what changed and keeps her edits and history');
  } finally {
    writeFileSync(planFile, original);
    writeFileSync('dist/sw.js', worker);
  }

  for (const hash of ['plan', 'library', 'library/glute-bridge', 'progress', 'settings', 'coach', 'coach/exercises', 'coach/figures']) {
    await page.goto(`${URL}#/${hash}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.waitForTimeout(150);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(wide <= 0, `#/${hash} scrolls sideways by ${wide}px`);
  }
  step('every screen opens at 375px with no sideways scroll');

  assert.deepEqual(outside, [], 'requests to other sites');
  step('nothing was requested from another site');
  assert.deepEqual(problems.filter((p) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(p)), []);
  step('no console errors');
  await ctx.close();
  console.log('All good.');
} catch (error) {
  // Show what she would have seen.
  const page = current as Page | null;
  if (page) console.log(`Stopped at ${page.url()}\n${await page.locator('body').innerText().catch(() => '')}`);
  throw error;
} finally {
  await server.close();
}
