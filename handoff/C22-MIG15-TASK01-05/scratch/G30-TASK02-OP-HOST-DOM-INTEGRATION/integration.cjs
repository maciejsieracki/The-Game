'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/HOST-DOM-INTEGRATION/01';
const ROOT = path.resolve(__dirname, '..');
const ORIGINAL = path.join(ROOT, 'G30-TASK02-OP-PROBE-DEFENSE-05', 'probe.cjs');
const ORIGINAL_BYTES = 33249;
const ORIGINAL_SHA = '1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6';
const HOST_PW = path.resolve(ROOT, 'G30-host-pw1561', 'node_modules', 'playwright-core');
const HOST_PW_PACKAGE = path.join(HOST_PW, 'package.json');
const HOST_PW_BYTES = 1454;
const HOST_PW_SHA = '428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27';

function hashFile(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function verifyPins() {
  if (!fs.existsSync(ORIGINAL)) throw new Error('BLOCK: original defense-05 probe missing');
  const original = { path: path.relative(ROOT, ORIGINAL).replace(/\\/g, '/'), bytes: fs.statSync(ORIGINAL).size, sha256: hashFile(ORIGINAL) };
  if (original.bytes !== ORIGINAL_BYTES || original.sha256 !== ORIGINAL_SHA) throw new Error('BLOCK: original probe pin mismatch');
  if (!fs.existsSync(HOST_PW_PACKAGE)) throw new Error('BLOCK: host Playwright package is missing');
  const pw = { path: path.relative(ROOT, HOST_PW_PACKAGE).replace(/\\/g, '/'), bytes: fs.statSync(HOST_PW_PACKAGE).size, sha256: hashFile(HOST_PW_PACKAGE), version: require(HOST_PW_PACKAGE).version };
  if (pw.bytes !== HOST_PW_BYTES || pw.sha256 !== HOST_PW_SHA || pw.version !== '1.56.1') throw new Error('BLOCK: host Playwright 1.56.1 pin mismatch');
  return { original, playwrightCore: pw };
}
function fixtureHtml(mode) {
  const hidden = mode === 'aria-hidden-ancestor' ? ' aria-hidden="true"' : '';
  const drawerOpacity = mode === 'opacity-ancestor' ? ' style="opacity:0"' : '';
  const buttonOpacity = mode === 'opacity-button' ? ' style="opacity:0"' : '';
  const overlay = mode === 'overlay' ? '<div id="overlay" aria-label="test occluder"></div>' : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;width:800px;height:600px;font:16px sans-serif}
    .civ-hud-chip{position:absolute;left:20px;top:12px;width:180px;height:34px;background:#eee}
    .civ-cs-drawer{position:absolute;left:40px;top:70px;width:380px;height:300px;border:1px solid #444;background:white}
    .civ-cs-tab{position:absolute;left:18px;top:28px;width:140px;height:42px;z-index:2}
    .civ-cs-tab-panel[data-tab="miasto"]{display:none;position:absolute;left:18px;top:88px;width:300px;height:160px;background:#fafafa}
    .civ-cs-drawer[data-city-open="true"] .civ-cs-tab-panel[data-tab="miasto"]{display:block}
    #overlay{position:fixed;left:55px;top:92px;width:170px;height:60px;z-index:999;background:rgba(20,20,20,.25)}
  </style></head><body>
    <div class="civ-hud-chip" data-act="skarbiec" aria-label="Skarbiec: Dokładnie: 1 000"><span class="civ-hud-chip-val">1k</span></div>
    <section class="civ-cs-drawer" role="dialog" aria-label="Panel miasta" data-city-open="false"${hidden}${drawerOpacity}>
      <h2 id="cname">Test City</h2>
      <button class="civ-cs-tab" role="tab" data-tab="miasto" aria-selected="false"${buttonOpacity}>Miasto</button>
      <div class="civ-cs-tab-panel" data-tab="miasto"><span class="mbadge">Właściciel: <b class="gold">Gracz</b></span></div>
    </section>
    ${overlay}
    <script>document.querySelector('.civ-cs-tab').addEventListener('click',function(){this.setAttribute('aria-selected','true');this.closest('.civ-cs-drawer').setAttribute('data-city-open','true')})</script>
  </body></html>`;
}
async function tabState(page) {
  return page.locator('.civ-cs-tab').evaluate(el => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { clicks: Number(el.dataset.clicks || 0), selected: el.getAttribute('aria-selected'), width: r.width, height: r.height,
      hitTarget: !!hit && (hit === el || el.contains(hit)), hitId: hit && hit.id || null, overlayAtCenter: hit && hit.id === 'overlay' };
  });
}
async function runFixturePage(page, probe, mode) {
  await page.setContent(fixtureHtml(mode), { waitUntil: 'domcontentloaded' });
  const tab = page.locator('.civ-cs-tab');
  await tab.evaluate(el => el.addEventListener('click', () => { el.dataset.clicks = String(Number(el.dataset.clicks || 0) + 1); }));
  const initial = await tabState(page);
  assert.ok(initial.width > 0 && initial.height > 0, `${mode}: real nonempty layout`);
  if (mode === 'overlay') assert.equal(initial.overlayAtCenter, true, 'elementFromPoint identifies the real overlay at the button center');
  else assert.equal(initial.hitTarget, true, `${mode}: elementFromPoint identifies the real button`);
  if (mode === 'click') {
    const snapshot = await probe.readHostPublicSnapshot(page, 'Test City');
    const final = await tabState(page);
    assert.equal(snapshot.cityName, 'Test City');
    assert.deepEqual(snapshot.ownerTexts, ['Gracz']);
    assert.equal(snapshot.tabAction.clicked, true);
    assert.equal(final.clicks, 1, 'ordinary Playwright click reaches the real visible public tab');
    assert.equal(final.selected, 'true');
    return { mode, status: 'PASS', initial, final, snapshot };
  }
  const expectedReason = {
    overlay: /interaction-point-occluded/,
    'opacity-button': /zero-opacity-element-or-ancestor/,
    'opacity-ancestor': /zero-opacity-element-or-ancestor/,
    'aria-hidden-ancestor': /aria-hidden-ancestor/,
  }[mode];
  await assert.rejects(() => probe.readHostPublicSnapshot(page, 'Test City'), expectedReason, `${mode}: original probe must refuse before public click`);
  const final = await tabState(page);
  assert.equal(final.clicks, 0, `${mode}: refused control receives no click`);
  assert.equal(final.selected, 'false');
  return { mode, status: 'PASS_REFUSED', reason: expectedReason.source, initial, final };
}
async function hostRun() {
  const report = { taskKey: TASK_KEY, mode: 'host-existing-chrome-isolated-playwright-dom', status: 'BLOCK', browserLaunched: false,
    productPageTouched: false, productStateChanged: false, startedUtc: new Date().toISOString(), inputPins: [], productSession: 'UNKNOWN', productTurn: 'UNKNOWN', cases: [], reason: null };
  let browser; let page;
  try {
    if (process.env.C22_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: C22_HOST_FLOCK_HELD=1 required while shared host flock is held');
    const endpoint = process.env.C22_CDP_ENDPOINT;
    if (!endpoint) throw new Error('BLOCK: C22_CDP_ENDPOINT must identify an already-running approved host Chrome');
    report.inputPins = verifyPins();
    const pw = require(HOST_PW);
    browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const context = browser.contexts()[0];
    if (!context) throw new Error('BLOCK: attached host Chrome has no browser context');
    page = await context.newPage();
    const probe = require(ORIGINAL);
    for (const mode of ['click', 'overlay', 'opacity-button', 'opacity-ancestor', 'aria-hidden-ancestor']) {
      report.cases.push(await runFixturePage(page, probe, mode));
    }
    report.status = 'PASS_ISOLATED_HOST_DOM_FIXTURE';
    report.reason = 'Five real-layout cases passed in a new isolated blank page of the already-running host Chrome; the product tab was not navigated or mutated.';
  } catch (error) { report.reason = String(error && error.message || error); }
  finally {
    if (page) await page.close().catch(() => {});
    if (browser && browser._connection && typeof browser._connection.close === 'function') browser._connection.close();
    report.endedUtc = new Date().toISOString();
  }
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.status === 'PASS_ISOLATED_HOST_DOM_FIXTURE' ? 0 : 2;
}
function contractCheck() {
  const pins = verifyPins();
  const source = fs.readFileSync(__filename, 'utf8');
  for (const token of ['elementFromPoint', 'opacity-ancestor', 'aria-hidden-ancestor', 'probe.readHostPublicSnapshot', 'context.newPage']) {
    if (!source.includes(token)) throw new Error(`BLOCK: integration contract token missing: ${token}`);
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false, productRuntime: 'NOT_RUN', pins }, null, 2) + '\n');
}
if (process.argv.includes('--contract-check')) contractCheck();
else if (process.argv.includes('--host-run')) hostRun();
else { process.stderr.write('Usage: node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION/integration.cjs --contract-check | --host-run\n'); process.exitCode = 2; }
