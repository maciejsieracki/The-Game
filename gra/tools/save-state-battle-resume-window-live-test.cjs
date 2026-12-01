'use strict';
/**
 * SAVESTATEFIX follow-up: probe whether the production save path accepts a save while
 * the post-battle AI-resume blockers are set but no battle scene/summary is open.
 *
 * This uses the established single-file ROBOCZA bundle; it does not build the game.
 * The existing ?civTest hook sets aiTurnAwaitingBattle + battleUiResolving, the same
 * guard state used to prevent a pending resume from being classified as stale. It does
 * not open/resolve a real battle or install aiCmdResume, so this is a forced-state
 * probe of the save window, not a full battle-to-resume end-to-end reproduction.
 *
 * Run from gra/: node tools/save-state-battle-resume-window-live-test.cjs --dist <dir>
 * Env: PW_PATH, CHROME_PATH. Exit 0 = save accepted and load cleared pending blockers.
 */
const path = require('node:path');
const { chromium } = require(process.env.PW_PATH || 'playwright');

const arg = (key, fallback) => {
  const i = process.argv.indexOf('--' + key);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const DIST = path.resolve(arg('dist', '.'));
const CHROME = process.env.CHROME_PATH || '/tmp/chromium';
const URL = 'file://' + path.join(DIST, 'index.html') + '?civTest=1&skipMenuRedirect=1';
const MAX = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brazu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Standardowy', rivals: '9', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty',
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 9,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: false, victoryMode: 'moc_i_dominacja', buildingCostPace: 'niski',
    wzrostSurowcowZEpoka: true, kosztJednostekPace: 'wysoki', wzrostLudnosciPace: 'wysoki', ruchSwiataPace: 'krotki',
    landFractionPercent: 30, landFractionCustom: false, cityStateDifficultyOverride: 'normal', cityLimitBase: 10,
    diplomacyWarLevel: 'trudna', kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny',
  },
  villageRewardsEnabled: true,
};
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  try {
    await page.goto(URL, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__settingsLive?.startNewGame
      && !!window.__hotSeatTestDebug?.forceAiTurnAwaitingBattleForTest
      && !!window.__nnsMeasureDebug?.awaitingFirstCity
      && !!window.__eraTestDebug?.getWorldState, null, { timeout: 180000 });
    await page.evaluate(params => window.__settingsLive.startNewGame(Object.assign({ seed: 4242 }, params)), MAX);
    await page.waitForFunction(() => window.__eraTestDebug.getWorldState().turn >= 1, null, { timeout: 240000 });
    await page.waitForFunction(() => {
      const overlay = Array.from(document.querySelectorAll('*')).some(el => el.textContent
        && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      return !overlay && window.__nnsMeasureDebug.awaitingFirstCity() === true;
    }, null, { timeout: 600000, polling: 500 });

    const founded = await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity());
    if (!founded) throw new Error('test setup could not found the player capital');
    await wait(300);
    const before = await page.evaluate(() => ({
      turn: window.__eraTestDebug.getWorldState().turn,
      canEnd: window.__nnsMeasureDebug.canEnd(),
      humanCities: JSON.parse(window.__detHarness.full()).cities.filter(c => c.ownerId === 0).length,
    }));
    if (before.humanCities < 1) throw new Error('save guard still sees the player before first city');

    await page.evaluate(() => window.__hotSeatTestDebug.forceAiTurnAwaitingBattleForTest(true));
    const pending = await page.evaluate(() => ({
      canEnd: window.__nnsMeasureDebug.canEnd(),
      battleSceneVisible: !!document.querySelector('#deploy-toolbar-start'),
    }));
    const roundTrip = await page.evaluate(() => window.__settingsLive.saveRoundTrip());
    const after = await page.evaluate(() => ({
      canEnd: window.__nnsMeasureDebug.canEnd(),
      turn: window.__eraTestDebug.getWorldState().turn,
    }));
    const result = {
      bundle: URL,
      setup: before,
      pendingResumeForced: pending,
      saveAccepted: roundTrip.saved,
      productionLoadReturned: roundTrip.saved && after.canEnd,
      afterProductionLoad: after,
      pageErrors,
      limitation: 'Forced aiTurnAwaitingBattle+battleUiResolving state; no real battle or aiCmdResume callback was created.',
    };
    console.log(JSON.stringify(result, null, 2));
    if (!roundTrip.saved || pending.canEnd !== false || !after.canEnd || pageErrors.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error('FATAL', String(error && error.stack || error)); process.exitCode = 2; });
