'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK02/G31/OP/FIXTURE-ISOLATED/DEFENSE-01';
const ROOT = path.resolve(__dirname, '..');
const ORIGINAL = path.join(ROOT, 'G30-TASK02-OP-PROBE-DEFENSE-05', 'probe.cjs');
const ORIGINAL_PIN = { bytes: 33249, sha256: '1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6' };
const HOST_PW = path.resolve(ROOT, 'G30-host-pw1561', 'node_modules', 'playwright-core');
const HOST_PW_PACKAGE = path.join(HOST_PW, 'package.json');
const PINS = [
  { file: ORIGINAL, bytes: 33249, sha256: '1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6' },
  { file: path.join(ROOT, 'G30-TASK02-OP-SELECTOR-CONFIG', 'selectors.json'), bytes: 1340, sha256: '6bfd255d4cfcb89747cad5c4a6f5c6bea95bf954adee8385c074b4fab441a432' },
  { file: path.join(ROOT, 'G30-TASK02-OP-SELECTOR-CONFIG', 'selector-config.test.cjs'), bytes: 3110, sha256: '6241f1669af31d14da5ceef7e8592198b1587ffcf0d76a0017916b7b6a48c52c' },
  { file: path.join(ROOT, 'G30-TASK02-OP-PROBE-DEFENSE-01', 'probe.cjs'), bytes: 6317, sha256: '665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0' },
  { file: HOST_PW_PACKAGE, bytes: 1454, sha256: '428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27' },
];
function fileSha(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function loadOriginal() {
  const savedArgv = process.argv;
  try { process.argv = savedArgv.slice(0, 2); return require(ORIGINAL); }
  finally { process.argv = savedArgv; }
}
function verifyPins() {
  return PINS.map(pin => {
    if (!fs.existsSync(pin.file)) throw new Error(`BLOCK: pinned input missing ${path.basename(pin.file)}`);
    const bytes = fs.statSync(pin.file).size;
    const sha256 = fileSha(pin.file);
    if (bytes !== pin.bytes || sha256 !== pin.sha256) throw new Error(`BLOCK: input pin mismatch ${path.basename(pin.file)}`);
    return { path: path.relative(ROOT, pin.file).replace(/\\/g, '/'), bytes, sha256,
      ...(pin.file === HOST_PW_PACKAGE ? { version: require(HOST_PW_PACKAGE).version } : {}) };
  });
}
function fixtureHtml({ name = 'Test City', owner = 'Gracz', balance = '80', mode = 'normal', selected = false } = {}) {
  const hidden = mode === 'aria-hidden-ancestor' ? ' aria-hidden="true"' : '';
  const opacity = mode === 'opacity-ancestor' ? ' style="opacity:0"' : '';
  const buttonOpacity = mode === 'opacity-button' ? ' style="opacity:0"' : '';
  const overlay = mode === 'overlay' ? '<div id="overlay"></div>' : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;width:800px;height:600px;font:16px sans-serif}
    .civ-hud-chip{position:absolute;left:20px;top:12px;width:180px;height:34px;background:#eee}
    .civ-cs-drawer{position:absolute;left:40px;top:70px;width:380px;height:300px;border:1px solid #444;background:white}
    .civ-cs-tab{position:absolute;left:18px;top:28px;width:140px;height:42px;z-index:2}
    .civ-cs-tab-panel[data-tab="miasto"]{display:none;position:absolute;left:18px;top:88px;width:300px;height:160px;background:#fafafa}
    .civ-cs-drawer[data-city-open="true"] .civ-cs-tab-panel[data-tab="miasto"]{display:block}
    #overlay{position:fixed;left:55px;top:92px;width:170px;height:60px;z-index:999;background:rgba(20,20,20,.25)}
  </style></head><body>
    <div class="civ-hud-chip" data-act="skarbiec" aria-label="Skarbiec: Dokładnie: ${balance}"><span class="civ-hud-chip-val">${balance}</span></div>
    <section class="civ-cs-drawer" role="dialog" aria-label="Panel miasta" data-city-open="${selected && mode !== 'stale-tab'}"${hidden}${opacity}>
      <h2 id="cname">${name}</h2>
      <button class="civ-cs-tab" role="tab" data-tab="miasto" aria-selected="${selected}"${buttonOpacity}>Miasto</button>
      <div class="civ-cs-tab-panel" data-tab="miasto"><span class="mbadge">Właściciel: <b class="gold">${owner}</b></span></div>
    </section>
    ${overlay}
    <script>document.querySelector('.civ-cs-tab').addEventListener('click',function(){this.setAttribute('aria-selected','true');this.closest('.civ-cs-drawer').setAttribute('data-city-open','true')})</script>
  </body></html>`;
}
async function newFixture(context, config = {}) {
  const page = await context.newPage();
  await page.setContent(fixtureHtml(config), { waitUntil: 'domcontentloaded' });
  await page.locator('.civ-cs-tab').evaluate(el => el.addEventListener('click', () => { el.dataset.clicks = String(Number(el.dataset.clicks || 0) + 1); }));
  return page;
}
async function clickState(page) {
  return page.locator('.civ-cs-tab').evaluate(el => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { clicks: Number(el.dataset.clicks || 0), selected: el.getAttribute('aria-selected'), width: r.width, height: r.height,
      hitButton: !!hit && (hit === el || el.contains(hit)), hitOverlay: !!hit && hit.id === 'overlay' };
  });
}
async function visibilityCases(context, probe) {
  const results = [];
  const ok = await newFixture(context, { owner: 'Gracz', balance: '80' });
  const initial = await clickState(ok);
  assert.ok(initial.width > 0 && initial.height > 0);
  assert.equal(initial.hitButton, true);
  const snapshot = await probe.readHostPublicSnapshot(ok, 'Test City');
  assert.equal(snapshot.cityName, 'Test City'); assert.deepEqual(snapshot.ownerTexts, ['Gracz']);
  assert.equal(snapshot.tabAction.clicked, true); assert.equal((await clickState(ok)).clicks, 1);
  results.push({ case: 'public-click', status: 'PASS' }); await ok.close();
  for (const [mode, reason] of [
    ['overlay', /interaction-point-occluded/],
    ['opacity-button', /zero-opacity-element-or-ancestor/],
    ['opacity-ancestor', /zero-opacity-element-or-ancestor/],
    ['aria-hidden-ancestor', /aria-hidden-ancestor/],
  ]) {
    const page = await newFixture(context, { mode });
    const before = await clickState(page);
    assert.ok(before.width > 0 && before.height > 0);
    if (mode === 'overlay') assert.equal(before.hitOverlay, true, 'real elementFromPoint hits overlay');
    else assert.equal(before.hitButton, true, `${mode} has real hit-test geometry before style/ancestor guard`);
    await assert.rejects(() => probe.readHostPublicSnapshot(page, 'Test City'), reason);
    const after = await clickState(page); assert.equal(after.clicks, 0); assert.equal(after.selected, 'false');
    results.push({ case: mode, status: 'PASS_REFUSED' }); await page.close();
  }
  return results;
}
async function publicRejectionCases(context, probe) {
  const cases = [];
  const wrongCity = await newFixture(context, { owner: 'Gracz', balance: '80' });
  const wrongCityStart = await clickState(wrongCity);
  await assert.rejects(() => probe.readHostPublicSnapshot(wrongCity, 'Other City'), /expected exactly one visible host city panel.*matched 0/);
  const wrongCityEnd = await clickState(wrongCity);
  assert.equal(wrongCityStart.clicks, 0); assert.equal(wrongCityEnd.clicks, 0);
  cases.push({ case: 'wrong-city-before-click', status: 'PASS_REFUSED' }); await wrongCity.close();

  const before = await newFixture(context, { owner: 'AI', balance: '100' });
  const wrongOwner = await newFixture(context, { owner: 'AI', balance: '80' });
  const wrongOwnerReadback = await newFixture(context, { owner: 'AI', balance: '80' });
  await assert.rejects(() => probe.validateHostPublicSnapshots(before, wrongOwner, wrongOwnerReadback,
    { expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20 }), /FAIL: owner after acceptance is/);
  cases.push({ case: 'wrong-owner-via-original-validator', status: 'PASS_REJECTED' });
  await before.close(); await wrongOwner.close(); await wrongOwnerReadback.close();

  const beforeBalance = await newFixture(context, { owner: 'AI', balance: '100' });
  const wrongBalance = await newFixture(context, { owner: 'Gracz', balance: '85' });
  const wrongBalanceReadback = await newFixture(context, { owner: 'Gracz', balance: '85' });
  await assert.rejects(() => probe.validateHostPublicSnapshots(beforeBalance, wrongBalance, wrongBalanceReadback,
    { expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20 }), /FAIL: balance delta -15 does not equal expected -20/);
  cases.push({ case: 'wrong-balance-via-original-validator', status: 'PASS_REJECTED' });
  await beforeBalance.close(); await wrongBalance.close(); await wrongBalanceReadback.close();

  const staleBefore = await newFixture(context, { owner: 'AI', balance: '100' });
  const freshAccept = await newFixture(context, { owner: 'Gracz', balance: '80' });
  const staleReadback = await newFixture(context, { owner: 'AI', balance: '100' });
  await assert.rejects(() => probe.validateHostPublicSnapshots(staleBefore, freshAccept, staleReadback,
    { expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20 }), /FAIL: expected owner was not preserved after readback/);
  cases.push({ case: 'stale-readback-via-original-validator', status: 'PASS_REJECTED' });
  await staleBefore.close(); await freshAccept.close(); await staleReadback.close();

  const staleTab = await newFixture(context, { owner: 'AI', balance: '100', selected: true, mode: 'stale-tab' });
  await assert.rejects(() => probe.readHostPublicSnapshot(staleTab, 'Test City'), /did not become visible|Timeout/);
  assert.equal((await clickState(staleTab)).clicks, 0, 'stale selected-but-hidden tab receives no click');
  cases.push({ case: 'stale-selected-hidden-tab', status: 'PASS_REFUSED' }); await staleTab.close();
  return cases;
}
async function hostRun() {
  const report = { taskKey: TASK_KEY, mode: 'host-isolated-real-dom-defense-copy', status: 'BLOCK', browserLaunched: false,
    productPageTouched: false, productStateChanged: false, startedUtc: new Date().toISOString(), inputPins: [],
    productSession: 'UNKNOWN', productTurn: 'UNKNOWN', cases: [], hostFlock: null, hostChrome: null, reason: null };
  let browser; const pages = [];
  try {
    if (process.env.C22_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: C22_HOST_FLOCK_HELD=1 required while shared host flock is held');
    if (process.env.C22_HOST_FLOCK_ATTESTATION !== 'wsl-flock:/workspace/scratch/c22-heavy.lock') throw new Error('BLOCK: host command must run beneath the documented WSL flock wrapper');
    report.hostFlock = { attestation: process.env.C22_HOST_FLOCK_ATTESTATION, lockPath: '/workspace/scratch/c22-heavy.lock', wrapper: 'wsl.exe -d Ubuntu --exec flock -n' };
    const endpoint = process.env.C22_CDP_ENDPOINT;
    if (!endpoint) throw new Error('BLOCK: C22_CDP_ENDPOINT must identify an already-running approved host Chrome');
    const endpointUrl = new URL(endpoint);
    if (endpointUrl.protocol !== 'http:' || endpointUrl.hostname !== '127.0.0.1' || endpointUrl.port !== '9222') throw new Error('BLOCK: endpoint must be host loopback Chrome at 127.0.0.1:9222');
    const expectedProfile = process.env.C22_EXPECTED_PROFILE_DIR;
    if (!expectedProfile) throw new Error('BLOCK: expected isolated Chrome profile directory is absent');
    const normalizedProfile = path.resolve(expectedProfile).replace(/[\\/]+$/, '').toLowerCase();
    report.inputPins = verifyPins();
    const pw = require(HOST_PW);
    const probe = loadOriginal();
    browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const commandSession = await browser.newBrowserCDPSession();
    const commandLineResult = await commandSession.send('Browser.getBrowserCommandLine');
    const commandLine = commandLineResult.arguments;
    if (!Array.isArray(commandLine)) throw new Error('BLOCK: Chrome command-line observer unavailable');
    const profileArgs = commandLine.filter(arg => arg.toLowerCase().startsWith('--user-data-dir='));
    if (profileArgs.length !== 1 || path.resolve(profileArgs[0].slice('--user-data-dir='.length)).replace(/[\\/]+$/, '').toLowerCase() !== normalizedProfile) throw new Error('BLOCK: attached Chrome profile does not match the host isolated profile');
    if (!commandLine.includes('--remote-debugging-address=127.0.0.1') || !commandLine.includes('--remote-debugging-port=9222') || !commandLine.includes('--enable-automation')) throw new Error('BLOCK: attached Chrome command line lacks required loopback/profile identity flags');
    const contexts = browser.contexts();
    if (contexts.length !== 1) throw new Error(`BLOCK: expected exactly one isolated Chrome context, got ${contexts.length}`);
    const context = contexts[0];
    const initialPages = context.pages().map(page => ({ url: page.url(), title: '' }));
    if (initialPages.length !== 1 || initialPages.some(page => page.url !== 'about:blank')) throw new Error('BLOCK: isolated Chrome must contain exactly one untouched about:blank page');
    report.hostChrome = { version: browser.version(), endpoint: endpointUrl.origin, expectedProfile: normalizedProfile, observedProfile: normalizedProfile, commandLine, initialPages };
    const results = [];
    // Keep every fixture page isolated, on real browser layout, and away from the product page.
    const wrapper = { ...probe, readHostPublicSnapshot: async (...args) => probe.readHostPublicSnapshot(...args) };
    results.push(...await visibilityCases({ newPage: async () => { const p = await newFixture(context); pages.push(p); return p; } }, wrapper));
    results.push(...await publicRejectionCases({ newPage: async () => { const p = await newFixture(context); pages.push(p); return p; } }, wrapper));
    report.cases = results;
    report.status = 'PASS_ISOLATED_DOM_REJECTIONS';
    report.reason = 'Original reader and validator rejected wrong city, wrong owner/balance, stale readback/tab state, and visually invalid targets in real isolated browser DOM.';
  } catch (error) { report.reason = String(error && error.message || error); }
  finally {
    for (const page of pages) await page.close().catch(() => {});
    if (browser && browser._connection && typeof browser._connection.close === 'function') browser._connection.close();
    report.endedUtc = new Date().toISOString();
  }
  fs.writeFileSync(path.join(__dirname, 'host-report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'w' });
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.status === 'PASS_ISOLATED_DOM_REJECTIONS' ? 0 : 2;
}
function contractCheck() {
  const pins = verifyPins();
  const source = fs.readFileSync(__filename, 'utf8');
  for (const token of ['loadOriginal()', 'savedArgv.slice(0, 2)', 'readHostPublicSnapshot', 'validateHostPublicSnapshots', 'wrong-city-before-click', 'wrong-owner-via-original-validator', 'wrong-balance-via-original-validator', 'stale-readback-via-original-validator', 'elementFromPoint', 'C22_HOST_FLOCK_ATTESTATION', 'Browser.getBrowserCommandLine', 'C22_EXPECTED_PROFILE_DIR', 'initialPages']) {
    if (!source.includes(token)) throw new Error(`BLOCK: defense case missing ${token}`);
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false, hostCases: 'NOT_RUN', pins }, null, 2) + '\n');
}
module.exports = { hostRun, contractCheck, loadOriginal };
if (require.main === module) {
  if (process.argv.includes('--contract-check')) contractCheck();
  else if (process.argv.includes('--host-run')) hostRun();
  else { process.stderr.write('Usage: node scratch/G31-TASK02-OP-FIXTURE-ISOLATED-DEFENSE-01/defense.cjs --contract-check | --host-run\n'); process.exitCode = 2; }
}
