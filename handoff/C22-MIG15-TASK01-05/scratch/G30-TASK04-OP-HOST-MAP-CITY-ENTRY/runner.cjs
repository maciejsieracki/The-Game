'use strict';

// Read-only gate + optional existing-host click on a public city marker.
// This never starts a city, purchases anything, launches Chrome, or navigates.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { fileURLToPath } = require('node:url');
const TASK_KEY = 'C22/MIG15/TASK04/G30/OP/HOST-MAP-CITY-ENTRY/01';
const PW_VERSION = '1.56.1';
const HOST_PW_ROOT = path.resolve(__dirname, '..', 'G30-host-pw1561', 'node_modules', 'playwright-core');
const HOST_PACKAGE_SHA256 = '428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27';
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
function verifyBuild(dir) {
  check(dir, 'G30_FROZEN_BUILD is required');
  const build = path.resolve(dir), files = [];
  for (const pin of BUILD_PINS) {
    const file = path.join(build, pin.name);
    check(fs.existsSync(file) && fs.statSync(file).isFile(), `missing pinned build file ${pin.name}`);
    const got = { name: pin.name, bytes: fs.statSync(file).size, sha256: sha256(file) };
    check(got.bytes === pin.bytes && got.sha256 === pin.sha256, `frozen build pin mismatch ${JSON.stringify(got)}`);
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
  try { const u = new URL(url); if (u.protocol !== 'file:') return { ok: false, reason: `expected file URL; got ${u.protocol}` }; const active = fileURLToPath(u), expected = path.join(buildDir, 'index.html'); return { ok: samePath(active, expected), active, expected }; }
  catch (e) { return { ok: false, reason: String(e.message || e) }; }
}
function normalize(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl'); }
function classifyMarkerSet(markers, targetName) {
  if (!Array.isArray(markers) || markers.length === 0) return { status: 'BLOCK_NO_PUBLIC_CITY_MARKER', reason: 'map exposes no public DOM marker with an accessible city name' };
  const named = markers.filter(m => normalize(m.name) === normalize(targetName));
  if (named.length === 0) return { status: 'BLOCK_OTHER_CITY', reason: 'the requested city name is not present on a public marker' };
  if (named.length !== 1) return { status: 'BLOCK_AMBIGUOUS_CITY_MARKER', reason: `found ${named.length} public markers with the requested name` };
  const marker = named[0];
  if (/(\bai\b|obce|foreign|miasto-panstwo|miasto panstwo)/i.test(normalize(marker.publicLabel))) return { status: 'BLOCK_FOREIGN_CITY', reason: 'public marker identifies a non-player city' };
  if (!/(\bgracz\b|twoje miasto|player-owned|twoje)/i.test(normalize(marker.publicLabel))) return { status: 'BLOCK_OWNER_UNVERIFIABLE', reason: 'public marker has no player-ownership cue' };
  if (!marker.visible) return { status: 'BLOCK_MARKER_HIDDEN', reason: 'public city marker is not visible' };
  if (!marker.topHit) return { status: 'BLOCK_OVERLAY', reason: 'another visible element covers the marker hit point' };
  return { status: 'READY_TO_OPEN', marker };
}
function postClickCityGate(actualName, expectedName, ownerLabel) {
  if (!actualName) return { ok: false, status: 'BLOCK_CITY_VIEW_NAME_MISSING' };
  if (normalize(actualName) !== normalize(expectedName)) return { ok: false, status: 'BLOCK_OTHER_CITY' };
  if (!/(\bgracz\b|twoje miasto|player-owned|twoje)/i.test(normalize(ownerLabel))) return { ok: false, status: 'BLOCK_FOREIGN_CITY' };
  return { ok: true, status: 'CITY_VIEW_CONFIRMED' };
}
function contractCheck() {
  const source = fs.readFileSync(__filename, 'utf8');
  const good = classifyMarkerSet([{ name: 'Nowe Miasto', publicLabel: 'Miasto Nowe Miasto — Gracz', visible: true, topHit: true }], 'Nowe Miasto');
  const overlay = classifyMarkerSet([{ name: 'Nowe Miasto', publicLabel: 'Miasto Nowe Miasto — Gracz', visible: true, topHit: false }], 'Nowe Miasto');
  const ambiguous = classifyMarkerSet([
    { name: 'Nowe Miasto', publicLabel: 'Miasto Nowe Miasto — Gracz', visible: true, topHit: true },
    { name: 'Nowe Miasto', publicLabel: 'Miasto Nowe Miasto — Gracz', visible: true, topHit: true },
  ], 'Nowe Miasto');
  const foreign = classifyMarkerSet([{ name: 'Nowe Miasto', publicLabel: 'Miasto Nowe Miasto — AI', visible: true, topHit: true }], 'Nowe Miasto');
  const noMarker = classifyMarkerSet([], 'Nowe Miasto');
  check(good.status === 'READY_TO_OPEN', 'unique owned marker should be ready');
  check(overlay.status === 'BLOCK_OVERLAY' && ambiguous.status === 'BLOCK_AMBIGUOUS_CITY_MARKER' && foreign.status === 'BLOCK_FOREIGN_CITY', 'map-marker negatives failed');
  check(noMarker.status === 'BLOCK_NO_PUBLIC_CITY_MARKER', 'missing public marker must block explicitly');
  check(postClickCityGate('Nowe Miasto', 'Nowe Miasto', 'Gracz').ok && !postClickCityGate('Obce Miasto', 'Nowe Miasto', 'AI').ok, 'city-view name/owner guard failed');
  check(BUILD_PINS.length === 4 && BUILD_PINS.every(p => /^[a-f0-9]{64}$/.test(p.sha256)), 'build pins missing');
  const privateHook = 'window.__empire' + 'RecruitTestDebug';
  const noPrivateHook = !source.includes(privateHook);
  check(noPrivateHook && source.includes('[data-public-city-marker]'), 'marker gate must use public DOM only');
  const wrongUrl = verifyPinnedPageUrl('file:///C:/other-build/index.html', 'C:/pinned-build');
  check(!wrongUrl.ok, 'wrong active build URL must block');
  const dependency = verifyDependency();
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', dependency, buildPinCount: BUILD_PINS.length, markerCases: { positive: good.status, overlay: overlay.status, ambiguous: ambiguous.status, foreign: foreign.status, absent: noMarker.status }, wrongUrlBlocked: true, noPrivateHook, purchaseOrFoundAction: false, attachAttempts: 0 }, null, 2) + '\n');
}
function outputDir() { fs.mkdirSync(OUT, { recursive: true }); const stamp = new Date().toISOString().replace(/[-:.]/g, ''); const dir = path.join(OUT, `${stamp}-${crypto.randomBytes(3).toString('hex')}`); fs.mkdirSync(dir); return dir; }
async function topHit(page, locator) {
  const handle = await locator.elementHandle();
  if (!handle) return false;
  return page.evaluate(el => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && (hit === el || el.contains(hit));
  }, handle);
}
async function hostMapEntry(expectedName) {
  const report = { taskKey: TASK_KEY, status: 'BLOCK', mode: 'existing-host-map-public-marker-no-mutation', startedUtc: new Date().toISOString(), expectedName, foundCity: false, purchaseClicked: false, cityFounded: false };
  const dir = outputDir();
  const save = () => fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  let browser;
  try {
    check(process.env.G30_HOST_FLOCK_HELD === '1', 'shared host lock declaration missing');
    check(process.env.G30_CDP_ENDPOINT, 'existing approved host CDP endpoint missing');
    check(expectedName, 'G30_TARGET_CITY_NAME is required; do not guess');
    const build = verifyBuild(process.env.G30_FROZEN_BUILD);
    report.build = build;
    report.dependency = verifyDependency();
    const { chromium } = require(HOST_PW_ROOT);
    browser = await chromium.connectOverCDP(process.env.G30_CDP_ENDPOINT, { timeout: 15000 });
    const contexts = browser.contexts();
    check(contexts.length === 1, `expected exactly one host context, found ${contexts.length}`);
    const pages = contexts[0].pages();
    check(pages.length === 1, `expected exactly one already-open map page, found ${pages.length}`);
    const page = pages[0];
    const url = verifyPinnedPageUrl(page.url(), build.build);
    check(url.ok, `active tab is not the pinned build: ${JSON.stringify(url)}`);
    report.activePageUrl = url;
    check(await page.locator('.civ-v-w3-city-name').count() === 0, 'city view is already open; this step only starts from the map');
    const body = await page.locator('body').innerText();
    check(!normalize(body).includes('zaloz miasto'), 'map is in city-founding mode; this step must not found a city');

    const markers = page.locator('[data-public-city-marker], [role="button"][aria-label*="miasto" i], button[aria-label*="miasto" i]');
    const count = await markers.count();
    const observations = [];
    for (let i = 0; i < count; i++) {
      const marker = markers.nth(i);
      if (!await marker.isVisible().catch(() => false)) continue;
      const label = [await marker.getAttribute('aria-label'), await marker.getAttribute('title'), await marker.innerText().catch(() => '')].filter(Boolean).join(' ').trim();
      const namedAttr = await marker.getAttribute('data-city-name');
      const name = namedAttr || (normalize(label).includes(normalize(expectedName)) ? expectedName : label);
      observations.push({ marker, info: { name, publicLabel: label, visible: true, topHit: await topHit(page, marker) } });
    }
    const classified = classifyMarkerSet(observations.map(x => x.info), expectedName);
    if (classified.status === 'BLOCK_NO_PUBLIC_CITY_MARKER') {
      report.status = classified.status;
      report.requiredUiState = 'Open the already-running pinned map with a unique, visible, accessible DOM marker for the existing player-owned city. Marker must expose the exact city name and a public Gracz/Twoje cue, not only a canvas/WebGL badge. Keep overlays away from the marker hit point.';
      report.staticSourceNote = 'City badge source currently creates a THREE.Sprite backed by CanvasTexture; no public DOM marker was found in the static source scan.';
      report.markerCandidateCount = count;
      save();
      process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, requiredUiState: report.requiredUiState, outputDir: dir, purchaseClicked: false, cityFounded: false }) + '\n');
      return;
    }
    check(classified.status === 'READY_TO_OPEN', `${classified.status}: ${classified.reason}`);
    const selected = observations.find(x => x.info === classified.marker);
    check(selected, 'classified public marker handle is unavailable');
    await selected.marker.click();
    await page.waitForSelector('.civ-v-w3-city-name', { state: 'visible', timeout: 10000 });
    const actual = (await page.locator('.civ-v-w3-city-name').innerText()).trim();
    const gate = postClickCityGate(actual, expectedName, selected.info.publicLabel);
    check(gate.ok, `${gate.status}: city view did not match public marker`);
    report.status = 'CITY_VIEW_OPENED_NO_MUTATION';
    report.cityViewName = actual;
    report.marker = { name: selected.info.name, publicLabel: selected.info.publicLabel, topHit: selected.info.topHit };
    report.purchaseClicked = false;
    report.cityFounded = false;
    save();
  } catch (e) {
    report.status = 'BLOCK';
    report.error = String(e && e.stack || e);
    if (!report.requiredUiState) report.requiredUiState = 'Provide a pinned already-running map page and a unique public player-city marker with name/owner accessible label; no settlement/founding stage.';
    save();
  } finally { if (browser) await browser.close().catch(() => {}); }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: dir, purchaseClicked: false, cityFounded: false }) + '\n');
}
if (process.argv[2] === '--contract-check') contractCheck();
else if (process.argv[2] === '--host-map-entry') hostMapEntry(process.env.G30_TARGET_CITY_NAME || '').catch(e => { process.stderr.write(`${e.stack || e}\n`); process.exitCode = 2; });
else { process.stderr.write('usage: node runner.cjs --contract-check | --host-map-entry\n'); process.exitCode = 2; }
