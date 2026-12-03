'use strict';
// R-WEB-PLAYER-LAST-CITY-LOST-STUCK-Q1 (diagnostyka, runda 1) — bieg NATURALNY, bez haka fortu i bez setupu.
// Ten sam start co VLIVE3 (__settingsLive.startNewGame z MAKSYMALNYMI ustawieniami, seed 4242), ale:
//  - BEZ forceFortLive, BEZ setFortRingOff (forty tylko naturalne),
//  - zakładanie miasta gracza jak w VLIVE3 (__nnsMeasureDebug.foundFirstCity — jedyny hak startu),
//  - na KAŻDĄ turę zapis JSON: liczba miast gracza (owner 0), właściciele wszystkich miast (-1..4),
//    awaitingFirstCity, isGameOver, wynik endTurn i liczba bitew zamkniętych.
// Zatrzymanie: przegrana (isGameOver) albo cannot-end (z pełnym stanem i zrzutem ekranu).
// Uruchomienie (z gra/): node tools/last-city-lost-diag-natural.cjs <katalog_poza_repo> [tury=60]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');
const { closeCivWelcome, prepareEndTurnGate } = require('./_live-ready.cjs');
const { TECH_SIDE_CLOSE_SEL, TECH_MAIN_CLOSE_SEL } = require('./measure-close-modals.cjs');
const { rejectAwaitingAiOffers } = require('./measure-reject-offers.cjs');
const { acceptForcedPeace } = require('./measure-forced-peace.cjs');

const GRA = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || '/nonexistent-out');
const TURNS = parseInt(process.argv[3] || '60', 10);
if (!process.argv[2] || OUT.startsWith(path.resolve(GRA, '..'))) {
  console.error('Uzycie: <katalog_poza_repo> [tury=60]'); process.exit(2);
}
const LIVE_TOOL = path.join(GRA, 'tools', 'test-hook-setcitylimit-live-bundle.cjs');
const LOG = path.join(OUT, 'last-city-natural.jsonl');
// Parametry MAKSYMALNE jak w VLIVE3/FORTPERF (zasada testowania właściciela 2026-11-26).
const MAX_PARAMS = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Maly', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: 4242,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: false, victoryMode: 'moc_i_dominacja', buildingCostPace: 'niski',
    kosztJednostekPace: 'wysoki', wzrostLudnosciPace: 'wysoki', ruchSwiataPace: 'krotki', landFractionPercent: 30,
    landFractionCustom: false, cityStateDifficultyOverride: 'normal', cityLimitBase: 10,
    diplomacyWarLevel: 'trudna', kulturaReligiaLevel: 'trudny',
  },
  villageRewardsEnabled: true,
};

function logLine(obj) {
  fs.appendFileSync(LOG, JSON.stringify(obj) + '\n');
  console.log('LASTCITY ' + JSON.stringify(obj));
}

async function closeModals(page) {
  await page.evaluate(({ side, main }) => {
    const aud = document.querySelector('.civ-diplo-aud');
    if (aud && aud.style.display !== 'none') { const b = aud.querySelector('.civ-diplo-aud-back'); if (b) b.click(); }
    if (document.getElementById('civ-amp-title')) { const b = document.querySelector('.civ-amp-btn-sep'); if (b) b.click(); }
    const tn = document.getElementById('civ-tech-discovery-notice-host');
    if (tn) { const b = tn.querySelector(side) || tn.querySelector(main); if (b) b.click(); }
  }, { side: TECH_SIDE_CLOSE_SEL, main: TECH_MAIN_CLOSE_SEL });
}

async function clearBattles(page) {
  let n = 0;
  for (let k = 0; k < 200; k++) {
    const bs = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState());
    if (!bs.preBattleOpen && !bs.pendingAuto && !bs.sceneOpen && !bs.summaryOpen && !bs.resolving) break;
    n++;
    await page.evaluate(() => {
      const h = window.__aiTradeWiringTestDebug;
      const b = document.querySelector('.pb-overlay [data-act="auto"]');
      if (b) { b.click(); return; }
      if (!h.closeBattleSummary()) h.flushBattles();
    });
    await new Promise(r => setTimeout(r, 150));
  }
  return n;
}

/** Stan miast po każdej turze: liczba miast gracza (owner 0) i rozkład właścicieli -1..4. */
async function cityState(page) {
  return page.evaluate(() => {
    const d = window.__defeatTestDebug;
    const owners = {};
    for (let o = -1; o <= 4; o++) {
      const ids = d.ownerCityIds(o);
      if (ids.length) owners[o] = ids.length;
    }
    return {
      turn: window.__nnsMeasureDebug.gateInfo().turn,
      playerCities: d.ownerCityIds(0).length,
      owners,
      awaitingFirstCity: window.__nnsMeasureDebug.awaitingFirstCity(),
      isGameOver: d.isGameOver(),
    };
  });
}

/** Zarzut 5: czy widoczny jest modal „Tworzenie świata” i czy przycisk „Zakończ turę” jest przykryty. */
async function overlayProbe(page) {
  return page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
    const worldModal = [...document.querySelectorAll('body *')].filter(el => el.children.length === 0 && /Tworzenie świata/.test(el.textContent || '') && vis(el)).map(el => (el.className && el.className.baseVal === undefined ? String(el.className) : '') + '|' + (el.textContent || '').trim().slice(0, 60)).slice(0, 3);
    const btns = [...document.querySelectorAll('button')].filter(b => /Zakończ turę/.test(b.textContent || '') && vis(b));
    const endTurn = btns.map(b => { const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { covered: !(top === b || (top && b.contains(top))), coveredBy: top ? String(top.className || top.tagName).slice(0, 80) : null }; });
    return { worldModal, endTurnButtons: endTurn };
  }).catch(e => ({ error: String(e && e.message) }));
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  if (fs.existsSync(LOG)) fs.unlinkSync(LOG);
  execFileSync('node', [LIVE_TOOL, OUT], { cwd: GRA, stdio: 'pipe', timeout: 500000 });
  const html = path.join(OUT, 'Gra-LIVE.html');
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const endTurnBlocks = [];
  let rtDone = false;
  page.on('console', m => { if (m.type() === 'warning' && /^\[EndTurn\] blocked/.test(m.text())) endTurnBlocks.push(m.text()); });
  try {
    await page.goto('file://' + html + '?civTest=1', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__settingsLive && !!window.__defeatTestDebug, null, { timeout: 60000 });
    await page.evaluate((p) => window.__settingsLive.startNewGame(p), MAX_PARAMS);
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === true, null, { timeout: 600000, polling: 500 });
    const founded = await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity());
    assert.ok(founded, 'foundFirstCity=true');
    await page.waitForTimeout(4000);
    await closeCivWelcome(page);
    // FORCE_FORT=1: wariant z wymuszonym fortem (jak FORTPERF, hak SETUP); domyslnie NATURALNY (bez fortu).
    if (process.env.FORCE_FORT === '1') {
      const forced = await page.evaluate(() => window.__settingsLive.forceFortLive(0));
      assert.ok(forced, 'wymuszenie fortu');
      logLine({ kind: 'forced', forced });
    }
    logLine({ kind: 'start', ...(await cityState(page)), errors: errors.length, probe: await overlayProbe(page) });
    const gate0 = await prepareEndTurnGate(page);
    logLine({ kind: 'gate0', gate0 });
    for (let i = 0; i < TURNS; i++) {
      await closeModals(page);
      const battles = await clearBattles(page);
      const seen = new Set();
      const offers = await rejectAwaitingAiOffers(page, seen);
      const forcedPeace = await acceptForcedPeace(page, {}, null);
      const pre = await cityState(page);
      let gate = await prepareEndTurnGate(page);
      for (let k = 0; k < 6 && !gate.canEnd; k++) {
        await closeModals(page);
        await clearBattles(page);
        await rejectAwaitingAiOffers(page, seen);
        await acceptForcedPeace(page, {}, null);
        await new Promise(r => setTimeout(r, 500));
        gate = await prepareEndTurnGate(page);
      }
      if (!gate.canEnd) {
        const st = await page.evaluate(() => ({ g: window.__nnsMeasureDebug.gateInfo(), battle: window.__aiTradeWiringTestDebug.battleState() }));
        const cs = await cityState(page);
        const shot = path.join(OUT, `stop-t${cs.turn}.png`);
        await page.screenshot({ path: shot }).catch(() => {});
        logLine({ kind: 'stop', reason: 'cannot-end', pre, cs, battles, offers, forcedPeace, endTurnBlocks: endTurnBlocks.splice(0), gate, state: st, shot, probe: await overlayProbe(page), errors: errors.length });
        break;
      }
      await page.evaluate(() => window.__civTest.endTurn());
      await page.waitForFunction((t) => window.__nnsMeasureDebug.gateInfo().turn > t && !window.__nnsMeasureDebug.isEndTurnInProgress(), pre.turn, { timeout: 180000, polling: 200 }).catch(() => {});
      await closeModals(page);
      const post = await cityState(page);
      logLine({ kind: 'turn', pre: { turn: pre.turn, playerCities: pre.playerCities, owners: pre.owners }, post, battles, endTurnBlocks: endTurnBlocks.splice(0), errors: errors.length });
      // Zarzut 4: round-trip zapisu/wczytania PO utracie ostatniego miasta (realne saveRoundTrip z __settingsLive).
      if (post.playerCities === 0 && !post.isGameOver && !rtDone) {
        rtDone = true;
        const rt = await page.evaluate(async () => {
          const r = await window.__settingsLive.saveRoundTrip();
          return { saved: r.saved, afterCityOwn: window.__defeatTestDebug.ownerCityIds(0).length, awaiting: window.__nnsMeasureDebug.awaitingFirstCity(), gameOver: window.__defeatTestDebug.isGameOver() };
        }).catch(e => ({ error: String(e && e.message) }));
        logLine({ kind: 'roundtrip-after-loss', turn: post.turn, rt, probe: await overlayProbe(page) });
        const after = await cityState(page);
        logLine({ kind: 'after-roundtrip', after });
      }
      if (post.isGameOver) {
        const shot = path.join(OUT, `gameover-t${post.turn}.png`);
        await page.screenshot({ path: shot }).catch(() => {});
        logLine({ kind: 'result', outcome: 'przegrana (isGameOver)', turn: post.turn, shot, probe: await overlayProbe(page) });
        break;
      }
    }
    logLine({ kind: 'done', errors: errors.length, errorList: errors.slice(0, 5) });
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error('LASTCITY FAIL', e.message); logLine({ kind: 'fail', message: e.message }); process.exit(1); });
