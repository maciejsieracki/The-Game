'use strict';

// Offline contract and host-only map-to-city adapter. No city founding or purchase.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { fileURLToPath } = require('node:url');
const TASK_KEY = 'C22/MIG15/TASK04/G30/OP/HOST-MAP-CITY-ENTRY/DEFENSE-01';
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
function exactName(actual, expected) {
  const clean = v => String(v || '').normalize('NFC').trim().replace(/\s+/g, ' ');
  return !!clean(actual) && !!clean(expected) && clean(actual) === clean(expected);
}
function buildPinMatches(pin, actual) { return !!actual && actual.name === pin.name && actual.bytes === pin.bytes && actual.sha256 === pin.sha256; }
function verifyBuild(dir) {
  check(dir, 'G30_FROZEN_BUILD is required');
  const build = path.resolve(dir), files = [];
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
  const packageRoot = fs.realpathSync(HOST_PW_ROOT);
  const resolvedEntry = fs.realpathSync(require.resolve(HOST_PW_ROOT));
  check(samePath(resolvedEntry, fs.realpathSync(path.join(HOST_PW_ROOT, pkg.main || 'index.js'))), 'Playwright resolved entry mismatch');
  return { version: pkg.version, packageJsonBytes: fs.statSync(pkgFile).size, packageJsonSha256: hash, packageRoot, resolvedEntry };
}
function verifyPinnedPageUrl(url, buildDir) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'file:') return { ok: false, reason: `expected file URL; got ${parsed.protocol}` };
    const active = fileURLToPath(parsed), expected = path.join(buildDir, 'index.html');
    return { ok: samePath(active, expected), active, expected };
  } catch (e) { return { ok: false, reason: String(e.message || e) }; }
}
function markerGate(markers, targetName) {
  if (!Array.isArray(markers) || markers.length === 0) return { status: 'BLOCK_NO_PUBLIC_CITY_MARKER' };
  const exact = markers.filter(m => exactName(m.name, targetName));
  if (exact.length === 0) return { status: 'BLOCK_OTHER_CITY' };
  if (exact.length !== 1) return { status: 'BLOCK_AMBIGUOUS_CITY_MARKER' };
  const marker = exact[0];
  if (!marker.visible) return { status: 'BLOCK_MARKER_HIDDEN' };
  if (!marker.topHit) return { status: 'BLOCK_OVERLAY' };
  // Owner is intentionally not accepted from marker text; it is checked independently in the city view.
  return { status: 'READY_TO_OPEN', marker };
}
function ownerGate(actualName, expectedName, ownerText, ownerVisible) {
  if (!exactName(actualName, expectedName)) return { ok: false, status: actualName ? 'BLOCK_OTHER_CITY' : 'BLOCK_CITY_VIEW_NAME_MISSING' };
  if (!ownerVisible || !/^właściciel:\s*gracz$/iu.test(String(ownerText || '').trim())) return { ok: false, status: 'BLOCK_OWNER_UNVERIFIABLE' };
  return { ok: true, status: 'CITY_AND_OWNER_CONFIRMED' };
}
function handoffGate(handoff, expectedName, expectedBuildPins = BUILD_PINS) {
  if (!handoff || handoff.status !== 'CITY_AND_OWNER_CONFIRMED' || !exactName(handoff.cityName, expectedName)) return { ok: false, status: 'BLOCK_HANDOFF_CITY_MISMATCH' };
  if (handoff.owner !== 'Gracz' || handoff.nextRunner !== '7872') return { ok: false, status: 'BLOCK_HANDOFF_OWNER_OR_TARGET' };
  if (JSON.stringify(handoff.buildPins) !== JSON.stringify(expectedBuildPins)) return { ok: false, status: 'BLOCK_HANDOFF_BUILD_PINS' };
  return { ok: true, status: 'HANDOFF_READY_FOR_7872' };
}
function contractCheck() {
  const source = fs.readFileSync(__filename, 'utf8');
  const good = markerGate([{ name: 'Nowe Miasto', visible: true, topHit: true }], 'Nowe Miasto');
  const similar = markerGate([{ name: 'Nowe Miasto II', visible: true, topHit: true }], 'Nowe Miasto');
  const ambiguous = markerGate([{ name: 'Nowe Miasto', visible: true, topHit: true }, { name: 'Nowe Miasto', visible: true, topHit: true }], 'Nowe Miasto');
  const absent = markerGate([], 'Nowe Miasto');
  const overlay = markerGate([{ name: 'Nowe Miasto', visible: true, topHit: false }], 'Nowe Miasto');
  const ownerGood = ownerGate('Nowe Miasto', 'Nowe Miasto', 'Właściciel: Gracz', true);
  const ownerHidden = ownerGate('Nowe Miasto', 'Nowe Miasto', 'Właściciel: Gracz', false);
  const wrongOwner = ownerGate('Nowe Miasto', 'Nowe Miasto', 'Właściciel: AI', true);
  check(good.status === 'READY_TO_OPEN' && similar.status === 'BLOCK_OTHER_CITY', 'exact city identity / similar-name negative failed');
  check(ambiguous.status === 'BLOCK_AMBIGUOUS_CITY_MARKER' && absent.status === 'BLOCK_NO_PUBLIC_CITY_MARKER' && overlay.status === 'BLOCK_OVERLAY', 'marker absence/ambiguity/overlay gates failed');
  check(ownerGood.ok && !ownerHidden.ok && ownerHidden.status === 'BLOCK_OWNER_UNVERIFIABLE' && wrongOwner.status === 'BLOCK_OWNER_UNVERIFIABLE', 'independent public-owner gate failed');
  const handoff = { status: 'CITY_AND_OWNER_CONFIRMED', cityName: 'Nowe Miasto', owner: 'Gracz', nextRunner: '7872', buildPins: BUILD_PINS };
  check(handoffGate(handoff, 'Nowe Miasto').ok, 'valid 7872 handoff rejected');
  check(handoffGate({ ...handoff, cityName: 'Nowe Miasto II' }, 'Nowe Miasto').status === 'BLOCK_HANDOFF_CITY_MISMATCH', 'handoff similar-name negative failed');
  const wrongPins = BUILD_PINS.map((p, i) => i ? p : { ...p, sha256: '0'.repeat(64) });
  check(handoffGate({ ...handoff, buildPins: wrongPins }, 'Nowe Miasto').status === 'BLOCK_HANDOFF_BUILD_PINS', 'handoff wrong-pin negative failed');
  check(BUILD_PINS.every(p => /^[a-f0-9]{64}$/.test(p.sha256)), 'build pin declarations malformed');
  const pinnedBuild = verifyBuild(process.env.G30_FROZEN_BUILD || DEFAULT_BUILD);
  const dependency = verifyDependency();
  const wrongHash = { ...BUILD_PINS[0], sha256: '0'.repeat(64) };
  check(!buildPinMatches(wrongHash, pinnedBuild.files[0]), 'wrong build hash must fail before attach');
  check(!verifyPinnedPageUrl('file:///C:/other/index.html', 'C:/pinned').ok, 'wrong pinned URL must block');
  const remoteClose = 'browser.' + 'close(';
  check(!source.includes(remoteClose), 'do not close shared CDP browser');
  check(source.includes('civ-cs-tab-panel[data-tab=') && source.includes('ownerGate(actualName, expectedName, ownerText, true)'), 'public independent owner selector/gate missing');
  const privateHook = 'window.__empire' + 'RecruitTestDebug';
  check(!source.includes(privateHook), 'private game hook is forbidden');
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', pinnedBuild, dependency, markerCases: [good.status, similar.status, ambiguous.status, absent.status, overlay.status], ownerCases: [ownerGood.status, ownerHidden.status, wrongOwner.status], handoff: handoffGate(handoff, 'Nowe Miasto').status, handoffSimilar: 'BLOCK_HANDOFF_CITY_MISMATCH', wrongHashBlocked: true, wrongUrlBlocked: true, attachAttempts: 0 }, null, 2) + '\n');
}
function resultDir() { fs.mkdirSync(OUT, { recursive: true }); const tag = new Date().toISOString().replace(/[-:.]/g, '') + '-' + crypto.randomBytes(3).toString('hex'); const d = path.join(OUT, tag); fs.mkdirSync(d); return d; }
async function topHit(page, locator) {
  const handle = await locator.elementHandle();
  if (!handle) return false;
  return page.evaluate(el => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const fractions = [0.2, 0.5, 0.8];
    return fractions.every(x => fractions.every(y => { const hit = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return !!hit && (hit === el || el.contains(hit)); }));
  }, handle);
}
async function hostMapEntry(expectedName) {
  const report = { taskKey: TASK_KEY, status: 'BLOCK', mode: 'existing-host-public-map-to-city-no-mutation', expectedName, purchaseClicked: false, cityFounded: false };
  const dir = resultDir();
  const save = () => fs.writeFileSync(path.join(dir, 'handoff.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  try {
    check(process.env.G30_HOST_FLOCK_HELD === '1', 'shared host lock declaration missing');
    check(process.env.G30_CDP_ENDPOINT, 'existing approved host CDP endpoint missing');
    check(expectedName, 'G30_TARGET_CITY_NAME exact visible name required');
    const build = verifyBuild(process.env.G30_FROZEN_BUILD || DEFAULT_BUILD);
    const dependency = verifyDependency();
    report.build = build; report.dependency = dependency;
    const { chromium } = require(HOST_PW_ROOT);
    const browser = await chromium.connectOverCDP(process.env.G30_CDP_ENDPOINT, { timeout: 15000 });
    const contexts = browser.contexts();
    check(contexts.length === 1, `expected one existing host context, found ${contexts.length}`);
    const pages = contexts[0].pages();
    check(pages.length === 1, `expected one already-open page, found ${pages.length}`);
    const page = pages[0];
    const url = verifyPinnedPageUrl(page.url(), build.build);
    check(url.ok, `active tab is not pinned build: ${JSON.stringify(url)}`);
    check(await page.locator('.civ-v-w3-city-name').count() === 0, 'must start at map view');
    const markerLoc = page.locator('[data-public-city-marker][data-city-name], [role="button"][aria-label*="miasto" i][data-city-name], button[aria-label*="miasto" i][data-city-name]');
    const observations = [];
    for (let i = 0, n = await markerLoc.count(); i < n; i++) {
      const item = markerLoc.nth(i);
      if (!await item.isVisible().catch(() => false)) continue;
      observations.push({ locator: item, info: { name: await item.getAttribute('data-city-name'), visible: true, topHit: await topHit(page, item) } });
    }
    const gate = markerGate(observations.map(x => x.info), expectedName);
    if (gate.status === 'BLOCK_NO_PUBLIC_CITY_MARKER') {
      report.status = gate.status;
      report.requiredUiState = 'Pinned map must expose a unique visible public DOM city marker with data-city-name equal to the exact target. Canvas/WebGL-only badges do not qualify.';
      report.sourceEvidence = 'The checked map renderer uses THREE.Sprite/CanvasTexture; no public DOM city marker was located in the checked source tree.';
      save();
      process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, handoffFile: path.join(dir, 'handoff.json'), clickPerformed: false }) + '\n');
      return;
    }
    check(gate.status === 'READY_TO_OPEN', gate.status);
    const selected = observations.find(x => x.info === gate.marker);
    check(selected && await topHit(page, selected.locator), 'public city marker is covered before click');
    await selected.locator.click();
    const cityNameLoc = page.locator('.civ-v-w3-city-name');
    await cityNameLoc.waitFor({ state: 'visible', timeout: 10000 });
    const actualName = (await cityNameLoc.innerText()).trim();
    check(exactName(actualName, expectedName), 'BLOCK_OTHER_CITY after public marker click');
    const ownerTab = page.locator('button.civ-cs-tab[data-tab="miasto"]');
    check(await ownerTab.count() === 1 && await ownerTab.isVisible(), 'visible public Miasto tab unavailable for independent owner check');
    await ownerTab.click();
    const ownerLoc = page.locator('.civ-cs-tab-panel[data-tab="miasto"] .mbadge').filter({ hasText: /^Właściciel:\s*Gracz$/iu });
    check(await ownerLoc.count() === 1 && await ownerLoc.isVisible(), 'independent visible public owner label unavailable');
    const ownerText = (await ownerLoc.innerText()).trim();
    const owner = ownerGate(actualName, expectedName, ownerText, true);
    check(owner.ok, owner.status);
    Object.assign(report, { status: 'CITY_AND_OWNER_CONFIRMED', cityName: actualName, owner: 'Gracz', publicOwnerSelector: '.civ-cs-tab-panel[data-tab="miasto"] .mbadge', nextRunner: '7872', buildPins: BUILD_PINS, purchaseClicked: false, cityFounded: false });
    check(handoffGate(report, expectedName).ok, 'handoff failed 7872 contract');
    save();
  } catch (e) {
    report.status = 'BLOCK'; report.error = String(e && e.stack || e);
    if (!report.requiredUiState) report.requiredUiState = 'Use the exact preexisting city name, public unique marker, and visible public owner label; no inferred ownership.';
    try { save(); } catch (_) {}
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, handoffFile: path.join(dir, 'handoff.json'), clickPerformed: !!report.cityName, purchaseClicked: false, cityFounded: false, remoteBrowserCloseSent: false }) + '\n');
}
function verifyHandoffFile(file, expectedName) {
  check(file && fs.existsSync(file), 'G30_CITY_HANDOFF file missing');
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  const result = handoffGate(value, expectedName);
  check(result.ok, result.status);
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: result.status, cityName: value.cityName, owner: value.owner, nextRunner: value.nextRunner, buildPinCount: value.buildPins.length }) + '\n');
}
if (process.argv[2] === '--contract-check') contractCheck();
else if (process.argv[2] === '--host-map-entry') hostMapEntry(process.env.G30_TARGET_CITY_NAME || '').catch(e => { process.stderr.write(`${e.stack || e}\n`); process.exitCode = 2; });
else if (process.argv[2] === '--verify-7872-handoff') { try { verifyHandoffFile(process.env.G30_CITY_HANDOFF, process.env.G30_FIRST_CITY_NAME || ''); } catch (e) { process.stderr.write(`${e.stack || e}\n`); process.exitCode = 2; } }
else { process.stderr.write('usage: node runner.cjs --contract-check | --host-map-entry | --verify-7872-handoff\n'); process.exitCode = 2; }
