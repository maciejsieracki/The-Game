'use strict';
// Production Chromium replay for integrated product SHA 2063cf0a on main 0cdf93d0.
// Uses the real game UI for stockpile checkbox, end-turn button, pause-menu save/load.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { chromium } = require('../../../../gra/node_modules/playwright');
const { closeCivWelcome } = require('../../../../gra/tools/_live-ready.cjs');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const ROOT = path.resolve(__dirname, '../../../../');
const BUILD = process.env.RATION_BUILD_DIR || '/dev/shm/ration-integration-output';
const PORT = Number(process.env.RATION_HTTP_PORT || 8765);
const OUT_JSON = path.join(__dirname, '32-integrated-live-result.json');
const OUT_SHOT = path.join(__dirname, '32-integrated-live-after-load.png');
const OUT_LOG = path.join(__dirname, '32-integrated-live.log');
const mark = (name, data) => { const line = `${new Date().toISOString()} ${name}${data === undefined ? '' : ' ' + JSON.stringify(data)}\n`; fs.appendFileSync(OUT_LOG, line); console.log(line.trim()); };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const request = (url) => new Promise((resolve, reject) => {
  http.get(url, response => { response.resume(); resolve(response.statusCode); }).on('error', reject);
});

(async () => {
  let server;
  let browser;
  const errors = [];
  try {
    fs.writeFileSync(OUT_LOG, '');
    mark('START', { build: BUILD });
    assert.equal(fs.existsSync(path.join(BUILD, 'index.html')), true, `missing build: ${BUILD}`);
    // The report commit may add only artifacts; assert the product directory is still exact.
    const git = require('node:child_process').execFileSync;
    git('git', ['diff', '--quiet', '2063cf0ae1e87626c52077f11bb9206df8cdee61', 'HEAD', '--', 'gra'], { cwd: ROOT });
    server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', BUILD], { stdio: 'ignore' });
    let ready = false;
    for (let i = 0; i < 60; i++) {
      try { if (await request(`http://127.0.0.1:${PORT}/index.html`) === 200) { ready = true; break; } } catch {}
      if (server.exitCode !== null) throw new Error(`HTTP server exited: ${server.exitCode}`);
      await wait(250);
    }
    assert.equal(ready, true, 'build HTTP server did not become ready');

    browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || '/usr/bin/chromium',
      headless: true,
      args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', e => errors.push(String(e)));
    mark('BROWSER_READY');
    await page.goto(`http://127.0.0.1:${PORT}/index.html?civTest=1`, { waitUntil: 'load', timeout: 240000 });
    mark('PAGE_LOADED');
    await page.waitForFunction(() => !!window.__nnsMeasureDebug && !!window.__cityStateStartUnitsTestDebug && !!window.__eraTestDebug, undefined, { timeout: 240000 });
    await page.waitForSelector('.civ-menu', { timeout: 120000 });
    await page.evaluate(() => window.__nnsMeasureDebug.startGame({ seed: 687221, mapSize: 'Maly', civTypes: 4, cityStates: 1 }));
    await page.waitForFunction(() => window.__nnsMeasureDebug.worldReady(), undefined, { timeout: 180000 });
    await page.waitForFunction(() => !document.body.innerText.includes('Tworzenie świata'), undefined, { timeout: 240000 });
    await page.evaluate(() => { if (window.__nnsMeasureDebug.awaitingFirstCity()) window.__nnsMeasureDebug.foundFirstCity(); });
    await page.waitForFunction(() => window.__eraTestDebug.getWorldState().citiesLen > 0, undefined, { timeout: 120000 });
    await page.evaluate(() => window.__nnsMeasureDebug.setFast(false));
    await wait(800);
    await closeCivWelcome(page);
    const setup = await page.evaluate(() => ({ turn: window.__eraTestDebug.getWorldState().turn, cities: window.__eraTestDebug.getWorldState().citiesLen, awaiting: window.__nnsMeasureDebug.awaitingFirstCity() }));
    assert.equal(setup.turn, 1);
    assert.equal(setup.awaiting, false);
    mark('GAME_READY', setup);

    const spichlerz = page.getByRole('button', { name: /Spichlerz/ }).first();
    assert.equal(await spichlerz.count(), 1, 'single visible Spichlerz HUD button expected');
    await spichlerz.click();
    await page.waitForSelector('.civ-emp-panel', { state: 'visible', timeout: 15000 });
    const checkbox = page.getByRole('checkbox', { name: 'Korzystaj z zapasów' });
    await checkbox.waitFor({ state: 'visible', timeout: 15000 });
    const initial = await checkbox.isChecked();
    assert.equal(initial, false, 'fresh-game stockpile checkbox must be off before interaction');
    mark('STOCKPILE_INITIAL_OFF');
    await checkbox.check({ timeout: 120000 });
    const afterClick = await checkbox.isChecked();
    assert.equal(afterClick, true, 'actual UI checkbox click must switch off → on');
    mark('STOCKPILE_TOGGLED_OFF_TO_ON');
    // Apply Auto-Żywienie through the production empire panel action if available.
    const autofeed = page.locator('button[data-autofeed-all-btn]');
    if (await autofeed.count()) await autofeed.click();
    await wait(400);
    const before = await page.evaluate(() => window.__nnsMeasureDebug.gateInfo());
    const turn0 = setup.turn;

    await page.locator('.civ-emp-close[data-close]').click();
    await wait(300);
    const eot = page.locator('button[data-act="end"]');
    await eot.waitFor({ state: 'visible', timeout: 15000 });
    await eot.click();
    await page.waitForFunction(t => window.__eraTestDebug.getWorldState().turn === t + 1 && !window.__eraTestDebug.isEndTurnInProgress(), turn0, { timeout: 240000 });
    await wait(500);
    const afterTurn = await page.evaluate(() => ({ turn: window.__eraTestDebug.getWorldState().turn, gate: window.__nnsMeasureDebug.gateInfo() }));
    assert.equal(afterTurn.turn, turn0 + 1, 'real HUD EOT button must advance one turn');
    mark('REAL_HUD_EOT_DONE', { from: turn0, to: afterTurn.turn });

    await page.locator('button[data-act="menu"]').first().click();
    await page.locator('.civ-pause').waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('.civ-pause [data-act="save"]').click();
    const saveDialog = page.getByRole('dialog', { name: 'Zapisz grę' });
    await saveDialog.waitFor({ state: 'visible', timeout: 15000 });
    mark('SAVE_DIALOG_OPEN');
    await page.locator('#civ-sl-name').fill('Auto-racje integrated live qualification');
    await saveDialog.getByRole('button', { name: 'Zapisz' }).click();
    await page.waitForFunction(() => !document.querySelector('.civ-sl[aria-label="Zapisz grę"]'), undefined, { timeout: 30000 });
    await wait(500);
    mark('SAVE_COMPLETE');

    await page.locator('.civ-pause [data-act="load"]').waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('.civ-pause [data-act="load"]').click();
    const loadDialog = page.getByRole('dialog', { name: 'Wczytaj grę' });
    await loadDialog.waitFor({ state: 'visible', timeout: 15000 });
    mark('LOAD_DIALOG_OPEN');
    await page.locator('.civ-sl-row').filter({ hasText: 'Auto-racje integrated live qualification' }).click();
    await loadDialog.getByRole('button').filter({ hasText: /Wczytaj/ }).click();
    await page.waitForFunction(t => window.__eraTestDebug.getWorldState().turn === t, turn0 + 1, { timeout: 120000 });
    await wait(1000);
    await page.getByRole('button', { name: /Spichlerz/ }).first().click();
    await wait(500);
    const afterLoad = await page.getByRole('checkbox', { name: 'Korzystaj z zapasów' }).isChecked();
    const loadState = await page.evaluate(() => ({ turn: window.__eraTestDebug.getWorldState().turn, pause: !!document.querySelector('.civ-pause'), dialog: !!document.querySelector('.civ-sl[aria-label="Wczytaj grę"]') }));
    const indexed = await page.evaluate(() => indexedDB.databases().then(d => d.map(x => x.name)));
    assert.equal(afterLoad, true, 'stockpile setting must survive product menu save/load');
    assert.equal(loadState.turn, turn0 + 1);
    assert.deepEqual(errors, [], 'no pageerror during live run');
    await page.screenshot({ path: OUT_SHOT });

    const result = { testedProductSha: '2063cf0ae1e87626c52077f11bb9206df8cdee61', reportBranchSha: git('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(), buildDir: BUILD, setup, setting: { initial, afterClick, afterLoad }, before: { turn: turn0, granary: before.granary, forecast: before.forecast, autoDelta: before.autoSpichlerzDelta }, afterTurn: { turn: afterTurn.turn, granary: afterTurn.gate.granary, forecast: afterTurn.gate.forecast }, loadState, indexed, errors };
    fs.writeFileSync(OUT_JSON, JSON.stringify(result, null, 2) + '\n');
    mark('PASS', { turn: loadState.turn, setting: { initial, afterClick, afterLoad } });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    mark('FAIL', { message: String(error.message || error) });
    console.error(error.stack || error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) { server.kill('SIGTERM'); await new Promise(resolve => { server.once('exit', resolve); setTimeout(resolve, 3000); }); }
  }
})();
