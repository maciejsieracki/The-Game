'use strict';
// Operator #241 resume: production-menu save/load at turns 16, 20, 25 and 30.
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
const result = { task: 241, scenario: 'T16/T20/T25/T30 menu save, dirty by one real turn, then load', steps: [], pageErrors: [], unexpected404: [] };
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
async function resolveAiOffersViaPlayerUi(page, turn) {
  const resolved = [];
  for (let attempt = 0; attempt < 8; attempt++) {
    const diplomacyCards = page.locator('.civ-side-panel .sp-event.sp-blocking').filter({ hasText: 'Dyplomacja:' });
    const countBefore = await diplomacyCards.count();
    if (!countBefore) break;
    const diplomacyCard = diplomacyCards.first();
    const diplomacyText = (await diplomacyCard.innerText()).replace(/\s+/g, ' ').trim().slice(0, 300);

    // Open the actual blocking side-panel event as a player would. Its normal click handler
    // routes the selected negotiation to Diplomacy Audience.
    await diplomacyCard.click();
    const audience = page.locator('.civ-diplo-aud');
    await audience.waitFor({ state: 'visible', timeout: 10000 });
    const offerCards = page.locator('.civ-diplo-aud .da-negot[data-negot-id]');
    const offerCount = await offerCards.count();
    if (!offerCount) fail(`Diplomacy Audience opened from ${diplomacyText}, but has no rendered negotiation card`);
    const offerSummaries = await offerCards.evaluateAll(rows => rows.map(row => ({
      id: row.getAttribute('data-negot-id'), text: (row.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 300),
    })));
    const packageReject = audience.locator('button[data-negot-act="reject-package"]');
    let reject = packageReject.first();
    let action = 'reject-package';
    if (!(await reject.count())) {
      reject = offerCards.first().locator('button[data-negot-act="reject"]');
      action = 'reject';
    }
    if (!(await reject.count())) fail(`Diplomacy Audience has no player-facing reject action for its rendered offer(s): ${JSON.stringify(offerSummaries)}`);
    if (!(await reject.isEnabled())) fail(`player-facing reject action is disabled for rendered offer(s): ${JSON.stringify(offerSummaries)}`);
    const offerId = offerSummaries[0].id;
    await reject.click();
    await page.waitForFunction(({ ids, count }) => {
      const rows = [...document.querySelectorAll('.civ-diplo-aud .da-negot[data-negot-id]')];
      return rows.length < count || ids.every(id => !rows.some(row => row.getAttribute('data-negot-id') === id));
    }, { ids: offerSummaries.map(o => o.id), count: offerCount }, { timeout: 15000, polling: 150 });
    const decision = { diplomacyText, offerId, offers: offerSummaries, action, via: 'visible Diplomacy Audience reject button' };
    resolved.push(decision);
    result.steps.push({ step: 'resolve AI offer through player-facing UI', turn, ...decision }); flush();
    const back = page.locator('.civ-diplo-aud .civ-diplo-aud-back');
    if (await back.count()) await back.click();
    await page.waitForFunction((previous) => {
      return document.querySelectorAll('.civ-side-panel .sp-event.sp-blocking').length <= previous;
    }, countBefore, { timeout: 10000, polling: 150 });
  }
  return resolved;
}
async function advanceTo(page, target) {
  while ((await gameState(page)).turn < target) {
    await page.evaluate(() => window.__nnsMeasureDebug.setFast(true));
    await closeWelcomeCards(page);
    const before = await gameState(page);
    const gate = await page.evaluate(() => {
      const d = window.__aiTradeWiringTestDebug;
      if (!d || !d.nnsGateBlocked()) return { blocked: false };
      d.grantPlayerGold(2000);
      return { blocked: true, goldAdded: 2000 };
    });
    if (gate.blocked) result.steps.push({ step: 'NNS test setup before end turn', before, ...gate });
    const canBefore = await page.evaluate(() => window.__nnsMeasureDebug.canEnd());
    if (!canBefore) await resolveAiOffersViaPlayerUi(page, before.turn);
    const pre = await page.evaluate(() => ({
      can: window.__nnsMeasureDebug.canEnd(),
      diplomacyCards: [...document.querySelectorAll('.civ-side-panel .sp-event.sp-blocking')]
        .map(e => (e.innerText || '').replace(/\s+/g, ' ').trim()),
      battle: window.__aiTradeWiringTestDebug?.battleState?.() ?? null,
    }));
    if (!pre.can) fail(`cannot end turn ${before.turn}: ${JSON.stringify(pre)}`);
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
  await page.evaluate(() => window.__nnsMeasureDebug.setFast(false));
  await page.waitForFunction(() => !!window.__eraTestDebug && !window.__eraTestDebug.isEndTurnInProgress(), null, { timeout: 30000 });
  await closeWelcomeCards(page);
  const menu = page.locator('button[data-act="menu"]');
  const dialog = page.locator('[role="dialog"][aria-label="Menu gry"]');
  if (!(await menu.count())) fail('production MENU button missing');
  for (let attempt = 0; attempt < 2; attempt++) {
    if (await dialog.isVisible()) return;
    await menu.waitFor({ state: 'visible', timeout: 10000 });
    if (!(await menu.isEnabled())) fail('production MENU button is disabled');
    await menu.click();
    try {
      await dialog.waitFor({ state: 'visible', timeout: 8000 });
      return;
    } catch (error) {
      if (attempt === 1) {
        result.pauseMenuFailure = await page.evaluate(() => ({
          turn: window.__eraTestDebug?.getWorldState?.().turn ?? null,
          menuButtonCount: document.querySelectorAll('button[data-act="menu"]').length,
          menuButtonDisabled: document.querySelector('button[data-act="menu"]')?.disabled ?? null,
          visibleDialogs: [...document.querySelectorAll('[role="dialog"]')].filter(e => e.offsetParent !== null).map(e => e.getAttribute('aria-label')),
          toast: document.getElementById('civ-hint-toast')?.innerText || '',
        }));
        flush();
        throw error;
      }
      await page.waitForTimeout(500);
    }
  }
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
  try {
    await dlg.waitFor({ state: 'visible', timeout: 45000 });
  } catch (error) {
    result.loadDialogFailure = await page.evaluate(() => ({
      toast: document.getElementById('civ-hint-toast')?.innerText || '',
      dialogs: [...document.querySelectorAll('[role="dialog"]')].map(e => ({ label: e.getAttribute('aria-label'), text: (e.innerText || '').slice(0, 300) })),
      saveRows: [...document.querySelectorAll('.civ-sl-row')].map(e => (e.innerText || '').slice(0, 300)),
      loadButtonDisabled: document.querySelector('button[data-act="load"]')?.disabled ?? null,
      worldTurn: window.__eraTestDebug?.getWorldState?.().turn ?? null,
    }));
    flush();
    throw error;
  }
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
    page.on('console', m => { if (m.text().includes('[EndTurn] blocked:')) { (result.endTurnWarnings ||= []).push(m.text()); flush(); } });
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

    for (const target of [16, 20, 25, 30]) {
      await advanceTo(page, target);
      const expected = await gameState(page);
      const label = `Q241 tura ${target}`;
      await saveViaMenu(page, label);
      await advanceTo(page, target + 1);
      await loadViaMenu(page, label, expected);
    }
    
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
