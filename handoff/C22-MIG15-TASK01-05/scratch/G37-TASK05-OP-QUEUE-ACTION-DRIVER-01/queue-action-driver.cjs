'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KEY = 'C22/MIG15/TASK05/G37/OP/QUEUE-ACTION-DRIVER/01';
const OBSERVER_PATH = path.resolve(__dirname, '../G35-TASK05-OP-POST-PRODUCTION-OBSERVER-01/post-production-observer.cjs');
const fail = message => { throw new Error(message); };
const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();

// Selectors below are backed by the pinned build's matching source: cityPanel.ts
// (.qitem[data-recruit-idx], .qitem[data-queue-idx], .bld-owned-row) and
// saveLoadDialog.ts (.civ-sl-row[data-slot], #civ-sl-name, .civ-sl-primary).
function readPublicState() {
  const visible = element => Boolean(element && element.getClientRects().length);
  const text = element => clean(element?.textContent);
  const rowLabel = row => text(row.querySelector(':scope > span:not(.qitem-grip):not(.qitem-ic):not(.qitem-cost):not(.qitem-eta)'));
  const queue = [...document.querySelectorAll('#cs-prod .qitem[data-queue-idx], #cs-build .qitem[data-queue-idx]')]
    .filter(visible).map(row => ({ index: Number(row.getAttribute('data-queue-idx')), label: rowLabel(row), kind: 'production' }));
  const recruitment = [...document.querySelectorAll('.qitem[data-recruit-idx]')]
    .filter(visible).map(row => ({ index: Number(row.getAttribute('data-recruit-idx')), label: rowLabel(row), kind: 'recruitment' }));
  const units = [...document.querySelectorAll('.ash-card[data-unit]')].filter(visible).map(row => ({ id: row.getAttribute('data-unit'), label: text(row.querySelector('.ash-card-name,.ash-card-commander-type')) || text(row) }));
  const buildings = [...document.querySelectorAll('#cs-owned .bld-owned-row .bld-owned-name')].filter(visible).map(row => text(row));
  const saves = [...document.querySelectorAll('.civ-sl-row[data-slot]')].filter(visible).map(row => ({ slot: row.getAttribute('data-slot'), label: text(row.querySelector('.civ-sl-row-title')), selected: row.classList.contains('sel') }));
  const dialogs = [...document.querySelectorAll('.civ-sl[role="dialog"]')].filter(visible).map(d => clean(d.getAttribute('aria-label')));
  return { queue, recruitment, units, buildings, saves, dialogs };
}

function exactOne(items, predicate, what) {
  const found = items.filter(predicate);
  if (found.length !== 1) fail(`BLOCK: ${what} must match exactly one visible public UI element (found ${found.length})`);
  return found[0];
}

function validateCancelTarget(state, spec) {
  if (!Number.isInteger(spec.index) || spec.index < 0 || !clean(spec.label)) fail('BLOCK: cancel requires a nonnegative index and exact visible label');
  const rows = spec.kind === 'recruitment' ? state.recruitment : state.queue;
  const row = exactOne(rows, item => item.index === spec.index && clean(item.label) === clean(spec.label), 'cancel target');
  return row;
}

function validateSlot(state, slot) {
  if (!clean(slot)) fail('BLOCK: exact slot id is required');
  return exactOne(state.saves, item => item.slot === slot, 'save slot');
}

function completionMarker(before, after, spec) {
  if (!spec || !['unit', 'building'].includes(spec.kind) || !clean(spec.label)) fail('BLOCK: completion marker needs kind unit|building and exact visible label');
  const key = spec.kind === 'unit' ? 'units' : 'buildings';
  const count = list => list.filter(x => clean(typeof x === 'string' ? x : x.label) === clean(spec.label)).length;
  const oldCount = count(before[key]);
  const newCount = count(after[key]);
  return { kind: spec.kind, label: clean(spec.label), beforeCount: oldCount, afterCount: newCount, independentlyObserved: newCount > oldCount };
}

function checkQueueCompletion(before, after, spec) {
  const marker = completionMarker(before, after, spec);
  const rows = spec.queueKind === 'recruitment' ? after.recruitment : after.queue;
  const rowGone = !rows.some(row => row.index === spec.queueIndex && clean(row.label) === clean(spec.queueLabel));
  if (!marker.independentlyObserved) fail('BLOCK: visible produced unit/building completion marker did not increase; queue disappearance alone is insufficient');
  if (!rowGone) fail('BLOCK: completed production queue row remains visible');
  return { marker, rowGone, verdict: 'PUBLIC_COMPLETION_AND_QUEUE_TRANSITION_OBSERVED' };
}

function offlineTest() {
  const before = { queue: [{ index: 1, label: 'Swordsman' }], recruitment: [{ index: 0, label: 'Scout' }], units: [], buildings: ['Granary'], saves: [{ slot: 'save-a', label: 'A', selected: true }] };
  const after = { ...before, queue: [], units: [{ id: 'unit-7', label: 'Swordsman' }] };
  let cancelWrongSlotRejected = false;
  try { validateCancelTarget(before, { kind: 'production', index: 0, label: 'Swordsman' }); } catch (e) { cancelWrongSlotRejected = /cancel target/.test(e.message); }
  if (!cancelWrongSlotRejected) fail('offline test failed to reject cancel at wrong queue slot');
  let wrongSaveSlotRejected = false;
  try { validateSlot(before, 'save-b'); } catch (e) { wrongSaveSlotRejected = /save slot/.test(e.message); }
  if (!wrongSaveSlotRejected) fail('offline test failed to reject wrong load slot');
  const result = checkQueueCompletion(before, after, { kind: 'unit', label: 'Swordsman', queueIndex: 1, queueLabel: 'Swordsman' });
  let disappearanceAloneRejected = false;
  try { checkQueueCompletion(before, { ...before, queue: [] }, { kind: 'unit', label: 'Swordsman', queueIndex: 1, queueLabel: 'Swordsman' }); } catch (e) { disappearanceAloneRejected = /completion marker/.test(e.message); }
  if (!disappearanceAloneRejected) fail('offline test failed to reject queue disappearance without independent completion marker');
  return { taskKey: KEY, verdict: 'OFFLINE_PASS', checks: ['wrong cancellation index rejected', 'wrong save/load slot rejected', 'independent production marker accepted', 'row disappearance alone rejected'], example: result, browserUsed: false };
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
async function snapshot(page) { return page.evaluate(readPublicState); }

async function cancelAction(page, kind, index, label) {
  const selector = kind === 'recruitment' ? `.qitem[data-recruit-idx="${index}"]` : `.qitem[data-queue-idx="${index}"]`;
  const check = await page.evaluate(({ selector, label, kind }) => {
    const rows = [...document.querySelectorAll(selector)].filter(e => e.getClientRects().length);
    const rowLabel = row => (row.querySelector(':scope > span:not(.qitem-grip):not(.qitem-ic):not(.qitem-cost):not(.qitem-eta)')?.textContent || '').replace(/\s+/g, ' ').trim();
    return rows.filter(e => rowLabel(e) === label).length;
  }, { selector, label, kind });
  if (check !== 1) fail(`BLOCK: cancel target selector/label matched ${check} visible rows`);
  const row = page.locator(selector);
  const cancel = kind === 'recruitment'
    ? row.getByRole('button', { name: new RegExp(`Usuń.*${label}`) })
    : row.locator('button[title^="Usuń z kolejki"]');
  if (await cancel.count() !== 1) fail('BLOCK: cancel button is missing or ambiguous');
  await cancel.click();
  return { action: 'cancel', kind, index, label };
}

async function saveAction(page, label) {
  if (await page.locator('.civ-sl[role="dialog"]').count() !== 1) fail('BLOCK: open the public save dialog before --save');
  await page.locator('#civ-sl-name').fill(label);
  const button = page.locator('.civ-sl[role="dialog"] button').filter({ hasText: /^Zapisz$/ });
  if (await button.count() !== 1) fail('BLOCK: save button missing or ambiguous');
  await button.click();
  await page.locator('.civ-sl[role="dialog"]').waitFor({ state: 'detached', timeout: 30000 });
  return { action: 'save', label };
}

async function loadAction(page, slot) {
  const state = await snapshot(page);
  validateSlot(state, slot);
  const selected = await page.locator('.civ-sl-row[data-slot]').evaluateAll((rows, wanted) => {
    const matches = rows.filter(row => row.getAttribute('data-slot') === wanted);
    if (matches.length !== 1) return false;
    matches[0].click();
    return true;
  }, slot);
  if (!selected) fail('BLOCK: exact load slot became absent or ambiguous');
  const load = page.locator('.civ-sl[role="dialog"] button').filter({ hasText: /^Wczytaj$/ });
  if (await load.count() !== 1) fail('BLOCK: load button missing or ambiguous');
  await load.click();
  await page.locator('.civ-sl[role="dialog"]').waitFor({ state: 'detached', timeout: 30000 });
  return { action: 'load', slot };
}

async function hostRun() {
  const endpoint = env('C22_CDP_ENDPOINT');
  const pw = loadPlaywright();
  const browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
  try {
    const page = await findGamePage(browser);
    let action;
    const mode = process.argv[2];
    const observer = require(OBSERVER_PATH);
    if (mode === '--cancel-production') action = await cancelAction(page, 'production', Number(env('C22_QUEUE_INDEX')), env('C22_QUEUE_LABEL'));
    else if (mode === '--cancel-recruitment') action = await cancelAction(page, 'recruitment', Number(env('C22_QUEUE_INDEX')), env('C22_QUEUE_LABEL'));
    else if (mode === '--save') action = await saveAction(page, env('C22_SAVE_LABEL'));
    else if (mode === '--load') action = await loadAction(page, env('C22_SAVE_SLOT'));
    else if (!['--observe-completion', '--snapshot'].includes(mode)) fail('Usage: --cancel-production | --cancel-recruitment | --save | --load | --snapshot | --observe-completion');
    const publicState = await snapshot(page);
    const out = { taskKey: KEY, action: action ?? { action: mode.slice(2) }, publicState, g35Snapshot: await page.evaluate(observer.readPublicPanel), utc: new Date().toISOString() };
    if (mode === '--observe-completion') {
      const beforePath = path.resolve(env('C22_BEFORE_STATE_JSON'));
      const before = JSON.parse(fs.readFileSync(beforePath, 'utf8'));
      const queueKind = process.env.C22_QUEUE_KIND || 'production';
      out.completion = checkQueueCompletion(before.publicState ?? before, publicState, { kind: env('C22_COMPLETION_KIND'), label: env('C22_COMPLETION_LABEL'), queueKind, queueIndex: Number(env('C22_QUEUE_INDEX')), queueLabel: env('C22_QUEUE_LABEL') });
      const beforeG35 = before.g35Snapshot;
      if (!beforeG35) fail('BLOCK: before-state file lacks g35Snapshot; create it with --snapshot on the host');
      if (queueKind !== 'recruitment') fail('BLOCK: G35 observer handoff currently binds recruitment queue rows; use C22_QUEUE_KIND=recruitment or record a G35 contract gap');
      const bound = observer.bindBefore(beforeG35, { city: env('C22_EXPECTED_CITY'), productionRow: env('C22_QUEUE_LABEL') });
      observer.validateSnapshot(out.g35Snapshot, bound, 'afterProduction');
      if (out.g35Snapshot.queueRows.some(row => clean(row.visibleId) === clean(bound.productionRow))) fail('BLOCK: G35 observer still sees the bound production row');
      out.g35ObserverHandoff = { observerKey: observer.KEY, bound, before: beforeG35, afterProduction: out.g35Snapshot, independentlyObservedCompletion: out.completion.marker, reloadPhase: 'not captured by this command' };
    }
    const outDir = path.resolve(__dirname);
    const output = path.resolve(process.env.C22_QUEUE_DRIVER_OUTPUT || path.join(outDir, 'host-result.json'));
    if (!output.startsWith(outDir + path.sep)) fail('BLOCK: output path must stay in this new task directory');
    fs.writeFileSync(output, JSON.stringify(out, null, 2) + '\n', { flag: 'wx' });
    const bytes = fs.readFileSync(output);
    process.stdout.write(JSON.stringify({ verdict: mode === '--observe-completion' ? out.completion.verdict : 'ACTION_ISSUED_PUBLIC_UI', output, bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') }, null, 2) + '\n');
  } finally { await browser.close(); }
}

if (require.main === module) {
  try {
    if (process.argv.includes('--offline-test')) process.stdout.write(JSON.stringify(offlineTest(), null, 2) + '\n');
    else hostRun().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
  } catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
}

module.exports = { KEY, readPublicState, validateCancelTarget, validateSlot, completionMarker, checkQueueCompletion, offlineTest };
