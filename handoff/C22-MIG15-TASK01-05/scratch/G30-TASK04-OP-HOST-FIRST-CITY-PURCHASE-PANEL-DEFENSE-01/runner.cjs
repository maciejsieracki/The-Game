'use strict';

// Host-only visible-UI adapter: first-city view -> empire Army panel. No purchase.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { fileURLToPath } = require('node:url');
const TASK_KEY = 'C22/MIG15/TASK04/G30/OP/HOST-FIRST-CITY-PURCHASE-PANEL/DEFENSE-01';
const PW_VERSION = '1.56.1';
const HOST_PW_ROOT = path.resolve(__dirname, '..', 'G30-host-pw1561', 'node_modules', 'playwright-core');
const HOST_PACKAGE_SHA256 = '428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27';
const DEFAULT_BUILD = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02');
const BUILD_PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];
const OUT = path.resolve(__dirname, 'runs');

function check(ok, message) { if (!ok) throw new Error(`BLOCK: ${message}`); }
function sha256(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function samePath(a, b) { const aa = path.resolve(a), bb = path.resolve(b); return process.platform === 'win32' ? aa.toLowerCase() === bb.toLowerCase() : aa === bb; }
function buildPinMatches(pin, actual) { return !!actual && actual.name === pin.name && actual.bytes === pin.bytes && actual.sha256 === pin.sha256; }
function verifyBuild(dir) {
  check(dir, 'G30_FROZEN_BUILD is required');
  const build = path.resolve(dir);
  const files = [];
  for (const pin of BUILD_PINS) {
    const file = path.join(build, pin.name);
    check(fs.existsSync(file) && fs.statSync(file).isFile(), `missing pinned build file ${pin.name}`);
    const got = { name: pin.name, bytes: fs.statSync(file).size, sha256: sha256(file) };
    check(buildPinMatches(pin, got), `frozen build pin mismatch ${JSON.stringify(got)}`);
    files.push(got);
  }
  return { build, files };
}
function verifyDependency() {
  const pkgFile = path.join(HOST_PW_ROOT, 'package.json');
  check(fs.existsSync(pkgFile), `explicit host Playwright package missing: ${HOST_PW_ROOT}`);
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8').replace(/^\uFEFF/, ''));
  const hash = sha256(pkgFile);
  check(pkg.version === PW_VERSION && hash === HOST_PACKAGE_SHA256, `host Playwright pin mismatch: ${pkg.version}/${hash}`);
  const realRoot = fs.realpathSync(HOST_PW_ROOT);
  const resolvedEntry = fs.realpathSync(require.resolve(HOST_PW_ROOT));
  const expectedEntry = fs.realpathSync(path.join(HOST_PW_ROOT, pkg.main || 'index.js'));
  check(samePath(resolvedEntry, expectedEntry), 'resolved Playwright entry does not match package root');
  return { version: pkg.version, packageJsonBytes: fs.statSync(pkgFile).size, packageJsonSha256: hash, packageRoot: realRoot, resolvedEntry };
}
function verifyPinnedPageUrl(url, buildDir) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'file:') return { ok: false, reason: `expected file URL, got ${parsed.protocol}` };
    const actual = fileURLToPath(parsed);
    const expected = path.join(buildDir, 'index.html');
    return { ok: samePath(actual, expected), actual, expected };
  } catch (e) { return { ok: false, reason: String(e.message || e) }; }
}
function normalizeName(value) { return String(value || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl'); }
function cityNameGate(actual, expected) {
  if (!actual || !expected) return { ok: false, status: 'BLOCK_CITY_NAME_MISSING' };
  return normalizeName(actual) === normalizeName(expected)
    ? { ok: true, status: 'CITY_MATCH' }
    : { ok: false, status: 'BLOCK_OTHER_CITY' };
}
function topHitGate(hitIsControl) {
  return hitIsControl ? { ok: true, status: 'CONTROL_UNOBSCURED' } : { ok: false, status: 'BLOCK_OBSCURED_CONTROL' };
}
function parseMeta(text) {
  const m = /miasta:\s*(\d+)\s*\/\s*(\d+)/i.exec(String(text || ''));
  return m ? { capableCities: Number(m[1]), totalCities: Number(m[2]) } : null;
}
function hasCorrectPublicPanel(panelCount, panelVisible, rows, expectedCities) {
  if (panelCount !== 1 || !panelVisible || !Array.isArray(rows) || rows.length < 1) return false;
  return rows.every(row => row.totalCities === expectedCities && row.capableCities >= 0 && row.capableCities <= row.totalCities);
}
function contractCheck() {
  const source = fs.readFileSync(__filename, 'utf8');
  check(BUILD_PINS.length === 4 && BUILD_PINS.every(p => /^[a-f0-9]{64}$/.test(p.sha256)), 'all four frozen build pins required');
  const nameGood = cityNameGate('Nowe Miasto', 'Nowe Miasto');
  const nameBad = cityNameGate('Inne Miasto', 'Nowe Miasto');
  const topHitGood = topHitGate(true);
  const topHitBad = topHitGate(false);
  const metas = [parseMeta('25 ¤ · miasta: 12/12'), parseMeta('10 ¤ · miasta: 8/12')];
  check(nameGood.ok && !nameBad.ok && nameBad.status === 'BLOCK_OTHER_CITY', 'city-name negative did not block');
  check(topHitGood.ok && !topHitBad.ok && topHitBad.status === 'BLOCK_OBSCURED_CONTROL', 'obscured-button negative did not block');
  check(hasCorrectPublicPanel(1, true, metas, 12) && !hasCorrectPublicPanel(1, true, metas, 42), 'public .erp-meta panel gate failed');
  check(source.includes('data-city-exit') && source.includes('[data-act="armia"]') && source.includes('[data-mass-recruitment] #civ-empire-recruit-panel') && source.includes('.erp-meta'), 'visible route/panel selectors missing');
  const privateHook = 'window.__empire' + 'RecruitTestDebug';
  check(!source.includes(privateHook), 'private game test hook must not be used');
  const forbiddenNavigation = 'page.' + 'goto' + '(';
  check(!source.includes(forbiddenNavigation), 'page navigation is not allowed');
  const dependency = verifyDependency();
  const pinnedBuild = verifyBuild(process.env.G30_FROZEN_BUILD || DEFAULT_BUILD);
  const actualIndex = pinnedBuild.files.find(f => f.name === 'index.html');
  const wrongHashPin = { ...BUILD_PINS.find(p => p.name === 'index.html'), sha256: '0'.repeat(64) };
  check(buildPinMatches(BUILD_PINS.find(p => p.name === 'index.html'), actualIndex), 'actual pinned build failed contract verification');
  check(!buildPinMatches(wrongHashPin, actualIndex), 'wrong-hash negative did not block');
  const remoteCloseCall = 'browser.' + 'close(';
  check(!source.includes(remoteCloseCall), 'shared CDP browser must not be closed');
  check(source.includes('testRealDomOcclusion(page, exitButton)') && source.includes('testRealDomOcclusion(page, armyChip)'), 'real DOM occlusion probe must run before both host clicks');
  check(verifyPinnedPageUrl('file:///C:/other-build/index.html', 'C:/pinned-build').ok === false, 'wrong pinned URL must fail');
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', dependency, pinnedBuild, wrongHashBlocked: true, cityNameNegative: nameBad.status, obscuredButtonNegative: topHitBad.status, correctPanel12: true, wrongPanel42: true, purchaseClicked: false, navigation: false, attachAttempts: 0 }, null, 2) + '\n');
}
function resultDir() { fs.mkdirSync(OUT, { recursive: true }); const stamp = new Date().toISOString().replace(/[-:.]/g, ''); const dir = path.join(OUT, `${stamp}-${crypto.randomBytes(3).toString('hex')}`); fs.mkdirSync(dir); return dir; }
async function topHitIsTarget(page, locator) {
  const handle = await locator.elementHandle();
  if (!handle) return false;
  return page.evaluate(el => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const fractions = [0.15, 0.5, 0.85];
    return fractions.every(fx => fractions.every(fy => {
      const hit = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
      return !!hit && (hit === el || el.contains(hit));
    }));
  }, handle);
}
async function testRealDomOcclusion(page, locator) {
  check(await topHitIsTarget(page, locator), 'target is already covered before DOM occlusion probe');
  const handle = await locator.elementHandle();
  check(handle, 'target handle missing for DOM occlusion probe');
  const id = `g30-dom-occlusion-probe-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  const injectedAndHit = await page.evaluate(({ el, probeId }) => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const overlay = document.createElement('div');
    overlay.id = probeId;
    overlay.setAttribute('data-g30-dom-occlusion-probe', 'true');
    Object.assign(overlay.style, { position: 'fixed', left: `${x - 6}px`, top: `${y - 6}px`, width: '12px', height: '12px', zIndex: '2147483647', pointerEvents: 'auto', background: 'rgba(255,0,0,0)' });
    document.documentElement.appendChild(overlay);
    return document.elementFromPoint(x, y) === overlay;
  }, { el: handle, probeId: id });
  let blockedByOverlay = false, removed = false;
  try { blockedByOverlay = !(await topHitIsTarget(page, locator)); }
  finally { removed = await page.evaluate(probeId => { const el = document.getElementById(probeId); if (!el) return false; el.remove(); return !document.getElementById(probeId); }, id); }
  const restored = await topHitIsTarget(page, locator);
  check(injectedAndHit && blockedByOverlay && removed && restored, 'actual DOM overlay fixture did not block and restore the target');
  return { injectedAndHit, blockedByOverlay, removed, restored, sampleGrid: '3x3' };
}
async function hostAdapter(expectedCity, expectedCities) {
  const report = { taskKey: TASK_KEY, status: 'BLOCK', mode: 'existing-host-visible-ui-no-purchase', startedUtc: new Date().toISOString(), expectedCity, expectedCities, navigation: false, purchaseClicked: false };
  const outDir = resultDir();
  const save = () => fs.writeFileSync(path.join(outDir, 'handoff.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  let browser;
  try {
    check(process.env.G30_HOST_FLOCK_HELD === '1', 'shared host lock declaration missing');
    check(process.env.G30_CDP_ENDPOINT, 'existing approved host CDP endpoint missing');
    check(expectedCity, 'G30_FIRST_CITY_NAME is required; do not guess the city name');
    check([12, 42].includes(expectedCities), 'G30_EXPECTED_CITY_COUNT must be 12 or 42');
    const build = verifyBuild(process.env.G30_FROZEN_BUILD || DEFAULT_BUILD);
    report.build = build;
    report.dependency = verifyDependency();
    const { chromium } = require(HOST_PW_ROOT);
    browser = await chromium.connectOverCDP(process.env.G30_CDP_ENDPOINT, { timeout: 15000 });
    const contexts = browser.contexts();
    check(contexts.length === 1, `expected exactly one host context, found ${contexts.length}`);
    const pages = contexts[0].pages();
    check(pages.length === 1, `expected exactly one existing game page, found ${pages.length}`);
    const page = pages[0];
    const urlCheck = verifyPinnedPageUrl(page.url(), build.build);
    check(urlCheck.ok, `active tab does not match pinned build: ${JSON.stringify(urlCheck)}`);
    report.activePageUrl = urlCheck;

    const cityNameLoc = page.locator('.civ-v-w3-city-name');
    check(await cityNameLoc.count() === 1 && await cityNameLoc.isVisible().catch(() => false), 'first-city name is missing or not actually visible');
    const actualCity = (await cityNameLoc.innerText()).trim();
    const nameGate = cityNameGate(actualCity, expectedCity);
    check(nameGate.ok, `${nameGate.status}: expected '${expectedCity}', observed '${actualCity}'`);
    report.observedCity = actualCity;

    const exitButton = page.locator('button[data-city-exit]');
    check(await exitButton.count() === 1 && await exitButton.isVisible().catch(() => false), 'visible city exit control missing');
    report.domOcclusionProbeExit = await testRealDomOcclusion(page, exitButton);
    const exitTopHit = topHitGate(await topHitIsTarget(page, exitButton));
    check(exitTopHit.ok, 'BLOCK_OBSCURED_CONTROL: city exit control is covered');
    await exitButton.click();
    await page.waitForFunction(() => document.querySelectorAll('.civ-v-w3-city-name').length === 0, null, { timeout: 8000 });

    const armyChip = page.locator('.civ-hud [data-act="armia"]');
    check(await armyChip.count() === 1 && await armyChip.isVisible().catch(() => false), 'visible Army HUD chip missing or ambiguous');
    report.domOcclusionProbeArmy = await testRealDomOcclusion(page, armyChip);
    const armyTopHit = topHitGate(await topHitIsTarget(page, armyChip));
    check(armyTopHit.ok, 'BLOCK_OBSCURED_CONTROL: Army HUD chip is covered');
    await armyChip.click();
    const panel = page.locator('[data-mass-recruitment] #civ-empire-recruit-panel');
    check(await panel.count() === 1 && await panel.isVisible().catch(() => false), 'correct public empire recruitment panel is missing or hidden');
    const cards = panel.locator('[data-unit]');
    const cardCount = await cards.count();
    check(cardCount > 0, 'correct public recruitment panel has no unit cards');
    const metaRows = [];
    for (let i = 0; i < cardCount; i++) {
      const card = cards.nth(i);
      if (!await card.isVisible().catch(() => false)) continue;
      const metaLoc = card.locator('.erp-meta');
      check(await metaLoc.count() === 1 && await metaLoc.isVisible().catch(() => false), `unit card ${i} lacks visible .erp-meta`);
      const metaText = (await metaLoc.innerText()).trim();
      const parsed = parseMeta(metaText);
      check(parsed, `visible .erp-meta is not parseable for card ${i}`);
      metaRows.push({ unitId: await card.getAttribute('data-unit'), text: metaText, ...parsed });
    }
    check(metaRows.length > 0 && metaRows.every(x => x.totalCities === expectedCities), `public .erp-meta total city count disagrees with expected ${expectedCities}`);
    report.status = 'PANEL_READY_NO_PURCHASE';
    report.handoff = { firstCityName: actualCity, cityNameVerified: true, panelSelector: '[data-mass-recruitment] #civ-empire-recruit-panel', panelVisible: true, publicMetaCount: metaRows.length, publicMetaRows: metaRows, expectedCityCount: expectedCities, purchaseClicked: false, nextRunner: `node scratch\\G30-TASK04-OP-HOST-RUNNER-EXPLICIT-DEPENDENCY\\runner.cjs --host-prepare ${expectedCities}` };
    save();
  } catch (e) {
    report.status = 'BLOCK';
    report.error = String(e && e.stack || e);
    save();
  } finally { /* Do not send Browser.close over shared host CDP. Let this process exit and drop only its local socket. */ }
  const output = JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: outDir, purchaseClicked: false, navigation: false, remoteBrowserCloseSent: false }) + '\n';
  process.stdout.write(output, () => process.exit(report.status === 'PANEL_READY_NO_PURCHASE' ? 0 : 2));
}

if (process.argv[2] === '--contract-check') contractCheck();
else if (process.argv[2] === '--host-adapter') {
  const expectedCity = process.env.G30_FIRST_CITY_NAME || '';
  const expectedCities = Number(process.env.G30_EXPECTED_CITY_COUNT);
  hostAdapter(expectedCity, expectedCities).catch(e => { process.stderr.write(`${e.stack || e}\n`); process.exitCode = 2; });
} else {
  process.stderr.write('usage: node runner.cjs --contract-check | --host-adapter\n');
  process.exitCode = 2;
}
