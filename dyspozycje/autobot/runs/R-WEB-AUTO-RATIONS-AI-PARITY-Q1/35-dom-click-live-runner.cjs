'use strict';
// One prepared programmatic-DOM-click attempt against the integrated product build.
// Every activation targets a rendered product element; HTMLElement.click() emits
// an untrusted DOM click and deliberately does not qualify physical pointer input.
const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const { chromium } = require('../../../../gra/node_modules/playwright');
const { closeCivWelcome } = require('../../../../gra/tools/_live-ready.cjs');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const ROOT = path.resolve(__dirname, '../../../../');
const BUILD = process.env.RATION_BUILD_DIR || '/dev/shm/ration-integration-output';
const PORT = Number(process.env.RATION_HTTP_PORT || 8765);
const OUT_JSON = path.join(__dirname, '35-dom-click-live-result.json');
const OUT_SHOT = path.join(__dirname, '35-dom-click-live-after-load.png');
const OUT_LOG = path.join(__dirname, '35-dom-click-live-run.log');
const clickEvidence = [];
const mark = (name, data) => {
  const line = `${new Date().toISOString()} ${name}${data === undefined ? '' : ' ' + JSON.stringify(data)}\n`;
  fs.appendFileSync(OUT_LOG, line);
  console.log(line.trim());
};
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const request = url => new Promise((resolve, reject) => {
  http.get(url, response => { response.resume(); resolve(response.statusCode); }).on('error', reject);
});

// Resolve the real visible element, attach a one-shot observer, invoke its native
// DOM .click(), and retain the event's isTrusted value as explicit run evidence.
async function domClick(locator, label) {
  await locator.waitFor({ state: 'visible', timeout: 15000 });
  const count = await locator.count();
  assert.equal(count, 1, `${label}: expected one rendered target, got ${count}`);
  mark('DOM_CLICK_BEGIN', { label });
  const event = await locator.evaluate(el => {
    let observed;
    el.addEventListener('click', e => {
      observed = { isTrusted: e.isTrusted, tagName: e.target.tagName, type: e.target.type || null };
    }, { capture: true, once: true });
    el.click();
    return observed || null;
  }, undefined, { timeout: 120000 });
  assert.ok(event, `${label}: native DOM click event was not observed`);
  assert.equal(event.isTrusted, false, `${label}: expected programmatic isTrusted=false event`);
  clickEvidence.push({ label, ...event });
  mark('DOM_CLICK_DONE', { label, ...event });
  return event;
}

// The panel remains mounted when closed. Require both product `.open` classes
// before reading or changing the stockpile checkbox so visible() alone cannot
// pass against an off-screen control.
async function assertEmpirePanelOpen(page, label) {
  await page.waitForFunction(() => {
    const panel = document.querySelector('.civ-emp-panel');
    const backdrop = document.querySelector('.civ-emp-backdrop');
    return !!panel && panel.classList.contains('open') && !!backdrop && backdrop.classList.contains('open');
  }, undefined, { timeout: 30000 });
  const state = await page.evaluate(() => ({
    panelOpen: document.querySelector('.civ-emp-panel')?.classList.contains('open') ?? null,
    backdropOpen: document.querySelector('.civ-emp-backdrop')?.classList.contains('open') ?? null,
  }));
  assert.deepEqual(state, { panelOpen: true, backdropOpen: true }, `${label}: Spichlerz panel and backdrop must both be open`);
}

(async () => {
  let server;
  let browser;
  const errors = [];
  try {
    fs.writeFileSync(OUT_LOG, '');
    mark('START', { build: BUILD, activation: 'HTMLElement.click(), isTrusted=false' });
    assert.equal(fs.existsSync(path.join(BUILD, 'index.html')), true, `missing build: ${BUILD}`);
    // This is a report-only branch; its game source must match the evaluated product SHA.
    execFileSync('git', ['diff', '--quiet', '2063cf0ae1e87626c52077f11bb9206df8cdee61', 'HEAD', '--', 'gra'], { cwd: ROOT });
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
    await domClick(spichlerz, 'HUD Spichlerz');
    await assertEmpirePanelOpen(page, 'initial Spichlerz open');
    const checkbox = page.getByRole('checkbox', { name: 'Korzystaj z zapasów' });
    await checkbox.waitFor({ state: 'visible', timeout: 15000 });
    const initial = await checkbox.isChecked();
    assert.equal(initial, false, 'fresh-game stockpile checkbox must be off before interaction');
    await domClick(checkbox, 'checkbox Korzystaj z zapasow');
    const afterClick = await checkbox.isChecked();
    assert.equal(afterClick, true, 'checkbox must visibly switch OFF → ON after DOM click');
    mark('STOCKPILE_TOGGLED_OFF_TO_ON');

    const before = await page.evaluate(() => window.__nnsMeasureDebug.gateInfo());
    const turn0 = setup.turn;
    const closePanel = page.locator('.civ-emp-close[data-close]');
    await domClick(closePanel, 'Spichlerz close');
    // This panel stays mounted while closed; product visibility is represented by
    // removal of `.open` (CSS translates it out of view and disables pointer input).
    await page.waitForFunction(() => {
      const panel = document.querySelector('.civ-emp-panel');
      const backdrop = document.querySelector('.civ-emp-backdrop');
      return !!panel && !panel.classList.contains('open') && !!backdrop && !backdrop.classList.contains('open');
    }, undefined, { timeout: 15000 });
    const panelClosed = await page.evaluate(() => ({
      panelOpen: document.querySelector('.civ-emp-panel')?.classList.contains('open') ?? null,
      backdropOpen: document.querySelector('.civ-emp-backdrop')?.classList.contains('open') ?? null,
    }));
    assert.deepEqual(panelClosed, { panelOpen: false, backdropOpen: false }, 'Spichlerz close must clear the visible panel/backdrop state');
    const eot = page.locator('.civ-bottom-bar button[data-end]');
    await domClick(eot, 'HUD end turn');
    await page.waitForFunction(t => window.__eraTestDebug.getWorldState().turn === t + 1 && !window.__eraTestDebug.isEndTurnInProgress(), turn0, { timeout: 240000 });
    const afterTurn = await page.evaluate(() => ({ turn: window.__eraTestDebug.getWorldState().turn, progress: window.__eraTestDebug.isEndTurnInProgress(), gate: window.__nnsMeasureDebug.gateInfo() }));
    assert.equal(afterTurn.turn, turn0 + 1, 'real HUD end-turn click must advance exactly one turn');
    assert.equal(afterTurn.progress, false, 'end-turn progress must clear');
    mark('REAL_HUD_EOT_DONE', { from: turn0, to: afterTurn.turn, progress: afterTurn.progress });

    await domClick(page.locator('.civ-hud button[data-act="menu"]'), 'HUD pause menu');
    const pause = page.locator('.civ-pause');
    await pause.waitFor({ state: 'visible', timeout: 15000 });
    assert.equal(await pause.isVisible(), true, 'pause menu must visibly open');
    await domClick(page.locator('.civ-pause [data-act="save"]'), 'pause menu save');
    const saveDialog = page.getByRole('dialog', { name: 'Zapisz grę' });
    await saveDialog.waitFor({ state: 'visible', timeout: 15000 });
    assert.equal(await saveDialog.isVisible(), true, 'save dialog must visibly open');
    mark('SAVE_DIALOG_OPEN');
    await page.locator('#civ-sl-name').fill('Auto-racje integrated DOM click qualification');
    await domClick(saveDialog.getByRole('button', { name: 'Zapisz' }), 'save dialog confirm');
    await page.waitForFunction(() => !document.querySelector('.civ-sl[aria-label="Zapisz grę"]'), undefined, { timeout: 30000 });
    assert.equal(await pause.isVisible(), true, 'pause menu must remain visible after save dialog closes');
    const savedTurn = turn0 + 1;
    mark('SAVE_COMPLETE', { turn: savedTurn, stockpile: true });

    await domClick(page.locator('.civ-pause [data-act="resume"]'), 'pause menu resume');
    await domClick(page.getByRole('button', { name: /Spichlerz/ }).first(), 'HUD Spichlerz before load');
    await assertEmpirePanelOpen(page, 'Spichlerz open before load');
    const beforeLoadCheckbox = page.getByRole('checkbox', { name: 'Korzystaj z zapasów' });
    assert.equal(await beforeLoadCheckbox.isChecked(), true, 'saved stockpile setting must be ON before deliberate divergence');
    await domClick(beforeLoadCheckbox, 'checkbox Korzystaj z zapasow ON to OFF before load');
    const beforeLoadSetting = await beforeLoadCheckbox.isChecked();
    assert.equal(beforeLoadSetting, false, 'stockpile must be OFF before loading the saved ON state');
    await domClick(page.locator('.civ-emp-close[data-close]'), 'Spichlerz close before load');
    await page.waitForFunction(() => {
      const panel = document.querySelector('.civ-emp-panel');
      return !!panel && !panel.classList.contains('open');
    }, undefined, { timeout: 15000 });
    await domClick(page.locator('.civ-bottom-bar button[data-end]'), 'HUD end turn before load');
    await page.waitForFunction(t => window.__eraTestDebug.getWorldState().turn === t + 1 && !window.__eraTestDebug.isEndTurnInProgress(), savedTurn, { timeout: 240000 });
    const beforeLoadState = await page.evaluate(() => ({ turn: window.__eraTestDebug.getWorldState().turn, progress: window.__eraTestDebug.isEndTurnInProgress() }));
    assert.equal(beforeLoadState.turn, savedTurn + 1, 'pre-load turn must differ from the saved turn');
    assert.equal(beforeLoadState.progress, false, 'pre-load end-turn progress must clear');
    mark('PRE_LOAD_DIVERGED_STATE', { ...beforeLoadState, stockpile: beforeLoadSetting, savedTurn });
    await domClick(page.locator('.civ-hud button[data-act="menu"]'), 'HUD pause menu before load');
    await pause.waitFor({ state: 'visible', timeout: 15000 });

    await domClick(page.locator('.civ-pause [data-act="load"]'), 'pause menu load');
    const loadDialog = page.getByRole('dialog', { name: 'Wczytaj grę' });
    await loadDialog.waitFor({ state: 'visible', timeout: 15000 });
    assert.equal(await loadDialog.isVisible(), true, 'load dialog must visibly open');
    mark('LOAD_DIALOG_OPEN');
    await domClick(page.locator('.civ-sl-row').filter({ hasText: 'Auto-racje integrated DOM click qualification' }), 'load dialog selected save');
    const loadConfirm = loadDialog.getByRole('button').filter({ hasText: /Wczytaj/ });
    await domClick(loadConfirm, 'load dialog confirm');
    // Before loading the game is on savedTurn + 1. Wait for restoration to move
    // the independently observed turn back to the saved value; dialog closure
    // alone is synchronous and does not prove loadGameFromSlot has completed.
    await page.waitForFunction(t => window.__eraTestDebug.getWorldState().turn === t && !window.__eraTestDebug.isEndTurnInProgress(), savedTurn, { timeout: 120000 });
    await page.locator('.civ-sl[aria-label="Wczytaj grę"]').waitFor({ state: 'hidden', timeout: 30000 });
    await wait(1000);
    await domClick(page.getByRole('button', { name: /Spichlerz/ }).first(), 'HUD Spichlerz after load');
    await assertEmpirePanelOpen(page, 'Spichlerz open after load');
    const afterLoad = await page.getByRole('checkbox', { name: 'Korzystaj z zapasów' }).isChecked();
    const loadState = await page.evaluate(() => ({ turn: window.__eraTestDebug.getWorldState().turn, pause: !!document.querySelector('.civ-pause'), dialog: !!document.querySelector('.civ-sl[aria-label="Wczytaj grę"]') }));
    const indexed = await page.evaluate(() => indexedDB.databases().then(d => d.map(x => x.name)));
    assert.equal(beforeLoadSetting, false, 'stockpile must be OFF immediately before loading');
    assert.equal(afterLoad, true, 'stockpile must restore to the saved ON state after product menu load');
    assert.equal(loadState.turn, savedTurn, 'loaded game must restore the saved turn');
    assert.notEqual(beforeLoadState.turn, loadState.turn, 'load must restore a turn value that differed immediately before load');
    assert.deepEqual(errors, [], 'no pageerror during live run');
    assert.ok(clickEvidence.length >= 10, 'all expected product DOM controls should have DOM-click evidence');
    assert.ok(clickEvidence.every(x => x.isTrusted === false), 'every recorded click must be explicitly untrusted');
    await page.screenshot({ path: OUT_SHOT });

    const result = {
      testedProductSha: '2063cf0ae1e87626c52077f11bb9206df8cdee61',
      reportBranchSha: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
      buildDir: BUILD,
      activation: 'native HTMLElement.click() on visible production elements; isTrusted=false',
      setup,
      setting: { initial, afterClick, saved: true, beforeLoad: beforeLoadSetting, afterLoad },
      before: { turn: turn0, granary: before.granary, forecast: before.forecast, autoDelta: before.autoSpichlerzDelta },
      afterTurn: { turn: afterTurn.turn, progress: afterTurn.progress, granary: afterTurn.gate.granary, forecast: afterTurn.gate.forecast },
      beforeLoadState,
      loadState,
      indexed,
      clickEvidence,
      errors,
    };
    fs.writeFileSync(OUT_JSON, JSON.stringify(result, null, 2) + '\n');
    mark('PASS', { turn: loadState.turn, setting: result.setting, domClicks: clickEvidence.length });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    mark('FAIL', { message: String(error.message || error), lastCompletedClick: clickEvidence.at(-1) || null });
    console.error(error.stack || error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) { server.kill('SIGTERM'); await new Promise(resolve => { server.once('exit', resolve); setTimeout(resolve, 3000); }); }
  }
})();
