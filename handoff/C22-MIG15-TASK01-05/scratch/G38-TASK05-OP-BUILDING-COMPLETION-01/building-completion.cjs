'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KEY = 'C22/MIG15/TASK05/G38/OP/BUILDING-COMPLETION/01';
const BASELINE = 'G37 seq8343 queue-action-driver.cjs sha256 1913cdade32cf4341ae6860d50a0b69672950c9f4252a19906a953bcc7493301';
const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const fail = message => { throw new Error(message); };

// Host-serialized public DOM reader. The city binding is the unique visible
// heading; owned buildings come only from the public city panel (#cs-owned).
function readPublicCity() {
  const visible = element => Boolean(element && element.getClientRects().length);
  const text = element => clean(element?.textContent);
  const headings = [...document.querySelectorAll('h1,h2,h3,[role="heading"]')]
    .filter(visible).map(text).filter(Boolean);
  const ownedBuildings = [...document.querySelectorAll('#cs-owned .bld-owned-row .bld-owned-name')]
    .filter(visible).map(text).filter(Boolean);
  const queue = [...document.querySelectorAll('#cs-build .qitem[data-queue-idx], #cs-prod .qitem[data-queue-idx]')]
    .filter(visible).map(row => ({
      index: Number(row.getAttribute('data-queue-idx')),
      label: text(row.querySelector(':scope > span:not(.qitem-grip):not(.qitem-ic):not(.qitem-cost):not(.qitem-eta)')),
    }));
  const saveRows = [...document.querySelectorAll('.civ-sl-row[data-slot]')].filter(visible).map(row => ({
    slot: row.getAttribute('data-slot'),
    label: text(row.querySelector('.civ-sl-row-title')),
  }));
  const dialogs = [...document.querySelectorAll('.civ-sl[role="dialog"]')].filter(visible).map(d => clean(d.getAttribute('aria-label')));
  return { headings, ownedBuildings, queue, saveRows, dialogs };
}

function uniqueCity(state, city) {
  if (!state || !Array.isArray(state.headings) || !Array.isArray(state.ownedBuildings) || !Array.isArray(state.queue)) fail('BLOCK: public city snapshot is incomplete');
  const matches = state.headings.filter(x => clean(x) === clean(city));
  if (matches.length !== 1) fail(`BLOCK: expected city heading must be visible exactly once (found ${matches.length})`);
}

function bindBefore(state, spec) {
  if (!spec || !clean(spec.city) || !clean(spec.building) || !clean(spec.queueLabel) || !Number.isInteger(spec.queueIndex) || spec.queueIndex < 0) fail('BLOCK: city, building, queue label and queue index are required');
  uniqueCity(state, spec.city);
  const rows = state.queue.filter(row => row.index === spec.queueIndex && clean(row.label) === clean(spec.queueLabel));
  if (rows.length !== 1) fail(`BLOCK: production row must match exactly once in the requested city (found ${rows.length})`);
  const existing = state.ownedBuildings.filter(name => clean(name) === clean(spec.building)).length;
  return { city: clean(spec.city), building: clean(spec.building), queueLabel: clean(spec.queueLabel), queueIndex: spec.queueIndex, beforeCount: existing };
}

function validatePhase(state, bound, phase) {
  uniqueCity(state, bound.city);
  const count = state.ownedBuildings.filter(name => clean(name) === clean(bound.building)).length;
  if (count <= bound.beforeCount) fail(`FAIL: ${phase} does not show a new ${bound.building} in ${bound.city}`);
  return { city: bound.city, building: bound.building, beforeCount: bound.beforeCount, observedCount: count, added: count - bound.beforeCount };
}

function validateCompletion(before, afterProduction, afterReload, spec) {
  const bound = before.bound || before;
  if (!bound.city || !bound.building || !Number.isInteger(bound.queueIndex)) fail('BLOCK: pre-production binding missing');
  uniqueCity(afterProduction, bound.city);
  const rowStillVisible = afterProduction.queue.some(row => row.index === bound.queueIndex && clean(row.label) === clean(bound.queueLabel));
  if (rowStillVisible) fail('BLOCK: bound production row remains visible; completion is not established');
  const production = validatePhase(afterProduction, bound, 'afterProduction');
  const reread = validatePhase(afterReload, bound, 'afterReload');
  if (afterReload.saveSlot !== spec.saveSlot) fail('FAIL: save reread did not identify the exact requested slot');
  if (reread.observedCount < production.observedCount) fail('FAIL: saved reload lost the building observed after production');
  return { taskKey: KEY, verdict: 'PUBLIC_BUILDING_COMPLETION_AND_SAVE_REREAD_OBSERVED', bound, production, reread, saveSlot: spec.saveSlot };
}

function offlineTest() {
  const beforeState = { headings: ['Ravenna'], ownedBuildings: ['Granary'], queue: [{ index: 0, label: 'Library' }] };
  const bound = bindBefore(beforeState, { city: 'Ravenna', building: 'Library', queueLabel: 'Library', queueIndex: 0 });
  const good = { headings: ['Ravenna'], ownedBuildings: ['Granary', 'Library'], queue: [] };
  const goodReload = { ...good, saveSlot: 'slot-42' };
  const accepted = validateCompletion({ bound }, good, goodReload, { saveSlot: 'slot-42' });
  const rejects = (fn, re) => { try { fn(); return false; } catch (error) { return re.test(error.message); } };
  const cancelledRejected = rejects(() => validateCompletion({ bound }, { ...beforeState, queue: [] }, { ...beforeState, queue: [], saveSlot: 'slot-42' }, { saveSlot: 'slot-42' }), /does not show a new/);
  const differentCityRejected = rejects(() => validateCompletion({ bound }, { ...good, headings: ['Florence'] }, goodReload, { saveSlot: 'slot-42' }), /city heading/);
  const queueDisappearanceRejected = rejects(() => validateCompletion({ bound }, { ...beforeState, queue: [] }, { ...beforeState, queue: [], saveSlot: 'slot-42' }, { saveSlot: 'slot-42' }), /does not show a new/);
  const wrongReloadSlotRejected = rejects(() => validateCompletion({ bound }, good, { ...goodReload, saveSlot: 'slot-other' }, { saveSlot: 'slot-42' }), /exact requested slot/);
  if (![cancelledRejected, differentCityRejected, queueDisappearanceRejected, wrongReloadSlotRejected].every(Boolean)) fail('offline negative test failed');
  return { taskKey: KEY, verdict: 'OFFLINE_PASS', checks: ['cancelled queue row without building rejected', 'different city heading rejected', 'queue disappearance alone rejected', 'wrong save reread slot rejected', 'synthetic exact-city production and save reread accepted'], example: accepted, browserUsed: false };
}

function env(name) { if (!process.env[name]) fail(`BLOCK: missing ${name}`); return process.env[name]; }
function loadPlaywright() {
  const modulePath = env('C22_PLAYWRIGHT_MODULE');
  if (!path.isAbsolute(modulePath)) fail('BLOCK: C22_PLAYWRIGHT_MODULE must be an absolute host-provided path');
  const pw = require(require.resolve(modulePath));
  if (!pw.chromium?.connectOverCDP) fail('BLOCK: Playwright Core chromium.connectOverCDP missing');
  return pw;
}
async function findGamePage(browser) {
  const pages = browser.contexts().flatMap(c => c.pages());
  const page = pages.find(p => /\/gra\//.test(p.url()));
  if (!page) fail('BLOCK: existing host tab for /gra/ was not found');
  return page;
}
async function capture(page) { return page.evaluate(readPublicCity); }
function parseSpec() {
  return { city: env('C22_EXPECTED_CITY'), building: env('C22_EXPECTED_BUILDING'), queueLabel: env('C22_QUEUE_LABEL'), queueIndex: Number(env('C22_QUEUE_INDEX')), saveLabel: env('C22_SAVE_LABEL') };
}
function outputPath() {
  const dir = path.resolve(__dirname);
  const output = path.resolve(process.env.C22_BUILDING_COMPLETION_OUTPUT || path.join(dir, 'host-result.json'));
  if (!output.startsWith(dir + path.sep)) fail('BLOCK: output path must remain inside this new task directory');
  return output;
}
function writeOutput(data) {
  const output = outputPath();
  fs.writeFileSync(output, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
  const bytes = fs.readFileSync(output);
  return { output, bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
}
async function saveAndReload(page, label) {
  await page.keyboard.press('Escape').catch(() => {});
  const saveOpen = page.locator('button[data-act="save"]:visible');
  if (await saveOpen.count() !== 1) fail('BLOCK: public Save button must be visible exactly once');
  await saveOpen.click();
  const dialog = page.locator('.civ-sl[role="dialog"]');
  await dialog.waitFor({ state: 'visible', timeout: 10000 });
  const input = dialog.locator('#civ-sl-name');
  await input.fill(label);
  const exact = (await input.inputValue()).trim();
  if (exact !== label) fail('BLOCK: save label did not remain exact');
  if ((await page.locator('.civ-sl-row .civ-sl-row-title').allTextContents()).some(x => clean(x) === clean(label))) fail('BLOCK: save label already exists; refusing overwrite');
  const save = dialog.locator('button').filter({ hasText: /^Zapisz$/ });
  if (await save.count() !== 1) fail('BLOCK: public Save control missing or ambiguous');
  await save.click();
  await dialog.waitFor({ state: 'detached', timeout: 30000 });
  await page.keyboard.press('Escape').catch(() => {});
  const loadOpen = page.locator('button[data-act="load"]:visible');
  if (await loadOpen.count() !== 1) fail('BLOCK: public Load button must be visible exactly once');
  await loadOpen.click();
  const loadDialog = page.locator('.civ-sl[role="dialog"]');
  await loadDialog.waitFor({ state: 'visible', timeout: 10000 });
  const rows = await page.locator('.civ-sl-row[data-slot]').evaluateAll((els, wanted) => els.filter(row => (row.querySelector('.civ-sl-row-title')?.textContent || '').replace(/\s+/g, ' ').trim() === wanted).map(row => row.getAttribute('data-slot')), label);
  if (rows.length !== 1 || !rows[0]) fail(`BLOCK: saved label must resolve to one exact public save slot (found ${rows.length})`);
  const selected = await page.locator('.civ-sl-row[data-slot]').evaluateAll((els, wanted) => {
    const matches = els.filter(row => row.getAttribute('data-slot') === wanted);
    if (matches.length !== 1) return false;
    matches[0].click();
    return true;
  }, rows[0]);
  if (!selected) fail('BLOCK: exact save slot became absent or ambiguous');
  const load = loadDialog.locator('button').filter({ hasText: /^Wczytaj$/ });
  if (await load.count() !== 1) fail('BLOCK: public Load control missing or ambiguous');
  await load.click();
  await loadDialog.waitFor({ state: 'detached', timeout: 30000 });
  await page.waitForTimeout(3000);
  return rows[0];
}
async function hostRun(mode) {
  const spec = parseSpec();
  const pw = loadPlaywright();
  const browser = await pw.chromium.connectOverCDP(process.env.C22_CDP_ENDPOINT || 'http://127.0.0.1:9222', { timeout: 15000 });
  try {
    const page = await findGamePage(browser);
    const state = await capture(page);
    if (mode === '--snapshot') {
      const bound = bindBefore(state, spec);
      const pinned = { taskKey: KEY, baseline: BASELINE, phase: 'beforeProduction', bound, state, utc: new Date().toISOString() };
      const meta = writeOutput(pinned);
      process.stdout.write(JSON.stringify({ verdict: 'PUBLIC_PRE_PRODUCTION_SNAPSHOT_CAPTURED', ...meta }, null, 2) + '\n');
      return;
    }
    if (mode !== '--observe-completion') fail('Usage: --offline-test | --snapshot | --observe-completion');
    const before = JSON.parse(fs.readFileSync(path.resolve(env('C22_BEFORE_STATE_JSON')), 'utf8'));
    if (before.taskKey !== KEY || before.baseline !== BASELINE || before.phase !== 'beforeProduction') fail('BLOCK: before snapshot key, baseline or phase mismatch');
    if (before.bound.city !== clean(spec.city) || before.bound.building !== clean(spec.building) || before.bound.queueLabel !== clean(spec.queueLabel) || before.bound.queueIndex !== spec.queueIndex) fail('BLOCK: current expected city/building/queue differs from pinned pre-production binding');
    const deadline = Date.now() + 180000;
    let afterProduction;
    while (Date.now() < deadline) {
      await page.waitForTimeout(1000);
      const current = await capture(page);
      uniqueCity(current, before.bound.city);
      const queuePresent = current.queue.some(row => row.index === before.bound.queueIndex && clean(row.label) === before.bound.queueLabel);
      const buildings = current.ownedBuildings.filter(name => clean(name) === before.bound.building).length;
      if (!queuePresent && buildings > before.bound.beforeCount) { afterProduction = current; break; }
    }
    if (!afterProduction) fail('BLOCK: production evidence not observed; cancellation or queue disappearance alone cannot pass');
    const saveSlot = await saveAndReload(page, spec.saveLabel);
    const afterReload = await capture(page);
    afterReload.saveSlot = saveSlot;
    const verdict = validateCompletion(before, afterProduction, afterReload, { saveSlot });
    const meta = writeOutput({ taskKey: KEY, baseline: BASELINE, verdict, afterProduction, afterReload, utc: new Date().toISOString(), runtimeClaim: 'host observation only; independent evaluation required' });
    process.stdout.write(JSON.stringify({ ...verdict, ...meta }, null, 2) + '\n');
  } finally { await browser.close().catch(() => {}); }
}

if (require.main === module) {
  try {
    const mode = process.argv[2];
    if (mode === '--offline-test') process.stdout.write(JSON.stringify(offlineTest(), null, 2) + '\n');
    else hostRun(mode).catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
  } catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
}

module.exports = { KEY, BASELINE, readPublicCity, bindBefore, validateCompletion, offlineTest };
