'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KEY = 'C22/MIG15/TASK02/G43/DEFENSE/SEAT-CARD-MATCH/01';
const BUILD = path.resolve(__dirname, '../host-task14-cfbe3ae0-02');
const PINS = [
  ['index.html', 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js', 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js', 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js', 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const norm = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '');

function verifyBuild(dir = process.env.C22_BUILD_DIR || BUILD) {
  return PINS.map(([name, bytes, hash]) => {
    const data = fs.readFileSync(path.join(dir, name));
    if (data.length !== bytes || sha256(data) !== hash) throw new Error(`BUILD_PIN_MISMATCH:${name}`);
    return { name, bytes, sha256: hash };
  });
}

function unavailable(stage, selector, count, visible, enabled, reason) {
  if (count === 1 && visible && enabled) return null;
  return { stage, selector, count, visible, enabled, reason: reason || (count !== 1 ? 'expected exactly one match' : !visible ? 'not visible' : 'disabled') };
}

function forbiddenActionSelector(selector) {
  return /(?:canvas|map-canvas|map-click|data-act\s*=\s*["']?end|button\.end|end-turn|endturn|send|submit|commit|accept|confirm|potwierdz|potwierdź|wyslij|wyślij|zloz|zł[oó]ż|cdb-submit)/i.test(String(selector));
}

async function locateExactlyOne(page, stage, selector, { timeoutMs = 18000, enabled = true } = {}) {
  const until = Date.now() + timeoutMs;
  let count = 0;
  while (Date.now() <= until) {
    const locator = page.locator(`${selector}:visible`);
    count = await locator.count();
    if (count > 1) {
      const miss = unavailable(stage, selector, count, true, false);
      throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
    }
    if (count === 1) {
      const visible = await locator.isVisible();
      const active = visible && (!enabled || !(await locator.isDisabled()));
      if (visible && active) return locator;
      const miss = unavailable(stage, selector, count, visible, active);
      throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
    }
    await page.waitForTimeout(100);
  }
  const miss = unavailable(stage, selector, count, false, false, 'bounded wait expired');
  throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
}

async function safeClick(page, report, stage, selector, options) {
  if (forbiddenActionSelector(selector)) throw new Error(`NEGATIVE_ACTION_GUARD:${stage}:${selector}`);
  const control = await locateExactlyOne(page, stage, selector, options);
  return safeClickMatched(report, stage, selector, control);
}

async function safeClickMatched(report, stage, selector, control) {
  if (forbiddenActionSelector(selector)) throw new Error(`NEGATIVE_ACTION_GUARD:${stage}:${selector}`);
  await control.click();
  report.actions.push({ stage, selector });
  return control;
}

async function visibleButtonByLabel(page, stage, predicate, { timeoutMs = 18000 } = {}) {
  const until = Date.now() + timeoutMs;
  while (Date.now() <= until) {
    const buttons = page.locator('button');
    const hits = [];
    for (let i = 0, n = await buttons.count(); i < n; i++) {
      const button = buttons.nth(i);
      if (!(await button.isVisible())) continue;
      const label = String(await button.innerText()).trim();
      if (predicate(norm(label))) hits.push({ button, label });
    }
    if (hits.length > 1) {
      const miss = unavailable(stage, 'visible button label predicate', hits.length, true, false, 'ambiguous visible label');
      throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
    }
    if (hits.length === 1) {
      const disabled = await hits[0].button.isDisabled();
      if (disabled) {
        const miss = unavailable(stage, `button:${hits[0].label}`, 1, true, false, 'disabled');
        throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
      }
      return { ...hits[0], selector: `button[text~=${JSON.stringify(hits[0].label)}]` };
    }
    await page.waitForTimeout(100);
  }
  const miss = unavailable(stage, 'visible button label predicate', 0, false, false, 'bounded wait expired');
  throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
}

async function inspectStartControl(page) {
  const found = await visibleButtonByLabel(page, 'separate-start-test', label => label.startsWith('rozpocznijgr'));
  return { label: found.label, visible: true, enabled: true };
}

async function assertActiveWizardScreen(page, stage, expectedHeading) {
  const heading = page.locator('.civ-newgame .content .sh h2:visible');
  const count = await heading.count();
  if (count !== 1) {
    const miss = unavailable(stage, '.civ-newgame .content .sh h2:visible', count, count === 1, false, 'expected one active wizard screen heading');
    throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
  }
  const visible = await heading.isVisible();
  const actual = visible ? String(await heading.innerText()).trim() : '';
  if (!visible || norm(actual) !== norm(expectedHeading)) {
    throw new Error(`ACTIVE_WIZARD_SCREEN_MISMATCH:${JSON.stringify({ stage, expectedHeading, actualHeading: actual, visible })}`);
  }
  return actual;
}

async function selectedCivLabel(page) {
  const selected = page.locator('.civ-newgame .content .civ-layout .civ-grid:not(.ai-civ-grid) > .card.sel .cn:visible');
  const count = await selected.count();
  if (count !== 1 || !(await selected.isVisible())) return null;
  return String(await selected.innerText()).trim();
}

async function namedCivCard(page, stage, name, { timeoutMs = 18000, expectedHeading = 'Wybór Cywilizacji' } = {}) {
  await assertActiveWizardScreen(page, `${stage}-screen`, expectedHeading);
  const expected = norm(name);
  const until = Date.now() + timeoutMs;
  while (Date.now() <= until) {
    const cards = page.locator('.civ-newgame .content .civ-layout .civ-grid:not(.ai-civ-grid) > .card');
    const matches = [];
    for (let i = 0, n = await cards.count(); i < n; i++) {
      const card = cards.nth(i);
      if (!(await card.isVisible())) continue;
      const cn = card.locator('.cn');
      if (await cn.count() === 1 && norm(await cn.innerText()) === expected) matches.push(card);
    }
    if (matches.length > 1) {
      const miss = unavailable(stage, '.civ-newgame .content .civ-layout .civ-grid:not(.ai-civ-grid) > .card .cn', matches.length, true, false, 'duplicate civilization label');
      throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
    }
    if (matches.length === 1) {
      const disabled = await matches[0].evaluate(el => el.classList.contains('disabled'));
      if (disabled) {
        const miss = unavailable(stage, '.civ-newgame .content .civ-layout .civ-grid:not(.ai-civ-grid) > .card', 1, true, false, 'civilization card is disabled');
        throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
      }
      return matches[0];
    }
    await page.waitForTimeout(100);
  }
  const miss = unavailable(stage, `.civ-newgame civilization card ${name}`, 0, false, false, 'bounded wait expired');
  throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`), { missing: miss });
}

async function clickNamedCiv(page, report, stage, name, expectedHeading) {
  const card = await namedCivCard(page, stage, name, { expectedHeading });
  await safeClickMatched(report, stage, '.civ-newgame .content .civ-layout .civ-grid:not(.ai-civ-grid) > .card .cn', card);
  report.actions[report.actions.length - 1].selectedLabel = name;
}

async function publicDiagnostics(page, errors, report, stem = 'block') {
  try { report.currentUrl = page.url(); } catch (error) { report.currentUrlError = String(error); }
  try {
    report.visibleLabels = await page.evaluate(() => [...document.querySelectorAll('button,[role="button"],a,.civ-newgame .cn,.civ-newgame .sh')]
      .filter(el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; })
      .map(el => String(el.innerText || el.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 160));
  } catch (error) { report.visibleLabelsError = String(error); }
  report.consoleErrors = errors.slice(-40);
  try {
    const file = `${stem}-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
    const target = path.join(__dirname, file);
    await page.screenshot({ path: target, fullPage: false, timeout: 10000 });
    const bytes = fs.readFileSync(target);
    report.screenshots ||= [];
    report.screenshots.push({ label: stem, path: target, bytes: bytes.length, sha256: sha256(bytes) });
  } catch (error) { report.screenshotError = String(error); }
}

async function visibleText(page, selector) {
  const loc = page.locator(`${selector}:visible`);
  const count = await loc.count();
  if (count !== 1 || !(await loc.isVisible())) return null;
  return String(await loc.innerText()).trim();
}

function firstMapProofError(proof) {
  if (!proof || !proof.wizardHidden || proof.visibleCanvasCount < 1 || !proof.visibleEndTurnControl) return 'FIRST_MAP_SCREEN_NOT_VISIBLE';
  if (proof.hotseatHandoffOverlay) return 'FIRST_MAP_SCREEN_BLOCKED_BY_HOTSEAT_HANDOFF_OVERLAY';
  if (typeof proof.visibleTurnText !== 'string' || !/\btura\s*\d+\b/i.test(proof.visibleTurnText.trim())) return 'FIRST_MAP_TURN_EVIDENCE_MISSING';
  if (proof.forbiddenActionCount !== 0) return 'FORBIDDEN_ACTION_WAS_USED';
  return null;
}

async function runBoot(page, report) {
  page.on('console', message => { if (message.type() === 'error') report._consoleErrors.push(message.text()); });
  page.on('pageerror', error => report._consoleErrors.push(`pageerror: ${error.message}`));
  report.initialUrl = page.url();

  // This is a separate readiness check. It performs no click and has its own evidence.
  report.startTest = await inspectStartControl(page);
  await publicDiagnostics(page, report._consoleErrors, report, 'start-screen');
  const start = await visibleButtonByLabel(page, 'main-menu-start', label => label.startsWith('rozpocznijgr'));
  await safeClickMatched(report, 'main-menu-start', start.selector, start.button);
  report.actions[report.actions.length - 1].label = start.label;
  report.steps.push('main-menu-start');

  await safeClick(page, report, 'wizard-configure', '.civ-newgame .cta-hero');
  report.steps.push('wizard-configure');
  await assertActiveWizardScreen(page, 'verify-epoch-screen', 'Epoka Startowa');
  // The hero CTA already advanced 1 -> 2. One next click reaches player civs.
  // A second next click would skip that screen to settings and expose only AI cards.
  await safeClick(page, report, 'wizard-epoch-next', '.civ-newgame .nb.next');
  await assertActiveWizardScreen(page, 'verify-seat-1-screen', 'Wybór Cywilizacji');
  const defaultSeat1 = await selectedCivLabel(page);
  if (!defaultSeat1 || norm(defaultSeat1) !== 'rzymianie') throw new Error(`DEFAULT_SEAT_1_UNEXPECTED:${JSON.stringify({ expected: 'Rzymianie', visible: defaultSeat1 })}`);
  report.selection = { defaultSeat1FromFrozenEStart: defaultSeat1, players: [] };
  await clickNamedCiv(page, report, 'select-seat-1-greeks', 'Grecy', 'Wybór Cywilizacji');
  report.selection.players.push({ seat: 1, civilization: 'Grecy' });
  report.steps.push('seat-1-civilization-selected');
  await publicDiagnostics(page, report._consoleErrors, report, 'seat-1-selection');

  await assertActiveWizardScreen(page, 'verify-settings-screen', 'Ustawienia Rozgrywki');
  const toggle = await locateExactlyOne(page, 'enable-two-human-hotseat', '.civ-newgame .seat2-toggle-btn');
  const toggleLabel = String(await toggle.innerText()).trim();
  await safeClickMatched(report, 'enable-two-human-hotseat', '.civ-newgame .seat2-toggle-btn', toggle);
  report.actions[report.actions.length - 1].label = toggleLabel;
  await safeClick(page, report, 'wizard-open-seat-2', '.civ-newgame .nb.next');
  await assertActiveWizardScreen(page, 'verify-seat-2-screen', 'Fotel 2 — Drugi Gracz');
  const seat2Prompt = await visibleText(page, '.civ-newgame .epoch-navhint');
  if (!seat2Prompt || !norm(seat2Prompt).includes('fotel2hotseat')) throw new Error('SEAT_2_SCREEN_NOT_VISIBLE');
  await clickNamedCiv(page, report, 'select-seat-2-romans', 'Rzymianie', 'Fotel 2 — Drugi Gracz');
  const closeOption = await visibleButtonByLabel(page, 'seat-2-distance-close', label => label === 'blisko');
  await safeClickMatched(report, 'seat-2-distance-close', closeOption.selector, closeOption.button);
  report.actions[report.actions.length - 1].label = closeOption.label;
  report.selection.players.push({ seat: 2, civilization: 'Rzymianie' });
  report.selection.hotseat = { enabledByVisibleWizardControl: true, seat2Heading: seat2Prompt, distanceMode: 'Blisko' };
  report.steps.push('seat-2-civilization-selected');

  const selectedSummary = await page.evaluate(() => {
    const root = document.querySelector('.civ-newgame');
    if (!root) return null;
    const cards = [...root.querySelectorAll('.civ-layout .civ-grid:not(.ai-civ-grid) > .card')];
    return {
      seat2Screen: [...root.querySelectorAll('.epoch-navhint')].map(e => e.innerText.trim()).filter(Boolean),
      seat1DisabledCardLabels: cards.filter(e => e.classList.contains('disabled')).map(e => e.querySelector('.cn')?.innerText.trim()).filter(Boolean),
      seat2SelectedCards: cards.filter(e => e.classList.contains('sel')).map(e => e.querySelector('.cn')?.innerText.trim()).filter(Boolean),
      distanceSelected: [...root.querySelectorAll('.seat2-dist-opt.sel')].map(e => e.innerText.trim()),
    };
  });
  if (!selectedSummary || !selectedSummary.seat1DisabledCardLabels.some(label => norm(label) === 'grecy')
      || !selectedSummary.seat2SelectedCards.some(label => norm(label) === 'rzymianie')
      || !selectedSummary.distanceSelected.some(label => norm(label) === 'blisko')) {
    throw new Error(`TWO_HUMAN_SELECTION_NOT_VISIBLE:${JSON.stringify(selectedSummary)}`);
  }
  report.selection.visibleSeat2Summary = selectedSummary;
  await publicDiagnostics(page, report._consoleErrors, report, 'two-human-selection');

  const gameStart = await visibleButtonByLabel(page, 'wizard-start-game', label => label === 'rozpocznijgre');
  await safeClickMatched(report, 'wizard-start-game', gameStart.selector, gameStart.button);
  report.actions[report.actions.length - 1].label = gameStart.label;
  report.steps.push('two-human-game-started');

  await page.waitForFunction(() => {
    const wizard = document.querySelector('.civ-newgame');
    const hidden = !wizard || getComputedStyle(wizard).display === 'none' || getComputedStyle(wizard).visibility === 'hidden';
    const canvas = [...document.querySelectorAll('canvas')].some(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    const end = document.querySelector('button.end[data-act="end"]');
    return hidden && canvas && !!end && end.getBoundingClientRect().width > 0;
  }, null, { timeout: 90000 });
  await page.waitForTimeout(250);

  const mapProof = await page.evaluate(() => {
    const wizard = document.querySelector('.civ-newgame');
    const canvases = [...document.querySelectorAll('canvas')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    const turn = document.querySelector('.turn');
    const end = document.querySelector('button.end[data-act="end"]');
    const overlay = document.querySelector('#hot-seat-handoff, .hot-seat-handoff-overlay');
    const overlayBox = overlay?.getBoundingClientRect();
    const overlayStyle = overlay ? getComputedStyle(overlay) : null;
    return {
      wizardHidden: !wizard || getComputedStyle(wizard).display === 'none' || getComputedStyle(wizard).visibility === 'hidden',
      visibleCanvasCount: canvases.length,
      visibleCanvasBoxes: canvases.slice(0, 4).map(el => { const r = el.getBoundingClientRect(); return { width: Math.round(r.width), height: Math.round(r.height) }; }),
      visibleTurnText: turn && turn.getBoundingClientRect().width > 0 ? turn.innerText.trim() : null,
      visibleEndTurnControl: !!end && end.getBoundingClientRect().width > 0,
      hotseatHandoffOverlay: !!overlay && !!overlayBox && overlayBox.width > 0 && overlayBox.height > 0 && overlayStyle.display !== 'none' && overlayStyle.visibility !== 'hidden',
    };
  });
  mapProof.forbiddenActionCount = report.actions.filter(a => forbiddenActionSelector(a.selector)).length;
  const mapProofError = firstMapProofError(mapProof);
  if (mapProofError) throw new Error(`${mapProofError}:${JSON.stringify(mapProof)}`);
  report.firstMapScreen = mapProof;
  report.negativeChecks = {
    mapClickAttempted: false, endTurnAttempted: false, turnChangeAttempted: false,
    sendClicked: false, commitClicked: false,
    basis: 'All runner clicks pass the forbidden-action guard. Map, end-turn, send, submit, commit, accept, and confirmation selectors are rejected before click.',
  };
  report.sendClicked = false;
  report.commitClicked = false;
  await publicDiagnostics(page, report._consoleErrors, report, 'first-map-screen');
  report.status = 'TWO_HUMAN_FIRST_MAP_READY';
}
async function hostRun(env = process.env) {
  const report = {
    taskKey: KEY, mode: 'isolated-public-ui-host-transport', status: 'BLOCK', chromeLaunched: false,
    sendClicked: false, commitClicked: false, mapClicked: false, endTurnClicked: false, steps: [], actions: [], screenshots: [], buildPins: [], _consoleErrors: [],
  };
  let browser = null;
  let server = null;
  let page = null;
  try {
    if (env.C22_HOST_FLOCK_HELD !== '1') throw new Error('HOST_FLOCK_REQUIRED');
    if (!env.C22_DISPOSABLE_COPY_ID) throw new Error('DISPOSABLE_COPY_ID_REQUIRED');
    if (env.C22_CDP_ENDPOINT) throw new Error('EXTERNAL_CDP_ENDPOINT_FORBIDDEN');
    if (!env.C22_PLAYWRIGHT_MODULE || !path.isAbsolute(env.C22_PLAYWRIGHT_MODULE)) throw new Error('ABSOLUTE_PLAYWRIGHT_MODULE_REQUIRED');
    report.disposableCopyId = env.C22_DISPOSABLE_COPY_ID;
    report.transport = 'invoke through the authorized host transport 8892; this process creates its own loopback server and browser';
    report.buildPins = verifyBuild(env.C22_BUILD_DIR || BUILD);
    const pw = require(require.resolve(env.C22_PLAYWRIGHT_MODULE));
    if (!pw?.chromium || typeof pw.chromium.launch !== 'function') throw new Error('PLAYWRIGHT_CHROMIUM_LAUNCH_EXPORT_MISSING');
    const pinned = createPinnedServer(env.C22_BUILD_DIR || BUILD);
    server = pinned.server;
    report.serverPins = pinned.pins;
    const port = await listenLoopback(server);
    report.localOrigin = `http://127.0.0.1:${port}`;
    browser = await pw.chromium.launch({
      channel: 'chrome', headless: true, chromiumSandbox: true,
      args: ['--mute-audio', '--enable-gpu'],
    });
    report.chromeLaunched = true;
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, serviceWorkers: 'block' });
    page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${report.localOrigin}/`) ? route.continue() : route.abort());
    await page.goto(`${report.localOrigin}/index.html`, { waitUntil: 'load', timeout: 60000 });
    await runBoot(page, report);
  } catch (error) {
    report.status = 'BLOCK';
    report.reason = String(error?.message || error);
    if (error?.missing) report.firstUnavailableControl = error.missing;
    if (page) await publicDiagnostics(page, report._consoleErrors, report, 'block');
  } finally {
    if (browser) await browser.close().catch(error => { report.browserCloseError = String(error); });
    if (server?.listening) await new Promise(resolve => server.close(() => resolve()));
    report.endedUtc = new Date().toISOString();
    report.consoleErrors = report._consoleErrors;
    delete report._consoleErrors;
  }
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (report.status !== 'TWO_HUMAN_FIRST_MAP_READY') process.exitCode = 2;
  return report;
}

function createPinnedServer(buildDir = process.env.C22_BUILD_DIR || BUILD) {
  const http = require('node:http');
  const pins = verifyBuild(buildDir);
  const byName = new Map(pins.map(pin => [pin.name, pin]));
  const server = http.createServer((request, response) => {
    let pathname;
    try { pathname = new URL(request.url, 'http://127.0.0.1').pathname; }
    catch { response.writeHead(400).end('bad URL'); return; }
    const name = decodeURIComponent(pathname).replace(/^\//u, '');
    const pin = byName.get(name);
    if (request.method !== 'GET' || !pin || pathname !== `/${pin.name}`) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('not found');
      return;
    }
    const body = fs.readFileSync(path.join(buildDir, pin.name));
    response.writeHead(200, { 'content-length': body.length, 'cache-control': 'no-store', 'content-type': name.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' });
    response.end(body);
  });
  return { server, pins };
}

function listenLoopback(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      const address = server.address();
      if (!address || address.address !== '127.0.0.1') { server.close(() => {}); reject(new Error('LOOPBACK_BIND_VERIFICATION_FAILED')); return; }
      resolve(address.port);
    });
  });
}

module.exports = {
  BUILD, KEY, PINS, assertActiveWizardScreen, createPinnedServer, firstMapProofError,
  forbiddenActionSelector, hostRun, inspectStartControl, listenLoopback, locateExactlyOne,
  namedCivCard, norm, safeClick, safeClickMatched, selectedCivLabel, unavailable, verifyBuild,
};

if (require.main === module) {
  if (process.argv[2] === '--host-run') void hostRun();
  else if (process.argv[2] === '--offline-check') {
    const pins = verifyBuild();
    process.stdout.write(`${JSON.stringify({ taskKey: KEY, result: 'PASS_OFFLINE_BUILD_PINS', chromeLaunched: false, hostTransportUsed: false, buildPins: pins }, null, 2)}\n`);
  } else {
    process.stderr.write('Usage: node entry.cjs --offline-check | --host-run\n');
    process.exitCode = 2;
  }
}
