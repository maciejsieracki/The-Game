'use strict';
// R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1 (r5, krok 1): scenariusz WYMUSZAJACY niepusta kolejke odlozonych
// bitew AI przy kliknieciu "Zakoncz ture" w ZYWEJ grze (Chromium), by pokazac, czy zegar 8 s
// (healStuckDeferredPreBattleQueueOnEndTurnAttempt, main.ts) w ogole sie uruchamia i co robi.
// Zero zmian w gra/src: hak testowy jest doklejany TYLKO do skopiowanego bundla w /tmp (patch tekstowy main.js).
// Warianty bundla: fixed (kod z poprawka r5) i base (ta sama kompilacja z cofnieta poprawka: wiek od enqueuedAt).
// Scenariusze (kazdy na swiezej grze):
//   CONTROL: kolejka [B] (zwykla bitwa) starsza niz 8 s, nic nie blokuje -> klik; oczekiwane: flush POKAZUJE B, zegar 0x.
//   THROW:   kolejka [A(rzuca przy pokazaniu), B] starsza niz 8 s -> klik 1 (flush rzuca na A) -> klik 2.
//            base: zegar kasuje B w kliku 1 (clockA=1); fixed: B przezywa, klik 2 pokazuje B.
// Uzycie (z gra/): node tools/nondet-clock-forced.cjs <katalog_poza_repo> <seed> <fixed|base> <CONTROL|THROW>
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');
const { closeCivWelcome, prepareEndTurnGate } = require('./_live-ready.cjs');

const GRA = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || '/nonexistent-out');
const SEED = parseInt(process.argv[3] || '4242', 10);
const VARIANT = process.argv[4] || 'fixed';
const SCEN = process.argv[5] || 'THROW';
if (!process.argv[2] || OUT.startsWith(path.resolve(GRA, '..')) || !['fixed', 'base'].includes(VARIANT) || !['CONTROL', 'THROW'].includes(SCEN)) {
  console.error('Uzycie: <katalog_poza_repo> <seed> <fixed|base> <CONTROL|THROW>'); process.exit(2);
}
const BASE_DIR = path.join(OUT, 'bundle-fixed');
const DIR = path.join(OUT, 'bundle-' + VARIANT);
const HOOK = `window.__aiTradeWiringTestDebug = {
        __nondetForced: {
          mk: function (label, thr) {
            var atk = { nazwa: 'Barbarzyncy', ownerId: 99, units: [{ nazwa: 'Wojownik ' + label, kategoria: 'Wrecz', hp: 10, maxHp: 10, atak: 5 }] };
            var info = { atakujacy: atk, obronca: { nazwa: 'Osada', ownerId: 0, units: [{ nazwa: 'Milicja', kategoria: 'Wrecz', hp: 8, maxHp: 8, atak: 2 }] }, teren: 'Rownina', szanseAtkPct: 30, miejsce: 'Bitwa ' + label, tura: 1, canRetreat: false };
            if (thr) { var armed = true; Object.defineProperty(info, 'atakujacy', { enumerable: true, configurable: true, get: function () { if (armed) { armed = false; throw new Error('boom-' + label); } return atk; } }); }
            return info;
          },
          cb: function () { return { onAuto: function () {}, onBattlefield: function () {}, onCancel: function () {} }; },
          // P0 otwiera ekran (nic nie blokuje); A i B ida do kolejki (preBattle otwarty); hide zamyka ekran BEZ flusha.
          seed: function (withThrow) {
            showPreBattle(this.mk('P0', false), this.cb(), { auto: true });
            if (withThrow) showPreBattle(this.mk('A', true), this.cb(), { auto: true });
            showPreBattle(this.mk('B', false), this.cb(), { auto: true });
            hidePreBattle();
            return { open: isPreBattleOpen(), pending: hasPendingAutoPreBattle(), age: oldestPendingAutoPreBattleAgeMs() };
          },
          state: function () { return { open: isPreBattleOpen(), pending: hasPendingAutoPreBattle(), age: oldestPendingAutoPreBattleAgeMs() }; },
        },`;

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  if (!fs.existsSync(path.join(BASE_DIR, 'main.js'))) execFileSync('node', [path.join(GRA, 'tools', 'test-hook-setcitylimit-live-bundle.cjs'), BASE_DIR], { cwd: GRA, stdio: 'pipe', timeout: 500000 });
  fs.mkdirSync(DIR, { recursive: true });
  let js = fs.readFileSync(path.join(BASE_DIR, 'main.js'), 'utf8');
  if (!js.includes('window.__aiTradeWiringTestDebug = {')) throw new Error('brak punktu wstrzykniecia haka');
  js = js.replace('window.__aiTradeWiringTestDebug = {', () => HOOK);
  if (VARIANT === 'base') {
    const needle = 'Math.max(deferredAutoRequests[0].enqueuedAt, lastFlushFailureAt)';
    if (!js.includes(needle)) throw new Error('brak miejsca poprawki r5 w bundlu');
    js = js.replace(needle, 'deferredAutoRequests[0].enqueuedAt');
  }
  fs.writeFileSync(path.join(DIR, 'main.js'), js);
  fs.copyFileSync(path.join(BASE_DIR, 'Gra-LIVE.html'), path.join(DIR, 'Gra-LIVE.html'));
  const html = path.join(DIR, 'Gra-LIVE.html');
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
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const page = await (await browser.newContext()).newPage();
  const counts = { clockA: 0, flushThrow: 0 };
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    const t = m.text();
    if (/Deferred preBattle queue stuck >8000ms/.test(t)) counts.clockA++;
    if (/flush rzucił wyjątek/.test(t)) counts.flushThrow++;
  });
  const res = { variant: VARIANT, scenario: SCEN, seed: SEED };
  try {
    await page.goto('file://' + html + '?civTest=1', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__settingsLive, null, { timeout: 60000 });
    await page.evaluate((p) => window.__settingsLive.startNewGame(p), PARAMS);
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === true, null, { timeout: 600000, polling: 500 });
    await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity());
    await page.waitForTimeout(3000);
    await closeCivWelcome(page);
    await prepareEndTurnGate(page);
    const D = () => page.evaluate(() => ({ s: window.__aiTradeWiringTestDebug.__nondetForced.state(), turn: window.__nnsMeasureDebug.gateInfo().turn, canEnd: window.__nnsMeasureDebug.canEnd() }));
    // Watchdog 50 ms (main.ts, siatka bezpieczenstwa) w ZYWEJ grze opróżnia kolejke niemal natychmiast, gdy nic nie blokuje --
    // dlatego wiek kolejki >8 s trzeba zasymulowac: Date.now cofniete o 9000 ms TYLKO na czas wstawienia do kolejki, a klik
    // idzie SYNCHRONICZNIE w tym samym zadaniu JS (watchdog nie zdazy odpalic). Stan po kliku czytany od razu i po 600 ms.
    res.sync = await page.evaluate((withThrow) => {
      const F = window.__aiTradeWiringTestDebug.__nondetForced;
      const realNow = Date.now;
      Date.now = () => realNow() - 9000;
      let seeded; try { seeded = F.seed(withThrow); } finally { Date.now = realNow; }
      const beforeClick = F.state();
      window.__nnsMeasureDebug.endTurn();                      // klik 1 (triggerPlayerEndTurn -> healStuck...)
      const afterClick1Sync = F.state();
      return { seeded, beforeClick, afterClick1Sync };
    }, SCEN === 'THROW');
    res.clockAAfterClick1Sync = counts.clockA; res.flushThrowAfterClick1Sync = counts.flushThrow;
    await page.waitForTimeout(600);
    res.afterClick1After600ms = await D();                      // po watchdogu 50 ms
    await page.evaluate(() => window.__nnsMeasureDebug.endTurn());   // klik 2
    await page.waitForTimeout(300);
    res.afterClick2 = await D();
    res.clockAFinal = counts.clockA; res.flushThrowFinal = counts.flushThrow;
    res.pageerrors = errors.length;
  } finally {
    console.log('CLOCKFORCED', JSON.stringify(res));
    await browser.close();
  }
}
main().catch(e => { console.error('CLOCKFORCED FAIL', e.message); process.exit(1); });
