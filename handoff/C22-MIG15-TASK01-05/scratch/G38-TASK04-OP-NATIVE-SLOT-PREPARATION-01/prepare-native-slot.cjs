'use strict';

// Host-only UI adapter. Attaches to Chrome already opened by the host; it never
// launches a browser, reads/writes IndexedDB directly, or calls game internals.
const path = require('node:path');

const TASK_KEY = 'C22/MIG15/TASK04/G38/OP/NATIVE-SLOT-PREPARATION/01';
const LABEL_PREFIX = 'G38-TASK04-NATIVE-SLOT';

function parseArgs(argv) {
  const out = { cities: null, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--cities') out.cities = Number(argv[++i]);
    else if (argv[i] === '--dry-run') out.dryRun = true;
    else if (argv[i] === '--host-run') out.hostRun = true;
    else if (argv[i] === '--contract-check') out.contractCheck = true;
    else throw new Error(`unknown argument: ${argv[i]}`);
  }
  return out;
}

function validateExpectedCityCount(n) {
  if (n !== 12 && n !== 42) throw new Error('BLOCK: expected city count must be exactly 12 or 42');
}

function validateNewSlot(label, visibleLabels) {
  if (!label || visibleLabels.some(x => String(x).trim().toLocaleLowerCase() === label.trim().toLocaleLowerCase())) {
    throw new Error('BLOCK: target save label already exists; refusing overwrite');
  }
}

function inferCityCount(visibleText) {
  // Only accept an explicit player-city count from a visible UI status string.
  // General totals, source hooks, canvas state and storage are intentionally ignored.
  const patterns = [/(?:miasta\s+gracza|miasta\s+twoje|your\s+cities)\s*[:(]\s*(\d+)/i,
    /(?:miasta\s+gracza|miasta\s+twoje|your\s+cities)\s+(\d+)/i];
  for (const re of patterns) {
    const m = String(visibleText).match(re);
    if (m) return Number(m[1]);
  }
  return null;
}

async function visibleSaveDialog(page) {
  const save = page.locator('button[data-act="save"]:visible').first();
  if (await save.count()) {
    await save.click();
  } else {
    throw new Error('BLOCK: public pause-menu Save button is not visible');
  }
  await page.locator('.civ-sl[role="dialog"][aria-label="Zapisz grę"] #civ-sl-name').waitFor({ state: 'visible', timeout: 10000 });
}

async function verifyEmptyProfileThroughUi(page) {
  await page.keyboard.press('Escape').catch(() => {});
  const load = page.locator('button[data-act="load"]:visible').first();
  if (!(await load.count())) throw new Error('BLOCK: public pause-menu Load button is not visible; cannot verify empty profile');
  if (!(await load.isEnabled())) {
    const title = await load.getAttribute('title');
    if (/brak zapisu/i.test(title || '')) return;
    throw new Error('BLOCK: Load is disabled without the public no-save explanation');
  }
  await load.click();
  const dialog = page.locator('.civ-sl[role="dialog"][aria-label="Wczytaj grę"]');
  await dialog.waitFor({ state: 'visible', timeout: 10000 });
  const rows = dialog.locator('.civ-sl-row');
  const count = await rows.count();
  const empty = await dialog.locator('.civ-sl-empty').isVisible().catch(() => false);
  await page.keyboard.press('Escape').catch(() => {});
  if (count !== 0 || !empty) throw new Error(`BLOCK: profile is not visibly empty (save rows=${count}, empty-state=${empty})`);
}

async function runHost(args) {
  validateExpectedCityCount(args.cities);
  const modulePath = process.env.C22_PLAYWRIGHT_MODULE;
  if (!modulePath || !path.isAbsolute(modulePath)) throw new Error('BLOCK: host must supply absolute C22_PLAYWRIGHT_MODULE');
  const { chromium } = require(modulePath);
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  try {
    const pages = browser.contexts().flatMap(c => c.pages());
    const page = pages.find(p => /^https?:/.test(p.url()) && !/localhost:9222/.test(p.url()));
    if (!page) throw new Error('BLOCK: no existing host game tab found');
    const ui = await page.locator('body').innerText({ timeout: 10000 });
    const actual = inferCityCount(ui);
    if (actual === null) throw new Error('BLOCK: public UI does not expose an unambiguous player-city count; prepare cities in game UI and expose its player city-count view');
    if (actual !== args.cities) throw new Error(`BLOCK: wrong public UI city count; expected ${args.cities}, saw ${actual}`);
    await verifyEmptyProfileThroughUi(page);
    const label = `${LABEL_PREFIX}-${args.cities}-CITIES`;
    await visibleSaveDialog(page);
    const input = page.locator('.civ-sl[aria-label="Zapisz grę"] #civ-sl-name');
    await input.fill(label);
    const currentLabel = (await input.inputValue()).trim();
    const rows = await page.locator('.civ-sl-row .civ-sl-row-title').allTextContents().catch(() => []);
    validateNewSlot(currentLabel, rows);
    if (args.dryRun) return { status: 'READY_UI_ONLY', taskKey: TASK_KEY, expectedCities: args.cities, visibleCities: actual, label, profileEmpty: true, saveNotClicked: true };
    await page.locator('.civ-sl[aria-label="Zapisz grę"] button.civ-sl-primary').click();
    await page.locator('.civ-sl[aria-label="Zapisz grę"]').waitFor({ state: 'hidden', timeout: 15000 });
    return { status: 'UI_ACTION_COMPLETED_UNVERIFIED', taskKey: TASK_KEY, expectedCities: args.cities, visibleCities: actual, label, note: 'UI save was clicked; runtime persistence/result remains unverified until host reads the resulting save via public Load UI.' };
  } finally {
    // Keep host-owned browser and tabs alive.
    await browser.close().catch(() => {});
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.contractCheck) {
    validateExpectedCityCount(12);
    validateExpectedCityCount(42);
    console.log('PASS_OFFLINE_CONTRACT: accepted only requested counts 12/42; UI runtime not run');
    return;
  }
  if (!args.hostRun) throw new Error('BLOCK: select --contract-check or --host-run');
  const result = await runHost(args);
  console.log(JSON.stringify(result, null, 2));
}

module.exports = { TASK_KEY, LABEL_PREFIX, parseArgs, validateExpectedCityCount, validateNewSlot, inferCityCount };
if (require.main === module) main().catch(e => { console.error(String(e && e.stack || e)); process.exitCode = 78; });
