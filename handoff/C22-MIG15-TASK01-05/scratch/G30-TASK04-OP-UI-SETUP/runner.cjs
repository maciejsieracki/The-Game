'use strict';

// Host-only, no-navigation preparation probe. It attaches to an existing game
// tab and leaves the purchase button untouched. The only UI mutation is draft
// quantity via the rendered increment controls; drafts are cleared on BLOCK.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const TASK_KEY = 'C22/MIG15/TASK04/G30/OP/PARTIAL-PURCHASE-UI-SETUP/01';
const PW_VERSION = '1.56.1';
const OUT = path.resolve(__dirname, 'runs');

function check(condition, message) { if (!condition) throw new Error(`BLOCK: ${message}`); }
function amount(text) {
  const raw = String(text || '').replace(/[^\d-]/g, '');
  return raw ? Number(raw) : NaN;
}
function parseBasket(text) {
  const line = String(text).split(/\r?\n/).find(x => x.includes('Koszyk:'));
  check(line, 'visible basket line missing');
  const parts = line.split('·').map(x => x.trim());
  const gold = /^Koszyk:\s*([\d\s.,-]+)\s*¤\s*\/\s*([\d\s.,-]+)\s*¤$/.exec(parts[0] || '');
  const manpower = /^([\d\s.,-]+)\s+rekrutów\s*\/\s*([\d\s.,-]+)\s+dostępnych$/.exec(parts[1] || '');
  check(gold && manpower, 'visible gold/manpower resource limits are unreadable');
  const stocks = {};
  for (const token of parts.slice(2)) {
    const m = /^(.*?)\s+([\d\s.,-]+)\s*\/\s*([\d\s.,-]+)$/.exec(token);
    check(m, `visible stock limit is unreadable: ${token}`);
    stocks[m[1].trim()] = { needed: amount(m[2]), available: amount(m[3]) };
  }
  const result = {
    goldNeeded: amount(gold[1]), goldAvailable: amount(gold[2]),
    manpowerNeeded: amount(manpower[1]), manpowerAvailable: amount(manpower[2]), stocks,
  };
  check([result.goldNeeded, result.goldAvailable, result.manpowerNeeded, result.manpowerAvailable].every(Number.isFinite), 'visible gold/manpower balance is not numeric');
  check(Object.values(stocks).every(x => Number.isFinite(x.needed) && Number.isFinite(x.available)), 'visible stock balance is not numeric');
  return result;
}
function affordableCap(requested, basket) {
  const caps = [];
  for (const [needed, available, label] of [
    [basket.goldNeeded, basket.goldAvailable, 'gold'],
    [basket.manpowerNeeded, basket.manpowerAvailable, 'manpower'],
    ...Object.entries(basket.stocks).map(([name, v]) => [v.needed, v.available, `stock:${name}`]),
  ]) {
    if (needed === 0) continue;
    check(needed > 0 && available >= 0, `${label} quote invalid`);
    const perUnit = needed / requested;
    caps.push({ resource: label, perUnit, available, cap: Math.max(0, Math.floor(available / perUnit + 1e-9)) });
  }
  return { maxAffordable: Math.min(requested, ...caps.map(x => x.cap)), caps };
}
function expectedOutcome({ expectedCities, actualCities, panelVisible, expectedBlocked }) {
  if (expectedBlocked === 'insufficient-cities') return { status: actualCities < expectedCities ? 'EXPECTED_BLOCK' : 'FAIL_NEGATIVE_PRECONDITION', reason: `cities ${actualCities}/${expectedCities}` };
  if (expectedBlocked === 'hidden-panel') return { status: panelVisible ? 'FAIL_NEGATIVE_PRECONDITION' : 'EXPECTED_BLOCK', reason: 'panel visibility guard' };
  if (actualCities !== expectedCities) return { status: 'BLOCK', reason: `expected exactly ${expectedCities} cities; observed ${actualCities}` };
  if (!panelVisible) return { status: 'BLOCK', reason: 'recruitment panel is hidden' };
  return { status: 'CONTINUE' };
}
function contractCheck() {
  const source = fs.readFileSync(__filename, 'utf8');
  for (const token of ['connectOverCDP', 'G30_HOST_FLOCK_HELD', 'G30_CDP_ENDPOINT', 'playerCityIds', 'data-erp="inc"', 'data-erp="qty"', 'data-erp-summary', 'data-erp="go-all"', 'EXPECTED_BLOCK', 'No browser navigation']) {
    check(source.includes(token), `runner contract lacks ${token}`);
  }
  check(source.includes('chromium.connectOverCDP('), 'runner must attach to existing host Chrome');
  const forbiddenNavigation = 'page.' + 'goto' + '(';
  check(!source.includes(forbiddenNavigation), 'runner must not navigate');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8').replace(/^\uFEFF/, ''));
  check(pkg.dependencies['playwright-core'] === PW_VERSION, 'playwright-core pin mismatch');
  const twelve = expectedOutcome({ expectedCities: 42, actualCities: 12, panelVisible: true, expectedBlocked: 'insufficient-cities' });
  const hidden = expectedOutcome({ expectedCities: 12, actualCities: 12, panelVisible: false, expectedBlocked: 'hidden-panel' });
  check(twelve.status === 'EXPECTED_BLOCK' && hidden.status === 'EXPECTED_BLOCK', 'negative guard oracle failed');
  const cap = affordableCap(12, { goldNeeded: 120, goldAvailable: 110, manpowerNeeded: 24, manpowerAvailable: 24, stocks: {} });
  check(cap.maxAffordable === 11, 'resource-limit oracle must identify exactly one unaffordable unit');
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false, navigation: false, negativeGuards: [twelve, hidden], playwrightCore: PW_VERSION }, null, 2) + '\n');
}
function outputDir() {
  fs.mkdirSync(OUT, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:.]/g, '');
  const dir = path.join(OUT, `${stamp}-${crypto.randomBytes(3).toString('hex')}`);
  fs.mkdirSync(dir, { recursive: false });
  return dir;
}
async function hostPrepare(expectedCities, expectedBlocked) {
  const report = { taskKey: TASK_KEY, status: 'BLOCK', mode: 'existing-host-chrome-cdp-no-navigation', expectedCities, expectedBlocked: expectedBlocked || null, startedUtc: new Date().toISOString(), navigation: false, purchaseClicked: false, result: null };
  const dir = outputDir();
  const save = () => fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  let browser;
  let page = null;
  let unit = null;
  try {
    check(process.env.G30_HOST_FLOCK_HELD === '1', 'shared host lock declaration missing');
    check(process.env.G30_CDP_ENDPOINT, 'existing host CDP endpoint missing');
    const pw = require(path.join(__dirname, 'node_modules', 'playwright-core'));
    browser = await pw.chromium.connectOverCDP(process.env.G30_CDP_ENDPOINT, { timeout: 15000 });
    const context = browser.contexts()[0];
    check(context, 'attached host Chrome has no context');
    const pages = context.pages();
    for (const candidate of pages) {
      const supported = await candidate.evaluate(() => !!window.__empireRecruitTestDebug);
      if (supported) { page = candidate; break; }
    }
    check(page, 'no already-open game page with read-only recruitment observer; no navigation attempted');
    const D = (fn, ...args) => page.evaluate(([f, a]) => window.__empireRecruitTestDebug[f](...a), [fn, args]);
    const panel = '#civ-empire-recruit-panel';
    const panelVisible = await page.locator(panel).isVisible().catch(() => false);
    const cityIds = await D('playerCityIds');
    check(Array.isArray(cityIds), 'read-only city observer did not return an array');
    const actualCities = cityIds.length;
    const guard = expectedOutcome({ expectedCities, actualCities, panelVisible, expectedBlocked });
    report.observed = { actualCities, expectedCities, panelVisible };
    if (guard.status !== 'CONTINUE') {
      report.status = guard.status;
      report.result = guard;
      save();
      process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: dir, navigation: false, purchaseClicked: false }) + '\n');
      return;
    }
    const rows = await D('rows');
    check(Array.isArray(rows), 'live recruitment row observer unavailable');
    const candidate = rows.find(x => x.capableCities === expectedCities && Number(x.koszt) > 0);
    check(candidate, `no live unit row capable in exactly ${expectedCities} cities`);
    const unitSel = `${panel} [data-unit="${String(candidate.id).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`;
    unit = page.locator(unitSel);
    check(await unit.isVisible().catch(() => false), `candidate card is not visible: ${candidate.id}`);
    check(await unit.locator('[data-erp="qty"]').count() === 1, 'visible quantity control missing');
    check(await unit.locator('[data-erp="inc"]').count() === 1, 'visible increment control missing');
    const oldQty = Number(await unit.locator('[data-erp="qty"]').inputValue());
    check(Number.isInteger(oldQty) && oldQty >= 0, 'draft quantity is unreadable');
    check(oldQty === 0, 'draft must be empty before preparation');
    for (let i = 0; i < expectedCities; i++) await unit.locator('[data-erp="inc"]').click();
    const draft = Number(await unit.locator('[data-erp="qty"]').inputValue());
    const selected = Number(String(await unit.locator('[data-erp-selected]').textContent()).trim());
    check(draft === expectedCities && selected === expectedCities, `visible quantity mismatch ${draft}/${selected}`);
    const summary = await page.locator(`${panel} [data-erp-summary]`).innerText();
    const basket = parseBasket(summary);
    const affordability = affordableCap(expectedCities, basket);
    const expectedAccepted = expectedCities - 1;
    check(affordability.maxAffordable === expectedAccepted, `live resource cap ${affordability.maxAffordable}, expected ${expectedAccepted}; draft cleared before exit`);
    check(await page.locator(`${panel} [data-erp="go-all"]`).isVisible(), 'purchase control missing; draft cleared before exit');
    report.status = 'PREPARED_NOT_PURCHASED';
    report.result = { unitId: candidate.id, actualCities, panelVisible, draft, selected, basket, affordability, expectedPartialAcceptance: expectedAccepted, publicCounterBeforePurchase: Number(await unit.locator('[data-erp-queued]').textContent()), purchaseClicked: false };
    save();
  } catch (e) {
    report.status = String(e.message || e).includes('FAIL_NEGATIVE_PRECONDITION') ? 'FAIL' : 'BLOCK';
    report.error = String(e && e.stack || e);
    save();
    // Fail-closed cleanup: clear a draft using the visible decrement control;
    // never click the purchase control.
    try {
      if (page && unit && await page.locator('#civ-empire-recruit-panel').isVisible().catch(() => false)) {
        const qty = unit.locator('[data-erp="qty"]');
        const dec = unit.locator('[data-erp="dec"]');
        if (await qty.count() && await dec.count()) {
          let n = Number(await qty.inputValue().catch(() => 0));
          while (Number.isInteger(n) && n > 0) { await dec.click(); n--; }
        }
      }
    } catch { /* preserve original BLOCK; no purchase action is issued */ }
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: dir, navigation: false, purchaseClicked: false }) + '\n');
}

if (process.argv[2] === '--contract-check') contractCheck();
else if (process.argv[2] === '--host-prepare') {
  const n = Number(process.argv[3]);
  const blocked = process.argv[4] || null;
  check([12, 42].includes(n), 'expected city count must be 12 or 42');
  check([null, 'insufficient-cities', 'hidden-panel'].includes(blocked), 'unknown negative case');
  hostPrepare(n, blocked).catch(e => { process.stderr.write(`${e.stack || e}\n`); process.exitCode = 2; });
} else {
  process.stderr.write('usage: node runner.cjs --contract-check | --host-prepare 12|42 [insufficient-cities|hidden-panel]\n');
  process.exitCode = 2;
}
