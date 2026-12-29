'use strict';

const assert = require('node:assert/strict');

function parseCityCount(text) {
  if (typeof text !== 'string') return null;
  const match = text.match(/(?:^|\D)(\d+)\s+(?:miasto|miasta|miast)(?:\b|$)/i);
  return match ? Number(match[1]) : null;
}

function selectCompatibleSlot(rows, expectedCities, requestedLabel) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('NO_SAVE_SLOTS: public load menu contains no save rows');
  if (!Number.isInteger(expectedCities) || expectedCities < 1) throw new Error('INVALID_EXPECTED_CITY_COUNT');
  const parsed = rows.map((row) => ({
    slotId: String(row.slotId || ''),
    label: String(row.label || ''),
    cities: Number.isInteger(row.cities) ? row.cities : parseCityCount(String(row.context || '')),
  }));
  const matches = parsed.filter((row) => row.cities === expectedCities && (!requestedLabel || row.label === requestedLabel || row.slotId === requestedLabel));
  if (matches.length === 0) {
    const observed = parsed.map((row) => `${row.label || row.slotId || '(unnamed)'}=${row.cities ?? 'unknown'}`).join(', ');
    throw new Error(`NO_COMPATIBLE_SAVE: expected ${expectedCities} cities; observed ${observed || 'no readable city counts'}`);
  }
  if (matches.length > 1) throw new Error(`AMBIGUOUS_COMPATIBLE_SAVE: ${matches.map((row) => row.label || row.slotId).join(', ')}; pass --slot-label`);
  if (!matches[0].slotId) throw new Error('INVALID_SAVE_ROW: missing slot id');
  return matches[0];
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--offline-test') { out.offlineTest = true; continue; }
    if (arg.startsWith('--') && argv[i + 1] && !argv[i + 1].startsWith('--')) {
      out[arg.slice(2)] = argv[++i];
    } else throw new Error(`Unknown or incomplete argument: ${arg}`);
  }
  return out;
}

function runOfflineTests() {
  const eligible = selectCompatibleSlot([
    { slotId: 'save-42', label: 'Kampania testowa 42', context: 'Kontynenty · Rzym · 14 jednostek / 42 miasta' },
    { slotId: 'save-12', label: 'Kampania testowa 12', context: 'Pangea · Rzym · 4 jednostki / 12 miast' },
  ], 42, 'Kampania testowa 42');
  assert.equal(eligible.slotId, 'save-42');
  assert.equal(eligible.cities, 42);
  assert.throws(() => selectCompatibleSlot([], 42), /NO_SAVE_SLOTS/);
  assert.throws(() => selectCompatibleSlot([{ slotId: 'save-12', label: '12 cities', context: 'Rzym · 12 miast' }], 42), /NO_COMPATIBLE_SAVE/);
  assert.throws(() => selectCompatibleSlot([{ slotId: 'x', label: 'bad', context: 'no city count' }], 42), /NO_COMPATIBLE_SAVE/);
  assert.throws(() => selectCompatibleSlot([
    { slotId: 'a', label: 'duplicate', context: 'Rzym · 42 miasta' },
    { slotId: 'b', label: 'duplicate', context: 'Rzym · 42 miasta' },
  ], 42), /AMBIGUOUS_COMPATIBLE_SAVE/);
  process.stdout.write('PASS_OFFLINE: compatible selection; missing save; incompatible count; unreadable count; ambiguous candidates\n');
}

async function runHost(args) {
  const modulePath = process.env.C22_PLAYWRIGHT_MODULE;
  if (!modulePath || !require('node:fs').existsSync(modulePath)) throw new Error('C22_PLAYWRIGHT_MODULE must point to the host-provided absolute playwright-core module');
  if (!args.endpoint || !/^https?:\/\//i.test(args.endpoint)) throw new Error('--endpoint must be the host CDP HTTP endpoint');
  const expectedCities = Number(args['expected-cities']);
  if (!Number.isInteger(expectedCities) || expectedCities < 1) throw new Error('--expected-cities must be a positive integer');
  const { chromium } = require(modulePath);
  const browser = await chromium.connectOverCDP(args.endpoint);
  const context = browser.contexts()[0];
  if (!context) throw new Error('NO_PUBLIC_BROWSER_CONTEXT');
  const page = context.pages()[0];
  if (!page) throw new Error('NO_PUBLIC_GAME_PAGE');
  const loadMenuButton = page.getByRole('button', { name: 'Wczytaj grę', exact: true }).first();
  if (await loadMenuButton.count() !== 1) throw new Error('PUBLIC_LOAD_BUTTON_NOT_UNIQUE');
  if (!(await loadMenuButton.isEnabled())) throw new Error('NO_SAVE_SLOTS: public menu load button is disabled');
  await loadMenuButton.click();
  const dialog = page.getByRole('dialog', { name: 'Wczytaj grę', exact: true });
  await dialog.waitFor({ state: 'visible', timeout: 15000 });
  const rows = await page.locator('.civ-sl-row').evaluateAll((els) => els.map((el) => ({
    slotId: el.dataset.slot || '',
    label: el.querySelector('.civ-sl-row-title')?.textContent?.trim() || '',
    context: el.querySelectorAll('.civ-sl-row-meta')[1]?.textContent?.trim() || '',
  })));
  const selected = selectCompatibleSlot(rows, expectedCities, args['slot-label']);
  const row = page.locator('.civ-sl-row').filter({ hasText: selected.label }).first();
  await row.click();
  await page.waitForFunction((id) => {
    const el = document.querySelector(`.civ-sl-row[data-slot="${CSS.escape(id)}"]`);
    return !!el && el.classList.contains('sel');
  }, selected.slotId, { timeout: 5000 });
  const chosenButton = dialog.getByRole('button', { name: 'Wczytaj', exact: true });
  if (await chosenButton.count() !== 1 || !(await chosenButton.isEnabled())) throw new Error('SELECTED_SLOT_NOT_LOADABLE');
  await chosenButton.click();
  await dialog.waitFor({ state: 'hidden', timeout: 30000 });
  process.stdout.write(JSON.stringify({ result: 'SELECTED_FROM_PUBLIC_MENU', slotId: selected.slotId, label: selected.label, expectedCities, menuReportedCities: selected.cities, note: 'Menu-reported city count matched before load; host runtime outcome must be captured separately.' }, null, 2) + '\n');
  // Do not call browser.close(): this is the host-owned, shared CDP browser.
}

if (require.main === module) {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (args.offlineTest) runOfflineTests();
    else void runHost(args).then(() => process.exit(0), (err) => { process.stderr.write(`${err.message}\n`); process.exit(1); });
  } catch (err) {
    process.stderr.write(`${err.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { parseCityCount, selectCompatibleSlot };
