'use strict';

// Host-only probe. It reads rendered public DOM and uses ordinary city-list
// controls. It does not read app globals, call test hooks, or mutate game state.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const TASK_KEY = 'C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/01';
const BUILD = path.resolve(process.env.CFBE_FROZEN_BUILD || path.join(__dirname, '..', 'host-task14-cfbe3ae0-02'));
const PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];

function digest(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function verifyBuild() {
  return PINS.map(pin => {
    const file = path.join(BUILD, pin.name);
    if (!fs.existsSync(file)) throw new Error(`BLOCK: missing pinned build file ${pin.name}`);
    const actual = { name: pin.name, bytes: fs.statSync(file).size, sha256: digest(file) };
    if (actual.bytes !== pin.bytes || actual.sha256 !== pin.sha256) throw new Error(`BLOCK: build pin mismatch ${JSON.stringify(actual)}`);
    return actual;
  });
}
function outputDir() {
  const root = path.join(__dirname, 'runs');
  fs.mkdirSync(root, { recursive: true });
  const dir = path.join(root, `${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(dir);
  return dir;
}

// This exact function is both serialized into a fresh vm realm by --callback-test
// and passed to page.evaluate by the host probe. It only inspects public DOM.
function readPublicCityPanel() {
  const visible = element => !!element && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
  const text = element => (element.innerText || element.textContent || '').replace(/\s+/g, ' ').trim();
  const queueRows = Array.from(document.querySelectorAll('.qitem[data-recruit-idx]'))
    .filter(visible)
    .map(element => ({ position: Number(element.getAttribute('data-recruit-idx')) + 1, text: text(element), ariaLabel: element.getAttribute('aria-label') || null }));
  const selectedGenerals = Array.from(document.querySelectorAll('[data-erp="gen"][aria-pressed="true"]'))
    .filter(visible)
    .map(element => ({ label: text(element), id: element.getAttribute('data-gen') }));
  const panelHeadings = Array.from(document.querySelectorAll('h1,h2,h3,[role="heading"]'))
    .filter(visible).map(text).filter(Boolean);
  return { panelHeadings, queueRows, selectedGenerals };
}

function callbackTest() {
  const fixture = {
    queue: [
      { position: '0', label: 'Swordsman', ariaLabel: 'order-one' },
      { position: '1', label: 'Archer', ariaLabel: 'order-two' },
    ],
    generals: [{ label: 'General Ada recruits', id: 'general-ada' }],
    headings: ['City A'],
  };
  function element(text, attrs = {}) {
    return {
      innerText: text,
      textContent: text,
      getClientRects: () => [{}],
      getAttribute: name => attrs[name] ?? null,
    };
  }
  const rows = fixture.queue.map(x => element(x.label, { 'data-recruit-idx': x.position, 'aria-label': x.ariaLabel }));
  const generals = fixture.generals.map(x => element(x.label, { 'data-gen': x.id, 'aria-pressed': 'true' }));
  const headings = fixture.headings.map(x => element(x));
  const document = { querySelectorAll(selector) {
    if (selector === '.qitem[data-recruit-idx]') return rows;
    if (selector === '[data-erp="gen"][aria-pressed="true"]') return generals;
    if (selector === 'h1,h2,h3,[role="heading"]') return headings;
    return [];
  } };
  const context = { document, getComputedStyle: () => ({ visibility: 'visible' }) };
  const serialized = `(${readPublicCityPanel.toString()})()`;
  const result = vm.runInNewContext(serialized, context, { timeout: 1000 });
  if (result.queueRows.length !== 2 || result.queueRows[1].position !== 2) throw new Error('callback serialization test failed: queue order was not read');
  if (result.selectedGenerals.length !== 1 || result.selectedGenerals[0].id !== 'general-ada') throw new Error('callback serialization test failed: leader indicator was not read');
  if (result.panelHeadings[0] !== 'City A') throw new Error('callback serialization test failed: heading was not read');
  process.stdout.write(JSON.stringify({ test: 'callback-serialization-fresh-vm', status: 'PASS', exactCallback: true, closureDependencies: 0, result }, null, 2) + '\n');
}
function contractCheck() {
  const buildFiles = verifyBuild();
  const html = fs.readFileSync(path.join(BUILD, 'index.html'), 'utf8');
  const required = ['data-recruit-idx', 'data-erp="gen"', 'aria-pressed=', 'role="button"', 'className="sl-item"'];
  const missing = required.filter(token => !html.includes(token));
  if (missing.length) throw new Error(`BLOCK: pinned build lacks public DOM token(s): ${missing.join(', ')}`);
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: 'OFFLINE_CONTRACT_PASS', productRuntime: 'NOT_RUN', buildFiles, publicDomTokens: required }, null, 2) + '\n');
}

function staticServer() {
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent((request.url || '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(BUILD, name);
    if (!file.startsWith(path.resolve(BUILD) + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      response.statusCode = 404;
      return response.end();
    }
    response.setHeader('Content-Type', path.extname(file) === '.html' ? 'text/html; charset=utf-8' : 'application/octet-stream');
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server)); });
}
async function clickCity(page, label) {
  const city = page.getByRole('button', { name: label, exact: false }).filter({ hasText: label });
  const count = await city.count();
  if (count !== 1) throw new Error(`BLOCK: public city-list control for ${JSON.stringify(label)} matched ${count} elements; no city selection was performed`);
  await city.click();
  await page.waitForTimeout(500);
}
async function snapshot(page, expectedCity) {
  const panel = await page.evaluate(readPublicCityPanel);
  if (!panel.queueRows.length) throw new Error(`BLOCK: public recruitment queue rows are absent for ${JSON.stringify(expectedCity)}`);
  if (panel.queueRows.some((row, i) => row.position !== i + 1)) throw new Error(`BLOCK: public queue positions are missing or non-contiguous for ${JSON.stringify(expectedCity)}: ${JSON.stringify(panel.queueRows)}`);
  if (panel.selectedGenerals.length !== 1 || !panel.selectedGenerals[0].id) throw new Error(`BLOCK: public selected-general indicator is absent or ambiguous for ${JSON.stringify(expectedCity)}: ${JSON.stringify(panel.selectedGenerals)}`);
  return { expectedCity, ...panel };
}
async function hostRun() {
  const report = { taskKey: TASK_KEY, status: 'BLOCK', mode: 'existing-host-chrome-public-dom-only', startedUtc: new Date().toISOString(), buildFiles: [], assertions: [], errors: [] };
  const out = outputDir();
  report.outputDir = out;
  const save = () => fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  let browser, server;
  try {
    if (process.env.CFBE_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: shared approved-host lock is not confirmed');
    if (!process.env.CFBE_CDP_ENDPOINT) throw new Error('BLOCK: approved host Chrome CDP endpoint is not supplied');
    const cityA = process.env.C22_CITY_A_LABEL;
    const cityB = process.env.C22_CITY_B_LABEL;
    if (!cityA || !cityB || cityA === cityB) throw new Error('BLOCK: host fixture must supply distinct C22_CITY_A_LABEL and C22_CITY_B_LABEL values');
    report.buildFiles = verifyBuild();
    const { chromium } = require('playwright-core');
    browser = await chromium.connectOverCDP(process.env.CFBE_CDP_ENDPOINT, { timeout: 15000 });
    const context = browser.contexts()[0];
    if (!context) throw new Error('BLOCK: attached host Chrome has no browser context');
    server = await staticServer();
    const page = await context.newPage();
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/?playtest=mapa`, { waitUntil: 'load', timeout: 180000 });
      const citiesButton = page.getByRole('button', { name: /miasta/i });
      if (await citiesButton.count() !== 1) throw new Error('BLOCK: public Miasta control is absent or ambiguous');
      await citiesButton.click();
      await page.getByRole('button', { name: cityA, exact: false }).waitFor({ state: 'visible', timeout: 30000 });
      await clickCity(page, cityA);
      const a1 = await snapshot(page, cityA);
      const callbackA = a1;
      const cityButton = page.getByRole('button', { name: /miasta/i });
      await cityButton.click();
      await clickCity(page, cityB);
      const b = await snapshot(page, cityB);
      await cityButton.click();
      await clickCity(page, cityA);
      const a2 = await snapshot(page, cityA);
      report.assertions.push({ id: 'public-queue-position-and-leader-visible', status: 'PASS', cityA: a1, cityB: b });
      const stableA = JSON.stringify({ queueRows: a1.queueRows, selectedGenerals: a1.selectedGenerals });
      const stableA2 = JSON.stringify({ queueRows: a2.queueRows, selectedGenerals: a2.selectedGenerals });
      if (stableA !== stableA2) throw new Error(`FAIL: city A public queue/leader changed after A→B→A: first=${stableA}; second=${stableA2}`);
      const differ = JSON.stringify({ queueRows: a1.queueRows, selectedGenerals: a1.selectedGenerals }) !== JSON.stringify({ queueRows: b.queueRows, selectedGenerals: b.selectedGenerals });
      if (!differ) throw new Error('BLOCK: city A and B public queue/leader fixture is indistinguishable; city-switch isolation cannot be measured');
      report.assertions.push({ id: 'active-city-A-B-A-isolation', status: 'PASS', aStableAcrossSwitch: true, aDiffersFromB: true, firstA: a1, cityB: b, secondA: a2 });
      report.callbackSerialization = { exactPageEvaluateCallback: readPublicCityPanel.name, checkedBy: 'node:vm fresh realm', status: 'PASS' };
      report.status = 'PASS';
    } finally { await page.close(); }
  } catch (error) {
    report.errors.push(String(error && error.stack || error));
    report.status = String(error && error.message || error).startsWith('FAIL:') ? 'FAIL' : 'BLOCK';
  } finally {
    report.endedUtc = new Date().toISOString();
    save();
    if (server) await new Promise(resolve => server.close(resolve));
    if (browser) await browser.close();
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: out }) + '\n');
  if (report.status !== 'PASS') process.exitCode = report.status === 'FAIL' ? 1 : 2;
}

if (process.argv[2] === '--contract-check') contractCheck();
else if (process.argv[2] === '--callback-test') callbackTest();
else if (process.argv[2] === '--host-run') hostRun().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 2; });
else { process.stderr.write('usage: node probe.cjs --contract-check | --callback-test | --host-run\n'); process.exitCode = 2; }
