'use strict';

// Defense copy: public-DOM only, build-pinned, no navigation, no purchase.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { fileURLToPath } = require('node:url');
const TASK_KEY = 'C22/MIG15/TASK04/G30/OP/HOST-RUNNER-EXPLICIT-DEPENDENCY/01';
const PW_VERSION = '1.56.1';
const HOST_PW_ROOT = path.resolve(__dirname, '..', 'G30-host-pw1561', 'node_modules', 'playwright-core');
const HOST_PACKAGE_SHA256 = '428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27';
const OUT = path.resolve(__dirname, 'runs');
let attachAttempts = 0;
const PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3b7d35c4991059ae194adb' },
];

function check(ok, message) { if (!ok) throw new Error(`BLOCK: ${message}`); }
function sha256(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function dependencyPinMatches(version, packageSha256) { return version === PW_VERSION && packageSha256 === HOST_PACKAGE_SHA256; }
function dependencyPathMatches(actualRoot, expectedRoot) {
  const actual = path.resolve(actualRoot), expected = path.resolve(expectedRoot);
  return process.platform === 'win32' ? actual.toLowerCase() === expected.toLowerCase() : actual === expected;
}
function verifyHostDependency() {
  const packageFile = path.join(HOST_PW_ROOT, 'package.json');
  check(fs.existsSync(packageFile), `host Playwright package missing at explicit path ${HOST_PW_ROOT}`);
  const packageJson = JSON.parse(fs.readFileSync(packageFile, 'utf8').replace(/^\uFEFF/, ''));
  const packageSha256 = sha256(packageFile);
  check(dependencyPinMatches(packageJson.version, packageSha256), `host Playwright pin mismatch: version=${packageJson.version}, sha256=${packageSha256}`);
  const realPackageRoot = fs.realpathSync(HOST_PW_ROOT);
  check(dependencyPathMatches(realPackageRoot, HOST_PW_ROOT), `host package resolved outside explicit pin ${HOST_PW_ROOT}`);
  const resolvedEntry = fs.realpathSync(require.resolve(HOST_PW_ROOT));
  const expectedEntry = fs.realpathSync(path.join(HOST_PW_ROOT, packageJson.main || 'index.js'));
  check(resolvedEntry === expectedEntry, `resolved Playwright entry mismatch: ${resolvedEntry}`);
  return { version: packageJson.version, packageJsonBytes: fs.statSync(packageFile).size, packageJsonSha256: packageSha256, packageRoot: realPackageRoot, resolvedEntry };
}
function verifyBuild(buildDir) {
  check(buildDir, 'G30_FROZEN_BUILD is required');
  const build = path.resolve(buildDir);
  const observed = [];
  for (const pin of PINS) {
    const file = path.join(build, pin.name);
    check(fs.existsSync(file) && fs.statSync(file).isFile(), `missing pinned build file ${pin.name}`);
    const entry = { name: pin.name, bytes: fs.statSync(file).size, sha256: sha256(file) };
    check(entry.bytes === pin.bytes && entry.sha256 === pin.sha256, `frozen build pin mismatch ${JSON.stringify(entry)}`);
    observed.push(entry);
  }
  return { build, files: observed };
}
function verifyActivePageUrl(url, buildDir) {
  let parsed;
  try { parsed = new URL(url); } catch { return { ok: false, reason: 'active page URL is malformed' }; }
  if (parsed.protocol !== 'file:') return { ok: false, reason: `active page URL is not the pinned local file URL (${parsed.protocol})` };
  let active;
  try { active = path.resolve(fileURLToPath(parsed)); } catch { return { ok: false, reason: 'active file URL cannot be resolved' }; }
  const expected = path.resolve(buildDir, 'index.html');
  return process.platform === 'win32'
    ? { ok: active.toLowerCase() === expected.toLowerCase(), active, expected }
    : { ok: active === expected, active, expected };
}
function parseAmount(text) {
  const raw = String(text || '').replace(/[^\d-]/g, '');
  return raw ? Number(raw) : NaN;
}
function parseBasket(text) {
  const line = String(text || '').split(/\r?\n/).find(x => x.includes('Koszyk:'));
  check(line, 'visible basket line missing');
  const parts = line.split('·').map(x => x.trim());
  const gold = /^Koszyk:\s*([\d\s.,-]+)\s*¤\s*\/\s*([\d\s.,-]+)\s*¤$/.exec(parts[0] || '');
  const manpower = /^([\d\s.,-]+)\s+rekrutów\s*\/\s*([\d\s.,-]+)\s+dostępnych$/.exec(parts[1] || '');
  check(gold && manpower, 'visible gold/manpower limit is unreadable');
  const stocks = {};
  for (const token of parts.slice(2)) {
    const m = /^(.*?)\s+([\d\s.,-]+)\s*\/\s*([\d\s.,-]+)$/.exec(token);
    check(m, `visible stock limit is unreadable: ${token}`);
    stocks[m[1].trim()] = { needed: parseAmount(m[2]), available: parseAmount(m[3]) };
  }
  const result = { goldNeeded: parseAmount(gold[1]), goldAvailable: parseAmount(gold[2]), manpowerNeeded: parseAmount(manpower[1]), manpowerAvailable: parseAmount(manpower[2]), stocks };
  check([result.goldNeeded, result.goldAvailable, result.manpowerNeeded, result.manpowerAvailable].every(Number.isFinite), 'visible gold/manpower values are not numeric');
  check(Object.values(stocks).every(v => Number.isFinite(v.needed) && Number.isFinite(v.available)), 'visible stock values are not numeric');
  return result;
}
function affordableCap(requested, basket) {
  const resources = [
    ['gold', basket.goldNeeded, basket.goldAvailable],
    ['manpower', basket.manpowerNeeded, basket.manpowerAvailable],
    ...Object.entries(basket.stocks).map(([name, v]) => [`stock:${name}`, v.needed, v.available]),
  ];
  const caps = [];
  for (const [resource, needed, available] of resources) {
    if (needed === 0) continue;
    check(needed > 0 && available >= 0, `${resource} quote invalid`);
    const perUnit = needed / requested;
    caps.push({ resource, perUnit, available, cap: Math.max(0, Math.floor(available / perUnit + 1e-9)) });
  }
  return { maxAffordable: Math.min(requested, ...caps.map(x => x.cap)), caps };
}
function panelGuard(count, visible, expectedBlocked) {
  if (expectedBlocked === 'missing-panel') return count === 0 ? 'EXPECTED_BLOCK' : 'FAIL_NEGATIVE_PRECONDITION';
  if (expectedBlocked === 'hidden-panel') return count === 1 && !visible ? 'EXPECTED_BLOCK' : 'FAIL_NEGATIVE_PRECONDITION';
  if (count === 0) return 'BLOCK_PANEL_MISSING';
  if (count !== 1) return 'BLOCK_PANEL_DUPLICATE';
  if (!visible) return 'BLOCK_PANEL_HIDDEN';
  return 'CONTINUE';
}
function readPublicCityCount(metaText) {
  const m = /miasta:\s*(\d+)\s*\/\s*(\d+)/i.exec(String(metaText || ''));
  if (!m) return null;
  return { capableCities: Number(m[1]), totalCities: Number(m[2]) };
}
function contractCheck() {
  const source = fs.readFileSync(__filename, 'utf8');
  check(PINS.length === 4 && PINS.every(p => Number.isInteger(p.bytes) && /^[a-f0-9]{64}$/.test(p.sha256)), 'all four frozen build pins required');
  const privateHook = '__empire' + 'RecruitTestDebug';
  check(!source.includes(privateHook), 'private game test hook must not be used');
  const forbiddenNavigation = 'page.' + 'goto' + '(';
  check(!source.includes(forbiddenNavigation), 'runner must not navigate');
  check(source.includes('chromium.connectOverCDP('), 'runner must attach to existing host Chrome');
  const twelveMissing = panelGuard(0, false, 'missing-panel');
  const oneHidden = panelGuard(1, false, 'hidden-panel');
  const absentIsNotHidden = panelGuard(0, false, 'hidden-panel') === 'FAIL_NEGATIVE_PRECONDITION';
  check(twelveMissing === 'EXPECTED_BLOCK' && oneHidden === 'EXPECTED_BLOCK' && absentIsNotHidden, 'missing/hidden panel guards conflated');
  const cap12 = affordableCap(12, { goldNeeded: 120, goldAvailable: 110, manpowerNeeded: 240, manpowerAvailable: 240, stocks: {} });
  const cap42 = affordableCap(42, { goldNeeded: 420, goldAvailable: 410, manpowerNeeded: 840, manpowerAvailable: 840, stocks: {} });
  check(cap12.maxAffordable === 11 && cap42.maxAffordable === 41, '12/42 resource cap checks failed');
  check(readPublicCityCount('10 ¤ · miasta: 12/12')?.totalCities === 12, 'public city count parser failed');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8').replace(/^\uFEFF/, ''));
  check(pkg.dependencies['playwright-core'] === PW_VERSION, 'playwright-core pin mismatch');
  const hostDependency = verifyHostDependency();
  check(!dependencyPinMatches('1.56.2', HOST_PACKAGE_SHA256), 'changed dependency version must block');
  check(!dependencyPinMatches(PW_VERSION, '0000000000000000000000000000000000000000000000000000000000000000'), 'changed dependency SHA must block');
  const wrongPath = path.resolve(__dirname, 'node_modules', 'playwright-core');
  check(!dependencyPathMatches(HOST_PW_ROOT, wrongPath), 'dependency path mismatch must block');
  const wrongUrl = verifyActivePageUrl('file:///C:/other-build/index.html', 'C:/pinned-build');
  check(!wrongUrl.ok && attachAttempts === 0, 'nonmatching URL must block without attach');
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', buildPins: PINS.length, privateHook: false, navigation: false, panelGuards: { missing: twelveMissing, hidden: oneHidden, missingDoesNotSatisfyHidden: absentIsNotHidden }, resourceCaps: { 12: cap12.maxAffordable, 42: cap42.maxAffordable }, playwrightCore: hostDependency, changedVersionBlocked: true, changedShaBlocked: true, wrongPathBlocked: true, wrongUrlBlocked: true, attachAttempts }, null, 2) + '\n');
}
function resultDir() {
  fs.mkdirSync(OUT, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:.]/g, '');
  const dir = path.join(OUT, `${stamp}-${crypto.randomBytes(3).toString('hex')}`);
  fs.mkdirSync(dir);
  return dir;
}
async function hostPrepare(expectedCities, expectedBlocked) {
  const report = { taskKey: TASK_KEY, status: 'BLOCK', mode: 'pinned-file-url-public-dom-no-navigation', expectedCities, expectedBlocked: expectedBlocked || null, startedUtc: new Date().toISOString(), navigation: false, purchaseClicked: false };
  const dir = resultDir();
  const save = () => fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  let browser;
  let page;
  let row;
  try {
    const pinned = verifyBuild(process.env.G30_FROZEN_BUILD);
    report.build = pinned;
    report.hostDependency = verifyHostDependency();
    check(process.env.G30_HOST_FLOCK_HELD === '1', 'shared host lock declaration missing');
    check(process.env.G30_CDP_ENDPOINT, 'existing host CDP endpoint missing');
    const pw = require(HOST_PW_ROOT);
    attachAttempts++;
    browser = await pw.chromium.connectOverCDP(process.env.G30_CDP_ENDPOINT, { timeout: 15000 });
    const contexts = browser.contexts();
    check(contexts.length === 1, `expected exactly one host context, found ${contexts.length}`);
    const pages = contexts[0].pages();
    check(pages.length === 1, `expected exactly one already-open page, found ${pages.length}`);
    page = pages[0];
    const urlCheck = verifyActivePageUrl(page.url(), pinned.build);
    check(urlCheck.ok, `active tab is not bound to pinned build: ${JSON.stringify(urlCheck)}`);
    report.activePage = urlCheck;
    const panel = page.locator('#civ-empire-recruit-panel');
    const panelCount = await panel.count();
    const visible = panelCount === 1 && await panel.isVisible().catch(() => false);
    const guard = panelGuard(panelCount, visible, expectedBlocked);
    report.observed = { panelCount, panelVisible: visible };
    if (guard !== 'CONTINUE') {
      report.status = guard;
      report.result = { guard, panelCount, visible };
      save();
      process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: dir, navigation: false, purchaseClicked: false }) + '\n');
      return;
    }
    const cards = panel.locator('[data-unit]');
    const cardCount = await cards.count();
    const publicRows = [];
    for (let i = 0; i < cardCount; i++) {
      const item = cards.nth(i);
      if (!await item.isVisible().catch(() => false)) continue;
      const unitId = await item.getAttribute('data-unit');
      const meta = await item.locator('.erp-meta').innerText().catch(() => '');
      const cityInfo = readPublicCityCount(meta);
      if (cityInfo) publicRows.push({ unitId, ...cityInfo });
    }
    const cityCounts = [...new Set(publicRows.map(x => x.totalCities))];
    check(cityCounts.length === 1, `public city count unavailable or ambiguous from rendered card metadata: ${JSON.stringify(cityCounts)}`);
    const actualCities = cityCounts[0];
    report.observed.actualCities = actualCities;
    if (actualCities < expectedCities && expectedBlocked === 'insufficient-cities') {
      report.status = 'EXPECTED_BLOCK'; report.result = { guard: 'insufficient-cities', actualCities, expectedCities }; save();
      process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: dir, navigation: false, purchaseClicked: false }) + '\n'); return;
    }
    check(actualCities === expectedCities, `public UI reports ${actualCities} cities; expected ${expectedCities}`);
    const candidate = publicRows.find(x => x.totalCities === expectedCities && x.capableCities === expectedCities);
    check(candidate, `no visible recruit row reports full capability in ${expectedCities} cities`);
    row = panel.locator(`[data-unit="${String(candidate.unitId).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`);
    const qty = row.locator('[data-erp="qty"]');
    const inc = row.locator('[data-erp="inc"]');
    const dec = row.locator('[data-erp="dec"]');
    check(await qty.count() === 1 && await inc.count() === 1 && await dec.count() === 1, 'visible quantity controls missing');
    check(Number(await qty.inputValue()) === 0, 'draft must be empty before preparation');
    for (let i = 0; i < expectedCities; i++) await inc.click();
    const draft = Number(await qty.inputValue());
    const selected = Number(String(await row.locator('[data-erp-selected]').innerText()).trim());
    check(draft === expectedCities && selected === expectedCities, 'visible draft quantity did not reach requested count');
    const basket = parseBasket(await panel.locator('[data-erp-summary]').innerText());
    const affordability = affordableCap(expectedCities, basket);
    check(affordability.maxAffordable === expectedCities - 1, `live resource cap ${affordability.maxAffordable}; expected ${expectedCities - 1}`);
    const goAll = panel.locator('[data-erp="go-all"]');
    check(await goAll.count() === 1 && await goAll.isVisible(), 'visible purchase control missing');
    report.status = 'PREPARED_NOT_PURCHASED';
    report.result = { actualCities, unitId: candidate.unitId, draft, selected, basket, affordability, publicQueuedCount: Number(await row.locator('[data-erp-queued]').innerText()), purchaseClicked: false };
    save();
  } catch (e) {
    report.status = 'BLOCK';
    report.error = String(e && e.stack || e);
    report.cleanup = { attempted: false, success: null };
    if (page && row) {
      try {
        const qty = row.locator('[data-erp="qty"]');
        const dec = row.locator('[data-erp="dec"]');
        let n = Number(await qty.inputValue());
        check(Number.isInteger(n) && await dec.count() === 1, 'visible draft cleanup controls unavailable');
        while (n > 0) { await dec.click(); n--; }
        report.cleanup = { attempted: true, success: Number(await qty.inputValue()) === 0 };
        check(report.cleanup.success, 'visible draft cleanup did not reach zero');
      } catch (cleanupError) {
        report.cleanup = { attempted: true, success: false, error: String(cleanupError && cleanupError.message || cleanupError) };
      }
    }
    save();
  } finally {
    if (browser) await browser.close().catch(() => {}); // CDP disconnect only; does not close host Chrome.
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: dir, navigation: false, purchaseClicked: false }) + '\n');
}

if (process.argv[2] === '--contract-check') contractCheck();
else if (process.argv[2] === '--host-prepare') {
  const n = Number(process.argv[3]);
  const expectedBlocked = process.argv[4] || null;
  check([12, 42].includes(n), 'expected city count must be 12 or 42');
  check([null, 'missing-panel', 'hidden-panel', 'insufficient-cities'].includes(expectedBlocked), 'unknown negative case');
  hostPrepare(n, expectedBlocked).catch(e => { process.stderr.write(`${e.stack || e}\n`); process.exitCode = 2; });
} else {
  process.stderr.write('usage: node runner.cjs --contract-check | --host-prepare 12|42 [missing-panel|hidden-panel|insufficient-cities]\n');
  process.exitCode = 2;
}
