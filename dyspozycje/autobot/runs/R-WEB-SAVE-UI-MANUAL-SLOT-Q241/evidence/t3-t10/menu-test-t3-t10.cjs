'use strict';
// Operator #241 resume: production-menu save/load at turns 3 and 10.
// Browser is intentionally NOT started by authoring/preparation; run only after a slot is granted.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { resolveChromePath } = require('/workspace/The-Game/gra/tools/_chrome-path.cjs');
const OUTDIR = process.env.SBQ_OUT || '/workspace/work/savemenu-241/t3-t10';
const HTML = path.resolve(process.env.SBQ_HTML || '/dev/shm/savemenu-241/index.html');
const EXPECTED_SHA = process.env.SBQ_EXPECTED_SHA256 || '98c23918d14ab05b4eb5c3da903ef7c0a124a2817b76955e9b07f837e11c9d1e';
const START = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Normalny',
  mapSize: 'Maly', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: 4242,
  mapQualityLabel: 'Niska', mapQuality: 'low', renderQualityLabel: 'Niska', mapDetailQualityLabel: 'Niska',
  renderQuality: 'low', mapDetailQuality: 'low', civTypesCount: 3, cityStatesCount: 0,
  advanced: { barbariansLevel: 'normalny', cityLimitBase: 10 }, villageRewardsEnabled: true,
};
const result = { task: 241, scenario: 't3-save -> t6-dirty -> t3-load -> t10-save -> t11-dirty -> t10-load', steps: [], pageErrors: [], unexpected404: [] };
let reportPath;
function flush() { fs.writeFileSync(reportPath, JSON.stringify(result, null, 2) + '\n'); }
function fail(msg) { throw new Error(msg); }

async function closeWelcomeCards(page) {
  const root = page.locator('#civ-welcome-screen-root');
  for (let i = 0; i < 30 && await root.count(); i++) {
    result.steps.push({ step: 'dismiss first-contact screen', index: i + 1, label: await root.getAttribute('aria-label') }); flush();
    const btn = root.locator('button[data-cww="close"]');
    if (!(await btn.count())) fail('welcome screen missing Close button');
    await btn.click({ force: true, timeout: 30000 });
    await page.waitForTimeout(150);
  }
  if (await root.count()) fail('first-contact screens did not drain after 30 close clicks');
}
async function gameState(page) {
  return page.evaluate(() => {
    const era = window.__eraTestDebug;
    const nns = window.__nnsMeasureDebug;
    if (!era || !nns) throw new Error('missing era/NNS test hooks');
    const w = era.getWorldState();
    return { turn: w.turn, cities: w.citiesLen, units: w.unitsLen, playerCities: nns.playerCities(), awaitingFirstCity: nns.awaitingFirstCity() };
  });
}
async function advanceTo(page, target) {
  while ((await gameState(page)).turn < target) {
    await closeWelcomeCards(page);
    const before = await gameState(page);
    const gate = await page.evaluate(() => {
      const d = window.__aiTradeWiringTestDebug;
      if (!d || !d.nnsGateBlocked()) return { blocked: false };
      d.grantPlayerGold(2000); d.grantPlayerFood(2000);
      return { blocked: true, goldAdded: 2000, foodAdded: 2000 };
    });
    if (gate.blocked) result.steps.push({ step: 'NNS test setup before end turn', before, ...gate });
    const can = await page.evaluate(() => window.__nnsMeasureDebug.canEnd());
    if (!can) fail(`cannot end turn ${before.turn}; gate/setup must be diagnosed, not bypassed`);
    await page.evaluate(() => window.__nnsMeasureDebug.endTurn());
    await page.waitForFunction((from) => {
      const d = window.__eraTestDebug;
      return !!d && !d.isEndTurnInProgress() && d.getWorldState().turn > from;
    }, before.turn, { timeout: 360000, polling: 300 });
    const after = await gameState(page);
    result.steps.push({ step: 'real engine end turn', before: before.turn, after }); flush();
    if (after.turn > target) fail(`end-turn advanced past requested fixture ${target}: now ${after.turn}`);
    await closeWelcomeCards(page);
  }
}
async function openPauseMenu(page) {
  await closeWelcomeCards(page);
  const menu = page.locator('button[data-act="menu"]');
  if (!(await menu.count())) fail('production MENU button missing');
  await menu.click();
  await page.locator('[role="dialog"][aria-label="Menu gry"]').waitFor({ state: 'visible', timeout: 15000 });
}
async function saveViaMenu(page, label) {
  await openPauseMenu(page);
  await page.locator('button[data-act="save"]').click();
  const dlg = page.locator('[role="dialog"][aria-label="Zapisz grę"]');
  await dlg.waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('#civ-sl-name').fill(label);
  await dlg.getByRole('button', { name: 'Zapisz', exact: true }).click();
  await page.waitForFunction((name) => (document.getElementById('civ-hint-toast')?.innerText || '').includes(`Gra zapisana: «${name}»`), label, { timeout: 30000 });
  const toast = await page.locator('#civ-hint-toast').innerText();
  result.steps.push({ step: 'production menu save', label, savedAt: await gameState(page), toast }); flush();
  await page.screenshot({ path: path.join(OUTDIR, `save-${label.replaceAll(' ', '-')}.png`) });
  const resume = page.locator('[role="dialog"][aria-label="Menu gry"] button[data-act="resume"]');
  if (await resume.count()) await resume.click();
}
async function loadViaMenu(page, label, expectedState) {
  await openPauseMenu(page);
  const load = page.locator('button[data-act="load"]');
  await page.waitForFunction(() => { const b = document.querySelector('button[data-act="load"]'); return !!b && !b.disabled; }, null, { timeout: 30000 });
  await load.click();
  const dlg = page.locator('[role="dialog"][aria-label="Wczytaj grę"]');
  await dlg.waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForFunction((name) => [...document.querySelectorAll('.civ-sl-row')].some(x => x.innerText.includes(name)), label, { timeout: 30000 });
  const rows = await page.locator('.civ-sl-row').evaluateAll(es => es.map(e => e.innerText));
  const target = page.locator('.civ-sl-row').filter({ hasText: label });
  await target.click();
  await dlg.getByRole('button', { name: /Wczytaj/ }).click();
  await page.waitForFunction((name) => (document.getElementById('civ-hint-toast')?.innerText || '').includes(`Wczytano: «${name}»`), label, { timeout: 120000 });
  await page.waitForFunction((t) => {
    const d = window.__eraTestDebug; return !!d && !d.isEndTurnInProgress() && d.getWorldState().turn === t;
  }, expectedState.turn, { timeout: 120000, polling: 250 });
  const after = await gameState(page);
  assert.deepEqual(after, expectedState, `${label}: loaded state matches fixture`);
  result.steps.push({ step: 'production menu load', label, listedRows: rows, expectedState, actualState: after, toast: await page.locator('#civ-hint-toast').innerText() }); flush();
  await page.screenshot({ path: path.join(OUTDIR, `loaded-${label.replaceAll(' ', '-')}.png`) });
}
async function main() {
  fs.mkdirSync(OUTDIR, { recursive: true }); reportPath = path.join(OUTDIR, 'result.json');
  if (!fs.existsSync(HTML)) fail(`missing pinned release bundle: ${HTML}`);
  const sha = crypto.createHash('sha256').update(fs.readFileSync(HTML)).digest('hex');
  if (sha !== EXPECTED_SHA) fail(`release SHA mismatch: got ${sha}, expected ${EXPECTED_SHA}`);
  result.release = { html: HTML, sha256: sha, label: process.env.SBQ_RELEASE || 'FALA947' }; flush();

  const server = http.createServer((req, res) => {
    if (req.url?.split('?')[0] === '/' || req.url?.split('?')[0] === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      fs.createReadStream(HTML).pipe(res);
    } else { res.writeHead(404); res.end('not found'); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  let browser; let testPage;
  try {
    browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage(); testPage = page;
    page.on('pageerror', e => { result.pageErrors.push(e.message); flush(); });
    page.on('response', r => { if (r.status() === 404 && !/audio-pack-[123]\.js$/.test(r.url())) result.unexpected404.push(r.url()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?civTest=1`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__settingsLive && !!window.__nnsMeasureDebug && !!window.__eraTestDebug, null, { timeout: 120000 });
    result.steps.push({ step: 'pinned release and hooks loaded' }); flush();
    await page.evaluate(p => window.__settingsLive.startNewGame(p), START);
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === true, null, { timeout: 600000, polling: 500 });
    await page.waitForFunction(() => !document.body.innerText.includes('Tworzenie świata'), null, { timeout: 600000, polling: 1000 });
    const founded = await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity());
    assert.equal(founded, true, 'found first human city');
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === false, null, { timeout: 30000 });
    await page.screenshot({ path: path.join(OUTDIR, '00-capital-before-progression.png') });
    await closeWelcomeCards(page);
    result.steps.push({ step: 'capital founded', state: await gameState(page) }); flush();

    // Reach T3, save by menu, continue to T6, then load the saved T3 slot via menu.
    await advanceTo(page, 3);
    const state3 = await gameState(page);
    await saveViaMenu(page, 'Q241 tura 3');
    await advanceTo(page, 6);
    await loadViaMenu(page, 'Q241 tura 3', state3);

    // Continue the restored game to T10, save by menu, dirty one more turn, then load T10 via menu.
    await advanceTo(page, 10);
    const state10 = await gameState(page);
    await saveViaMenu(page, 'Q241 tura 10');
    await advanceTo(page, 11);
    await loadViaMenu(page, 'Q241 tura 10', state10);

    assert.deepEqual(result.pageErrors, [], 'no browser page errors');
    assert.deepEqual(result.unexpected404, [], 'no unexpected static asset 404s');
    result.outcome = 'PASS'; result.finishedAt = new Date().toISOString(); flush();
  } catch (e) {
    if (testPage) { try { await testPage.screenshot({ path: path.join(OUTDIR, 'failure.png'), timeout: 15000 }); } catch {} }
    result.outcome = 'FAIL'; result.failure = String(e?.stack || e); result.finishedAt = new Date().toISOString(); flush(); throw e;
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(e => { console.error(result.failure || e.stack || e); process.exitCode = 1; });
