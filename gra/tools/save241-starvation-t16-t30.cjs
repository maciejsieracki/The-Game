'use strict';
// R-WEB-SAVE241-STARVATION-T16-T30-Q1 (Operator, runda 1/5): zapis/wczytanie przez widoczne menu
// w turach 16/20/25/30 przy GLODUJACYM panstwie (zapas wyczerpany, armia wieksza niz zapas).
// Scenariusz: Rzymianie, male Kontynenty, seed 4242, poziom maksymalny (Trudny, koszty jednostek
// Wysoki, kultura trudna, dyplomacja trudna, barbarzyncy trudny, rzeki tier High, civTypes 14).
// Hak testowy NIE jest tylko do odczytu. Zmienia stan gry przez: setPlayerGranary(0) i spawnAiUnits(0,N)
// na starcie (inscenizacja glodu), grantPlayerGold(2000) przy bramce samego skarbca (7 razy w biegu,
// zapisane w result.steps jako 'GOLD-ONLY gate cleared by hook'), oraz skrot tur (endTurn) i start gry.
// Zywnosc NIE jest odblokowywana hakiem: bramka spichlerza konczy bieg bledem gry.
// Porownywane pola stanu: turn, cities, units, playerCities, awaitingFirstCity, granary, treasury, humanUnits.
// NIE ZMIERZONO: ludnosc miast i zdrowie jednostek (brak haka odczytu w __nnsMeasureDebug).
// Punkt T16 jest checkpointem PRZED pierwszym komunikatem glodu (komunikat od tury 17); glod realny: T20/T25/T30.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const OUTDIR = process.env.SBQ_OUT || '/tmp/save241-op-out';
const HTML = path.resolve(process.env.SBQ_HTML || '/tmp/save241-op/index.html');
const ARMY = Number(process.env.SBQ_ARMY ?? 40);
const START = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Maly', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: 4242,
  mapQualityLabel: 'Niska', mapQuality: 'low', renderQualityLabel: 'Niska', mapDetailQualityLabel: 'Niska',
  renderQuality: 'low', mapDetailQuality: 'low', civTypesCount: 14, cityStatesCount: 0,
  worldDensity: { resources: 'medium', rivers: 'high', desert: 'medium', forest: 'medium', relief: 'medium' },
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', cityLimitBase: 10, kosztJednostekPace: 'wysoki',
    kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny', diplomacyWarLevel: 'trudna',
  },
  kosztJednostekPace: 'wysoki', villageRewardsEnabled: true,
};
const result = {
  task: 'R-WEB-SAVE241-STARVATION-T16-T30-Q1', scenario: 'T16/T20/T25/T30 menu save at starving state, then load',
  start: START, army: ARMY, steps: [], checkpoints: [], pageErrors: [], unexpected404: [], hungerTexts: [], endTurnWarnings: [],
};
let reportPath;
function flush() { fs.writeFileSync(reportPath, JSON.stringify(result, null, 2) + '\n'); }
function fail(msg) { throw new Error(msg); }

async function closeWelcomeCards(page) {
  const root = page.locator('#civ-welcome-screen-root');
  for (let i = 0; i < 30 && await root.count(); i++) {
    const btn = root.locator('button[data-cww="close"]');
    if (!(await btn.count())) fail('welcome screen missing Close button');
    await btn.click({ force: true, timeout: 30000 });
    await page.waitForTimeout(150);
  }
  if (await root.count()) fail('first-contact screens did not drain');
}
async function gameState(page) {
  return page.evaluate(() => {
    const era = window.__eraTestDebug;
    const nns = window.__nnsMeasureDebug;
    if (!era || !nns) throw new Error('missing era/NNS test hooks');
    const w = era.getWorldState();
    const gi = nns.gateInfo();
    return { turn: w.turn, cities: w.citiesLen, units: w.unitsLen, playerCities: nns.playerCities(), awaitingFirstCity: nns.awaitingFirstCity(), granary: gi.granary, treasury: gi.treasury, humanUnits: nns.unitCount(0) };
  });
}
// Odczyt widocznego stanu zywnosci/ludnosci/zdrowia z tekstu UI (NIE ZMIERZONO bezposrednio: brak haka odczytu zapasu gracza).
async function visibleStateProbe(page) {
  return page.evaluate(() => {
    const txt = (document.body.innerText || '').replace(/\s+/g, ' ');
    const lines = txt.split(/(?<=[.!?])\s+|\n/).map(s => s.trim()).filter(Boolean);
    const hunger = lines.filter(s => /głod|Głod|głodu|Głodu|zapas|Zapas|żywno|Żywno|Wyżyw|wyżyw/.test(s)).slice(0, 6).map(s => s.slice(0, 200));
    const toast = document.getElementById('civ-hint-toast')?.innerText || '';
    return { hunger, toast: toast.slice(0, 300) };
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
    await diplomacyCard.click();
    const audience = page.locator('.civ-diplo-aud');
    try { await audience.waitFor({ state: 'visible', timeout: 4000 }); } catch {
      const act = diplomacyCard.locator('.sp-action-btn').first();
      if (await act.count()) await act.click();
      await audience.waitFor({ state: 'visible', timeout: 10000 });
    }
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
    if (!(await reject.count())) fail(`Diplomacy Audience has no reject action: ${JSON.stringify(offerSummaries)}`);
    if (!(await reject.isEnabled())) fail(`reject action disabled: ${JSON.stringify(offerSummaries)}`);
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
// Decyzja "Produkcja: <miasto> - kolejka pusta": realnie klikana w UI — klik w hex miasta, wybor MIASTO (klawisz 1),
// pierwszy przycisk "Buduj" dostepny w panelu miasta. Zadnych zmian stanu poza ta decyzja gracza.
async function resolveProductionGate(page, turn) {
  const card = page.locator('.civ-side-panel .sp-event.sp-blocking').filter({ hasText: 'Produkcja:' });
  if (!(await card.count())) return null;
  const text = (await card.first().innerText()).replace(/\s+/g, ' ').trim().slice(0, 200);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.mouse.click(700, 396);
  await page.waitForTimeout(1200);
  await page.keyboard.press('1');
  await page.locator('.bld-compact-row').first().waitFor({ state: 'visible', timeout: 10000 });
  const buildBtn = page.locator('.bld-compact-row button.can-build').filter({ hasText: 'Buduj' }).first();
  if (!(await buildBtn.count())) fail(`brak dostepnego budynku w panelu miasta przy turze ${turn}`);
  const row = await buildBtn.evaluate(b => (b.closest('.bld-compact-row')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 120));
  await buildBtn.click();
  await page.waitForTimeout(800);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  const decision = { turn, gate: text, chosenRow: row, via: 'city panel Buduj (can-build), real UI' };
  result.steps.push({ step: 'resolve production gate through player UI', ...decision }); flush();
  return decision;
}
// Okno "Wynik bitwy" czeka na klik gracza "KONTYNUUJ" (prawdziwy przycisk); zamykamy je przed dalszymi krokami.
async function dismissBattleSummary(page) {
  // Przycisk KONTYNUUJ jest elementem bez stalej roli (nie zawsze <button>): szukamy najglebszego elementu z ta etykieta
  // i klikamy PRAWDZIWYM kursorem w jego srodek (page.mouse), jak gracz.
  const box = await page.evaluate(() => {
    const els = [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && /^kontynuuj$/i.test((e.textContent || '').trim()) && e.getBoundingClientRect().height > 0);
    const el = els[0]?.closest('button, [role="button"], div') || els[0];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, tag: el.tagName };
  });
  if (!box) return;
  await page.mouse.click(box.x, box.y);
  await page.waitForTimeout(600);
  result.steps.push({ step: 'battle summary dismissed via KONTYNUUJ (real mouse click)', box }); flush();
}
// Bitwa przed koncem tury (preBattleOpen, np. atak barbarzyncow na miasto): decyzja gracza w oknie bitwy
// przez przycisk AUTO (automatyczne rozstrzygniecie, ta sama sciezka co klik gracza). Bez hakow stanu.
async function resolveBattleViaUi(page, turn) {
  const open = await page.evaluate(() => !!window.__aiTradeWiringTestDebug?.battleState?.()?.preBattleOpen);
  if (!open) return null;
  const bar = page.locator('button', { hasText: 'WYCOFAJ' }).first().locator('xpath=..');
  await bar.locator('button', { hasText: 'AUTO' }).first().waitFor({ state: 'visible', timeout: 10000 });
  const text = await page.evaluate(() => (document.body.innerText || '').match(/Broni się:[^\n]{0,120}/)?.[0] || '');
  await bar.locator('button', { hasText: 'AUTO' }).first().click();
  await page.waitForFunction(() => !window.__aiTradeWiringTestDebug?.battleState?.()?.preBattleOpen, null, { timeout: 180000, polling: 300 });
  await dismissBattleSummary(page);
  const decision = { turn, battleWindow: text, action: 'AUTO', via: 'visible battle window AUTO button (real UI)' };
  result.steps.push({ step: 'resolve pre-battle through player UI', ...decision }); flush();
  return decision;
}
async function advanceTo(page, target) {
  while ((await gameState(page)).turn < target) {
    await page.evaluate(() => window.__nnsMeasureDebug.setFast(true));
    await closeWelcomeCards(page);
    const before = await gameState(page);
    const canBefore = await page.evaluate(() => window.__nnsMeasureDebug.canEnd());
    if (!canBefore) await resolveAiOffersViaPlayerUi(page, before.turn);
    if (!(await page.evaluate(() => window.__nnsMeasureDebug.canEnd()))) await resolveProductionGate(page, before.turn);
    if (!(await page.evaluate(() => window.__nnsMeasureDebug.canEnd()))) await resolveBattleViaUi(page, before.turn);
    const pre = await page.evaluate(() => ({
      can: window.__nnsMeasureDebug.canEnd(),
      nnsGateBlocked: window.__aiTradeWiringTestDebug ? window.__aiTradeWiringTestDebug.nnsGateBlocked() : null,
      diplomacyCards: [...document.querySelectorAll('.civ-side-panel .sp-event.sp-blocking')]
        .map(e => (e.innerText || '').replace(/\s+/g, ' ').trim()),
    }));
    if (!pre.can) {
      pre.gateInfo = await page.evaluate(() => window.__nnsMeasureDebug.gateInfo());
      pre.ui = await page.evaluate(() => ({
        endTurnTitle: document.querySelector('button.end-turn')?.getAttribute('title') || '',
        endTurnText: document.querySelector('button.end-turn')?.innerText || '',
        wykonaj: [...document.querySelectorAll('button')].filter(b => /WYKONAJ/i.test(b.innerText || '')).map(b => (b.innerText || '').replace(/\s+/g, ' ') + ' disabled=' + b.disabled),
        blocking: [...document.querySelectorAll('.sp-blocking')].map(e => (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 160)),
        toast: document.getElementById('civ-hint-toast')?.innerText || '',
      }));
      pre.battle = await page.evaluate(() => window.__aiTradeWiringTestDebug?.battleState?.() ?? null);
      pre.visibleButtons = await page.evaluate(() => [...document.querySelectorAll('button, [role="button"]')].filter(b => b.offsetParent !== null && (b.innerText || '').trim()).map(b => (b.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 50)).slice(0, 60));
      await page.screenshot({ path: path.join(OUTDIR, `probe-block-${before.turn}.png`) });
      result.gateAtBlock = { turn: before.turn, ...pre }; flush();
    }
    if (!pre.can && pre.gateInfo?.gate?.zasob === 'spichlerz') fail(`BLAD GRY: koniec tury zablokowany ZYWNOSCIA przy turze ${before.turn}: ${JSON.stringify(pre.gateInfo.gate)}`);
    if (!pre.can && pre.gateInfo?.gate?.zasob === 'skarbiec' && pre.nnsGateBlocked) {
      const granted = await page.evaluate(() => { window.__aiTradeWiringTestDebug.grantPlayerGold(2000); return 2000; });
      result.steps.push({ step: 'GOLD-ONLY gate cleared by hook grantPlayerGold (boundary: not food)', turn: before.turn, granted, gate: pre.gateInfo.gate.komunikat.slice(0, 200) }); flush();
      pre.can = await page.evaluate(() => window.__nnsMeasureDebug.canEnd());
      pre.goldGrantedTo = granted;
    }
    if (!pre.can) fail(`BLAD GRY? koniec tury zablokowany przy turze ${before.turn}: ${JSON.stringify(pre)}`);
    await page.evaluate(() => window.__nnsMeasureDebug.endTurn());
    await page.waitForFunction((from) => {
      const d = window.__eraTestDebug;
      return !!d && !d.isEndTurnInProgress() && d.getWorldState().turn > from;
    }, before.turn, { timeout: 360000, polling: 300 });
    const after = await gameState(page);
    const probe = await visibleStateProbe(page);
    result.hungerTexts.push({ turn: after.turn, hunger: probe.hunger, toast: probe.toast }); flush();
    result.steps.push({ step: 'real engine end turn', before: before.turn, after, nnsGateBlockedBefore: pre.nnsGateBlocked }); flush();
    if (after.turn > target) fail(`end-turn advanced past requested fixture ${target}: now ${after.turn}`);
    await page.waitForTimeout(800);
    await dismissBattleSummary(page);
    await closeWelcomeCards(page);
  }
}
async function openPauseMenu(page) {
  await resolveBattleViaUi(page, 'pause-menu');
  for (let i = 0; i < 30; i++) {
    await dismissBattleSummary(page);
    const pending = await page.evaluate(() => [...document.querySelectorAll('body *')].some(e => e.children.length === 0 && /^kontynuuj$/i.test((e.textContent || '').trim()) && e.getBoundingClientRect().height > 0));
    if (!pending) break;
    await page.waitForTimeout(500);
  }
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
      if (attempt === 1) throw error;
      await page.waitForTimeout(500);
    }
  }
}
async function saveViaMenu(page, label) {
  await openPauseMenu(page);
  await page.locator('[role="dialog"][aria-label="Menu gry"] button[data-act="save"]').click();
  const dlg = page.locator('[role="dialog"][aria-label="Zapisz grę"]');
  await dlg.waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('#civ-sl-name').fill(label);
  await dlg.getByRole('button', { name: 'Zapisz', exact: true }).click();
  await page.waitForFunction((name) => (document.getElementById('civ-hint-toast')?.innerText || '').includes(`Gra zapisana: «${name}»`), label, { timeout: 30000 });
  const toast = await page.locator('#civ-hint-toast').innerText();
  const savedAt = await gameState(page);
  result.steps.push({ step: 'production menu save', label, savedAt, toast }); flush();
  await page.screenshot({ path: path.join(OUTDIR, `save-${label.replaceAll(' ', '-')}.png`) });
  const resume = page.locator('[role="dialog"][aria-label="Menu gry"] button[data-act="resume"]');
  if (await resume.count()) await resume.click();
  return savedAt;
}
async function loadViaMenu(page, label, expectedState) {
  await openPauseMenu(page);
  const load = page.locator('[role="dialog"][aria-label="Menu gry"] button[data-act="load"]');
  await page.waitForFunction(() => { const b = document.querySelector('button[data-act="load"]'); return !!b && !b.disabled; }, null, { timeout: 30000 });
  await load.click();
  const dlg = page.locator('[role="dialog"][aria-label="Wczytaj grę"]');
  await dlg.waitFor({ state: 'visible', timeout: 45000 });
  await page.waitForFunction((name) => [...document.querySelectorAll('.civ-sl-row')].some(x => x.innerText.includes(name)), label, { timeout: 30000 });
  const rows = await page.locator('.civ-sl-row').evaluateAll(es => es.map(e => e.innerText));
  await page.locator('.civ-sl-row').filter({ hasText: label }).click();
  await dlg.getByRole('button', { name: /Wczytaj/ }).click();
  await page.waitForFunction((name) => (document.getElementById('civ-hint-toast')?.innerText || '').includes(`Wczytano: «${name}»`), label, { timeout: 120000 });
  await page.waitForFunction((t) => {
    const d = window.__eraTestDebug; return !!d && !d.isEndTurnInProgress() && d.getWorldState().turn === t;
  }, expectedState.turn, { timeout: 120000, polling: 250 });
  const after = await gameState(page);
  const probe = await visibleStateProbe(page);
  const equal = JSON.stringify(after) === JSON.stringify(expectedState);
  result.steps.push({ step: 'production menu load', label, listedRows: rows, expectedState, actualState: after, equal, hunger: probe.hunger, toast: probe.toast }); flush();
  await page.screenshot({ path: path.join(OUTDIR, `loaded-${label.replaceAll(' ', '-')}.png`) });
  return { equal, after };
}
async function main() {
  fs.mkdirSync(OUTDIR, { recursive: true }); reportPath = path.join(OUTDIR, 'result.json');
  if (!fs.existsSync(HTML)) fail(`missing bundle: ${HTML}`);
  const sha = crypto.createHash('sha256').update(fs.readFileSync(HTML)).digest('hex');
  result.release = { html: HTML, sha256: sha }; flush();

  const server = http.createServer((req, res) => {
    const p = req.url?.split('?')[0];
    if (p === '/' || p === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      fs.createReadStream(HTML).pipe(res);
    } else { res.writeHead(404); res.end('not found'); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  let browser; let testPage;
  try {
    browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run', '--disable-domain-reliability'] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage(); testPage = page;
    page.on('console', m => { if (m.text().includes('[EndTurn] blocked:')) { result.endTurnWarnings.push(m.text()); flush(); } });
    page.on('pageerror', e => { result.pageErrors.push(e.message); flush(); });
    page.on('response', r => { if (r.status() === 404 && !/audio-pack-[123]\.js$/.test(r.url())) result.unexpected404.push(r.url()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?civTest=1`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__settingsLive && !!window.__nnsMeasureDebug && !!window.__eraTestDebug, null, { timeout: 120000 });
    await page.evaluate(p => window.__settingsLive.startNewGame(p), START);
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === true, null, { timeout: 600000, polling: 500 });
    await page.waitForFunction(() => !document.body.innerText.includes('Tworzenie świata'), null, { timeout: 600000, polling: 1000 });
    const founded = await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity());
    assert.equal(founded, true, 'found first human city');
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === false, null, { timeout: 30000 });
    await closeWelcomeCards(page);
    const settings = await page.evaluate(() => window.__settingsLive.getSettings());
    result.settingsSeen = settings; flush();
    // Inscenizacja glodu: zapas panstwa = 0 i armia ARMY jednostek dodatkowych (klon najlepszej jednostki gracza).
    const unitsBefore = await page.evaluate(() => window.__nnsMeasureDebug.unitCount(0));
    const spawn = await page.evaluate((n) => { window.__nnsMeasureDebug.setPlayerGranary(0); return window.__nnsMeasureDebug.spawnAiUnits(0, n); }, ARMY);
    const unitsAfterSpawn = await page.evaluate(() => window.__nnsMeasureDebug.unitCount(0));
    result.steps.push({ step: 'starvation setup: granary 0 + army', unitsBefore, spawn, unitsAfterSpawn }); flush();
    await page.screenshot({ path: path.join(OUTDIR, '00-after-setup.png') });

    for (const target of [16, 20, 25, 30]) {
      await advanceTo(page, target);
      const expected = await gameState(page);
      const probe = await visibleStateProbe(page);
      const label = `Q242 tura ${target}`;
      result.checkpoints.push({ target, label, before: expected, hunger: probe.hunger });
      const savedAt = await saveViaMenu(page, label);
      result.checkpoints[result.checkpoints.length - 1].savedAt = savedAt;
      await advanceTo(page, target + 1);
      const loaded = await loadViaMenu(page, label, savedAt);
      result.checkpoints[result.checkpoints.length - 1].loadedEqual = loaded.equal;
      result.checkpoints[result.checkpoints.length - 1].loadedState = loaded.after; flush();
      // po wczytaniu cofnieto do tury `target`: nastepna iteracja pojdzie od tury `target`
    }
    assert.deepEqual(result.pageErrors, [], 'no browser page errors');
    assert.deepEqual(result.unexpected404, [], 'no unexpected static asset 404s');
    result.outcome = result.checkpoints.every(c => c.loadedEqual) ? 'PASS' : 'FAIL';
    result.finishedAt = new Date().toISOString(); flush();
  } catch (e) {
    if (testPage) { try { await testPage.screenshot({ path: path.join(OUTDIR, 'failure.png'), timeout: 15000 }); } catch {} }
    result.outcome = 'FAIL'; result.failure = String(e?.stack || e); result.finishedAt = new Date().toISOString(); flush();
    throw e;
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(e => { console.error(result.failure || e.stack || e); process.exitCode = 1; });
