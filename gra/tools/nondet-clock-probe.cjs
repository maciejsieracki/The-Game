'use strict';
// R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1 (r3, zadanie (a)): liczenie uruchomien zegara 8 s w main.ts.
// Zegar A: healStuckDeferredPreBattleQueueOnEndTurnAttempt (main.ts ~44147-44155) -- komunikat
//          "Deferred preBattle queue stuck >8000ms ... clearing".
// Zegar B: healStaleEndTurnBlockers, galaz stuckMs (main.ts ~43804-43811) -- komunikat
//          "Force-clearing stuck transition (>8s)".
// Zero zmian w gra/src: liczniki ida z console.warn gry (lapane przez page.on('console')).
// Dodatkowo per tura: pendingAuto (kolejka odlozonych bitew AI) przed czyszczeniem i po zmianie tury,
// maks. wiek kolejki nie jest czytany z gry (brak haka) -- zapisywana jest liczba probek z pendingAuto=true
// w czasie przejscia tury (poll co 250 ms).
// Konfiguracja MAKSYMALNA dla tego pomiaru (Trudny, barbarzyncy Trudny, dyplomacja trudna, kultura trudna,
// koszty jednostek Wysokie, wzrost ludnosci Wysoki). Mapa Maly (dla czasu przebiegu; nie wplywa na logike zegara).
//
// Uzycie (z gra/): node tools/nondet-clock-probe.cjs <katalog_poza_repo> <seed> <tury=25> <run_id>
// Wynik: <katalog>/clock-s<seed>-r<run>.jsonl (jeden wiersz na ture) + linia podsumowania na stdout.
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
const SEED = parseInt(process.argv[3] || '4242', 10);
const TURNS = parseInt(process.argv[4] || '25', 10);
const RUN = process.argv[5] || '1';
if (!process.argv[2] || OUT.startsWith(path.resolve(GRA, '..')) || !Number.isFinite(SEED)) {
  console.error('Uzycie: <katalog_poza_repo> <seed> [tury=25] [run_id]'); process.exit(2);
}
const LIVE_TOOL = path.join(GRA, 'tools', 'test-hook-setcitylimit-live-bundle.cjs');
const DANE = path.join(OUT, `clock-s${SEED}-r${RUN}.jsonl`);
const PARAMS = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brazu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Maly', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: SEED,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 4, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  worldDensity: { resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: false, victoryMode: 'moc_i_dominacja', buildingCostPace: 'wysoki',
    kosztJednostekPace: 'wysoki', wzrostLudnosciPace: 'wysoki', ruchSwiataPace: 'krotki', landFractionPercent: 30,
    landFractionCustom: false, cityStateDifficultyOverride: 'normal', cityLimitBase: 10,
    diplomacyWarLevel: 'trudna', kulturaReligiaLevel: 'trudny',
  },
  villageRewardsEnabled: true,
};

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
  for (let k = 0; k < 200; k++) {
    const bs = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState());
    if (!bs.preBattleOpen && !bs.pendingAuto && !bs.sceneOpen && !bs.summaryOpen && !bs.resolving) break;
    await page.evaluate(() => {
      const h = window.__aiTradeWiringTestDebug;
      const b = document.querySelector('.pb-overlay [data-act="auto"]');
      if (b) { b.click(); return; }
      if (!h.closeBattleSummary()) h.flushBattles();
    });
    await new Promise(r => setTimeout(r, 150));
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  if (fs.existsSync(DANE)) fs.unlinkSync(DANE);
  const html = path.join(OUT, 'Gra-LIVE.html');
  if (!fs.existsSync(html)) execFileSync('node', [LIVE_TOOL, OUT], { cwd: GRA, stdio: 'pipe', timeout: 500000 });
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const page = await (await browser.newContext()).newPage();
  const errors = [];
  const counts = { clockA: 0, clockB: 0, orphan: 0 };
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    const t = m.text();
    if (/Deferred preBattle queue stuck >8000ms/.test(t)) counts.clockA++;
    if (/Force-clearing stuck transition \(>8s\)/.test(t)) counts.clockB++;
    if (/Clearing orphan turn transition overlay/.test(t)) counts.orphan++;
  });
  const summary = { seed: SEED, run: RUN, turns: 0, clockA: 0, clockB: 0, orphan: 0, pendingSamplesInTransition: 0, pendingBeforeClearTurns: 0, endTurnClicks: 0, retries: 0, gateFixes: 0 };
  try {
    await page.goto('file://' + html + '?civTest=1', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__settingsLive, null, { timeout: 60000 });
    await page.evaluate((p) => window.__settingsLive.startNewGame(p), PARAMS);
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === true, null, { timeout: 600000, polling: 500 });
    assert.ok(await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity()), 'foundFirstCity=true');
    await page.waitForTimeout(3000);
    await closeCivWelcome(page);

    let turn = await page.evaluate(() => window.__nnsMeasureDebug.gateInfo().turn);
    while (summary.turns < TURNS) {
      await closeModals(page);
      const pendingBefore = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState().pendingAuto);
      if (pendingBefore) summary.pendingBeforeClearTurns++;
      await clearBattles(page);
      const seen = new Set();
      await rejectAwaitingAiOffers(page, seen);
      await acceptForcedPeace(page, {}, null);
      const rect = await page.evaluate(() => {
        const b = document.querySelector('button[data-end]');
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      if (!rect) throw new Error('brak przycisku Zakończ turę w turze ' + turn);
      const before = { ...counts };
      // r4: bramka konca tury (skarbiec/zywnosc, NNS) blokuje klik bez zmiany stanu -> jak w harnessach _live-ready.cjs
      const gate = await prepareEndTurnGate(page); if (gate.changed) summary.gateFixes++;
      // r4: klik myszy nie uruchamia tury w tym przebiegu (canEnd=true, tura 1 stoi); harness advanceOneTurn uzywa endTurn() hooka po bramce
      await page.evaluate(() => window.__nnsMeasureDebug.endTurn());
      summary.endTurnClicks++;
      const tStart = Date.now();
      let nt = turn; let pendingSamples = 0;
      while (Date.now() - tStart < 240000) {
        await page.waitForTimeout(250);
        const s = await page.evaluate(() => ({ t: window.__nnsMeasureDebug.gateInfo().turn, p: window.__aiTradeWiringTestDebug.battleState().pendingAuto }));
        if (s.p) pendingSamples++;
        nt = s.t;
        if (nt !== turn) break;
      }
      if (nt === turn) {
        summary.retries++;
        const dump = await page.evaluate(() => ({ gate: window.__nnsMeasureDebug.gateInfo(), battle: window.__aiTradeWiringTestDebug.battleState(), overlays: [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).position === 'fixed' && e.offsetParent !== null).slice(0, 12).map(e => (e.className || e.id || e.tagName) + ': ' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 90)) }));
        console.log('CLOCKDUMP', JSON.stringify(dump));
        throw new Error('tura nie zmienila sie w ciagu 240 s (tura ' + turn + ')');
      }
      summary.pendingSamplesInTransition += pendingSamples;
      const row = {
        seed: SEED, run: RUN, turn, nextTurn: nt, transitionMs: Date.now() - tStart, pendingSamples,
        clockA: counts.clockA - before.clockA, clockB: counts.clockB - before.clockB, orphan: counts.orphan - before.orphan,
      };
      fs.appendFileSync(DANE, JSON.stringify(row) + '\n');
      turn = nt; summary.turns++;
    }
    assert.deepEqual(errors, [], 'brak pageerror');
  } finally {
    summary.clockA = counts.clockA; summary.clockB = counts.clockB; summary.orphan = counts.orphan;
    fs.appendFileSync(DANE, JSON.stringify({ summary }) + '\n');
    console.log('CLOCKPROBE', JSON.stringify(summary));
    await browser.close();
  }
}
main().catch(e => { console.error('CLOCKPROBE FAIL', e.message); process.exit(1); });
