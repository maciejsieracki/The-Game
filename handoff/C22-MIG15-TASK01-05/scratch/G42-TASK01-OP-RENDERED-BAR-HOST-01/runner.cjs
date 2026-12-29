'use strict';

// Host-only Playwright fixture. It never launches Chrome and never loads the game.
// A blank host tab renders only the frozen package-bar/offer-row fragment and
// counts fixture click events instead of invoking game actions.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const actionBound = require('./package-action-bound-click.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const BUILD_INDEX = path.join(ROOT, 'scratch', 'host-task14-cfbe3ae0-02', 'index.html');
const INDEX_PIN = { bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' };
const ACTION_BOUND_PIN = { bytes: 6962, sha256: '9a842464142c958035554cddc7ec4c30acc7848f801a878c07f5ba09aca4547b' };
const BASELINE_PIN = { bytes: 8118, sha256: '39be266affbe275350f1a42d5c1933c194a68241dd3a0309794cf36aa50df844' };
const PLAYWRIGHT_PATH = path.join(ROOT, 'scratch', 'G30-host-pw1561', 'node_modules', 'playwright-core');
const PLAYWRIGHT_VERSION = '1.56.1';
const TASK_KEY = 'C22/MIG15/TASK01/G42/OP/RENDERED-BAR-HOST/01';
const OFFER_ID = 'diplo-pend-7-package-8-1';

function sha256(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function pinnedFile(file, pin) {
  if (!fs.existsSync(file)) throw new Error(`BLOCK: missing pinned file ${file}`);
  const got = { path: path.relative(ROOT, file).replaceAll('\\', '/'), bytes: fs.statSync(file).size, sha256: sha256(file) };
  if (got.bytes !== pin.bytes || got.sha256 !== pin.sha256) throw new Error(`BLOCK: pin mismatch ${JSON.stringify(got)}`);
  return got;
}
function preflight() {
  const index = pinnedFile(BUILD_INDEX, INDEX_PIN);
  const actionBound = pinnedFile(path.join(__dirname, 'package-action-bound-click.cjs'), ACTION_BOUND_PIN);
  const baseline = pinnedFile(path.join(__dirname, 'baseline-source.cjs'), BASELINE_PIN);
  const source = fs.readFileSync(BUILD_INDEX, 'utf8');
  const templateMarkers = [
    'function _Tt(n)', 'da-negot-actionbar da-negot-actionbar--package',
    'data-negot-act="accept-package"', 'data-negot-act="reject-package"',
    'function qTt(n)', 'da-negot incoming da-negot-linked da-negot-linked-they',
    'data-negot-id="',
  ];
  const missing = templateMarkers.filter(marker => !source.includes(marker));
  if (missing.length) throw new Error(`BLOCK: frozen template markers absent: ${missing.join(', ')}`);
  const pwPackage = path.join(PLAYWRIGHT_PATH, 'package.json');
  const pw = JSON.parse(fs.readFileSync(pwPackage, 'utf8'));
  if (pw.version !== PLAYWRIGHT_VERSION) throw new Error(`BLOCK: playwright-core ${pw.version}, expected ${PLAYWRIGHT_VERSION}`);
  return {
    pins: { frozenIndex: index, seq8749ActionBound: actionBound, copiedBaselineDependency: baseline },
    templateMarkers,
    playwrightCore: { version: pw.version, packageJsonSha256: sha256(pwPackage) },
  };
}

function escaped(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// This fragment follows the pinned _Tt package-wide actionbar and qTt incoming
// row classes/attributes. It is rendered in a blank tab; handlers only append
// a fixture event and cannot reach any game code.
function renderedFragment(offerId = OFFER_ID) {
  const id = escaped(offerId);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font:14px Arial;margin:24px}.civ-diplo-aud{display:block;width:560px;padding:12px;border:1px solid #888}
    .da-card.you .da-civname{display:inline-block}.da-negot{display:block;margin:8px 0;padding:8px;border:1px solid #888}
    .da-negot-actionbar{display:block;margin:8px 0;padding:8px;border:1px solid #888}.da-btnrow{display:flex;gap:8px}
    .sp-event{display:block;margin:8px 0;padding:8px;border:1px solid #aaa}
  </style></head><body>
    <div class="sp-event" data-id="${id}"><span>Incoming package offer ${id}</span></div>
    <section class="civ-diplo-aud">
      <div class="da-card you"><span class="da-civname">Player Seven</span></div>
      <div class="da-negot incoming da-negot-linked da-negot-linked-they" data-negot-id="${id}">
        <div class="da-nm"><span class="dir">Their offer</span><span>Package</span></div>
        <div class="da-deal-detail">2 iron for 3 gold</div>
      </div>
      <div class="da-negot-actionbar da-negot-actionbar--package">
        <div class="da-btnrow">
          <button type="button" class="acc" data-negot-act="accept-package">Accept package</button>
          <button type="button" class="rej" data-negot-act="reject-package">Reject package</button>
        </div>
      </div>
    </section>
    <script>
      window.__safeEvents = [];
      document.querySelectorAll('.da-negot-actionbar button').forEach(button => {
        button.addEventListener('click', () => window.__safeEvents.push(button.getAttribute('data-negot-act')));
      });
    </script>
  </body></html>`;
}

function assert(condition, message) { if (!condition) throw new Error(`FAIL: ${message}`); }
async function loadFixture(page) {
  await page.setContent(renderedFragment(), { waitUntil: 'load' });
  return page.evaluate(() => ({
    offerId: document.querySelector('.da-negot[data-negot-id]').getAttribute('data-negot-id'),
    playerLabel: document.querySelector('.da-card.you .da-civname').innerText.trim(),
    inboxDetail: document.querySelector('.sp-event[data-id]').innerText.replace(/\s+/g, ' ').trim(),
    diplomacyDetail: document.querySelector('.civ-diplo-aud .da-negot[data-negot-id]').innerText.replace(/\s+/g, ' ').trim(),
  })).then(snapshot => ({ ...snapshot, turn: 8 }));
}
async function events(page) { return page.evaluate(() => window.__safeEvents.slice()); }
async function freshPage(browser) { const page = await browser.newPage(); await loadFixture(page); return page; }
async function runFixtureCases(browser) {
  const checks = [];
  for (const [action, expectedEvent] of [['accept', 'accept-package'], ['decline', 'reject-package']]) {
    const page = await freshPage(browser);
    const expected = await loadFixture(page);
    const result = await actionBound.clickFresh(page, expected, action);
    const ledger = await events(page);
    assert(result.status === 'CLICKED' && result.action === action, `${action} did not return CLICKED: ${JSON.stringify(result)}`);
    assert(ledger.length === 1 && ledger[0] === expectedEvent, `${action} did not append exactly its fixture event: ${JSON.stringify(ledger)}`);
    checks.push({ id: `button-${action}`, result: 'FIXTURE_OK', resultValue: result, safeEvents: ledger });
    await page.close();
  }

  {
    const page = await freshPage(browser); const expected = await loadFixture(page);
    await page.evaluate(() => { document.querySelector('.da-card.you .da-civname').innerText = 'Player Eight'; });
    const result = await actionBound.clickFresh(page, expected, 'accept');
    const ledger = await events(page);
    assert(result.status === 'BLOCK' && ledger.length === 0, `player replacement was not blocked: ${JSON.stringify({ result, ledger })}`);
    checks.push({ id: 'substitute-player', result: 'BLOCKED', reason: result.reason, safeEvents: ledger }); await page.close();
  }
  {
    const page = await freshPage(browser); const expected = await loadFixture(page);
    await page.evaluate(() => { document.querySelector('.civ-diplo-aud .da-negot[data-negot-id]').setAttribute('data-negot-id', 'diplo-pend-7-package-8-2'); });
    const result = await actionBound.clickFresh(page, expected, 'accept');
    const ledger = await events(page);
    assert(result.status === 'BLOCK' && ledger.length === 0, `offer replacement was not blocked: ${JSON.stringify({ result, ledger })}`);
    checks.push({ id: 'substitute-offer', result: 'BLOCKED', reason: result.reason, safeEvents: ledger }); await page.close();
  }
  {
    const page = await freshPage(browser); const expected = await loadFixture(page);
    const result = await actionBound.clickFresh(page, expected, 'accept', '.rej[data-negot-act="reject-package"]');
    const ledger = await events(page);
    assert(result.status === 'BLOCK' && ledger.length === 0, `action selector substitution was not blocked: ${JSON.stringify({ result, ledger })}`);
    checks.push({ id: 'substitute-action-selector', result: 'BLOCKED', reason: result.reason, safeEvents: ledger }); await page.close();
  }
  {
    const page = await freshPage(browser); const expected = await loadFixture(page);
    await page.evaluate(() => {
      const original = document.querySelector('.civ-diplo-aud .da-negot[data-negot-id]');
      const second = original.cloneNode(true); second.setAttribute('data-negot-id', 'diplo-pend-7-package-8-2'); original.after(second);
    });
    const result = await actionBound.clickFresh(page, expected, 'accept');
    const ledger = await events(page);
    assert(result.status === 'BLOCK' && ledger.length === 0, `two-offer substitution was not blocked: ${JSON.stringify({ result, ledger })}`);
    checks.push({ id: 'substitute-two-offers', result: 'BLOCKED', reason: result.reason, safeEvents: ledger }); await page.close();
  }
  return checks;
}

function hostGuard() {
  for (const key of ['CFBE_HOST_FLOCK_HELD', 'CFBE_HOST_HEADLESS', 'CFBE_HOST_SANDBOX', 'CFBE_HOST_MUTE']) {
    if (process.env[key] !== '1') throw new Error(`BLOCK: host prerequisite ${key}=1 is required`);
  }
  const endpoint = process.env.CFBE_CDP_ENDPOINT;
  if (!endpoint) throw new Error('BLOCK: CFBE_CDP_ENDPOINT is required for the approved host browser');
  const url = new URL(endpoint);
  if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '::1'].includes(url.hostname)) throw new Error('BLOCK: CDP endpoint must be host loopback HTTP');
  return url.toString();
}

async function hostRun() {
  const outRoot = path.join(__dirname, 'runs'); fs.mkdirSync(outRoot, { recursive: true });
  const outDir = path.join(outRoot, `${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(outDir, { recursive: false });
  const report = { taskKey: TASK_KEY, mode: 'approved-host-cdp-local-fixture', productClaim: false, status: 'BLOCK', startedUtc: new Date().toISOString(), checks: [], pins: null };
  const save = () => fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  let browser;
  try {
    report.pins = preflight();
    const endpoint = hostGuard();
    const { chromium } = require(PLAYWRIGHT_PATH);
    browser = await chromium.connectOverCDP(endpoint);
    report.safePage = 'new blank tab populated only by local static fixture; no game URL or API';
    report.checks = await runFixtureCases(browser);
    report.status = 'HOST_FIXTURE_OK';
    report.summary = 'Rendered fixture checks succeeded; no product behavior was exercised or qualified.';
  } catch (error) {
    report.status = String(error.message || error).startsWith('FAIL:') ? 'HOST_FIXTURE_FAIL' : 'BLOCK';
    report.failure = error.message || String(error);
  } finally {
    if (browser) await browser.close().catch(() => {}); // disconnects Playwright CDP, does not close host Chrome
    report.endedUtc = new Date().toISOString(); save();
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, productClaim: false, outputDir: outDir, failure: report.failure || null }) + '\n');
  if (report.status !== 'HOST_FIXTURE_OK') process.exitCode = 2;
}

if (process.argv[2] === '--contract-check') {
  try { process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: 'OFFLINE_CONTRACT_OK', productClaim: false, ...preflight() }, null, 2) + '\n'); }
  catch (error) { process.stderr.write(`${error.message || error}\n`); process.exitCode = 2; }
} else if (process.argv[2] === '--host-run') {
  hostRun().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 2; });
} else {
  process.stderr.write('usage: node runner.cjs --contract-check | --host-run\n'); process.exitCode = 2;
}
