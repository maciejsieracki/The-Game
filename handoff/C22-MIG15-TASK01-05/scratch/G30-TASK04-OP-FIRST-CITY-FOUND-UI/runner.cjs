'use strict';

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline/promises');
const { stdin, stdout } = require('node:process');

const STAGE = /ZAŁÓŻ MIASTO/i;

function parsePoint(raw) {
  const m = /^\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*$/.exec(raw);
  if (!m) throw new Error('BLOCK: expected viewport coordinates x,y');
  return { x: Number(m[1]), y: Number(m[2]) };
}

function insideActiveField(point, box) {
  return Number.isFinite(point.x) && Number.isFinite(point.y) &&
    Number.isFinite(box.x) && Number.isFinite(box.y) &&
    Number.isFinite(box.width) && Number.isFinite(box.height) &&
    box.width > 0 && box.height > 0 &&
    point.x >= box.x && point.x <= box.x + box.width &&
    point.y >= box.y && point.y <= box.y + box.height;
}

function assertStage(text) {
  if (!STAGE.test(text)) throw new Error('BLOCK: visible UI is not at ZAŁÓŻ MIASTO');
}

async function contractCheck() {
  assertStage('ZAŁÓŻ MIASTO — kliknij podświetlony hex');
  const box = { x: 100, y: 80, width: 640, height: 480 };
  if (!insideActiveField({ x: 300, y: 250 }, box)) throw new Error('FAIL: in-field point rejected');
  if (insideActiveField({ x: 99, y: 250 }, box)) throw new Error('FAIL: outside point accepted');
  if (insideActiveField({ x: 741, y: 250 }, box)) throw new Error('FAIL: right-edge outside point accepted');
  for (const raw of ['300,250', '-1,2', 'NaN,3', '3;4']) {
    if (raw === '300,250') continue;
    try { parsePoint(raw); throw new Error('FAIL: malformed point accepted: ' + raw); }
    catch (e) { if (!String(e.message).startsWith('BLOCK:')) throw e; }
  }
  let blocked = false;
  try { assertStage('KREATOR NOWEJ GRY'); } catch (e) { blocked = String(e.message).startsWith('BLOCK:'); }
  if (!blocked) throw new Error('FAIL: wrong screen accepted');
  console.log('OFFLINE_CONTRACT_OK: stage gate; active-field bounds; malformed/outside click rejection');
}

async function hostStep() {
  if (process.env.G30_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: set G30_HOST_FLOCK_HELD=1 only while holding the approved host lock');
  const endpoint = process.env.G30_CDP_ENDPOINT;
  if (!endpoint) throw new Error('BLOCK: G30_CDP_ENDPOINT is required; runner will not launch a browser');
  const { chromium } = require('../../../gpu-check/node_modules/playwright-core');
  const rl = readline.createInterface({ input: stdin, output: stdout });
  let browser;
  try {
    browser = await chromium.connectOverCDP(endpoint);
    const pages = browser.contexts().flatMap(c => c.pages());
    const matches = [];
    for (const page of pages) {
      try {
        const text = await page.locator('body').innerText({ timeout: 1500 });
        if (STAGE.test(text)) matches.push({ page, text });
      } catch { /* skip closed/non-rendered tabs */ }
    }
    if (matches.length !== 1) throw new Error(`BLOCK: expected one visible ZAŁÓŻ MIASTO tab; found ${matches.length}`);
    const { page, text } = matches[0];
    const canvases = page.locator('canvas:visible');
    const count = await canvases.count();
    if (count !== 1) throw new Error(`BLOCK: expected one visible map canvas/active field; found ${count}`);
    const box = await canvases.first().boundingBox();
    if (!box || box.width <= 0 || box.height <= 0) throw new Error('BLOCK: visible map active field has no usable bounds');
    console.log('Visible prompt:', text.split(/\r?\n/).find(x => STAGE.test(x)) || 'ZAŁÓŻ MIASTO');
    console.log('Canvas bounds (viewport px):', JSON.stringify(box));
    console.log('Visually inspect the already-open host UI and type the highlighted hex center as x,y.');
    const point = parsePoint(await rl.question('hex x,y: '));
    if (!insideActiveField(point, box)) throw new Error('BLOCK: click rejected because coordinates are outside the active map field');
    const confirm = (await rl.question('Confirm the highlighted hex is at that point? Type CLICK to proceed: ')).trim();
    if (confirm !== 'CLICK') throw new Error('BLOCK: user did not confirm the highlighted hex');
    await page.mouse.click(point.x, point.y);
    await page.waitForTimeout(1200);
    const visibleAfter = await page.locator('body').innerText({ timeout: 3000 });
    console.log('Read the city name now visible in the UI and enter it exactly.');
    const cityName = (await rl.question('visible city name: ')).trim();
    if (!cityName || !visibleAfter.toLocaleLowerCase().includes(cityName.toLocaleLowerCase())) {
      throw new Error('BLOCK: entered city name is not present in the visible UI text; UI action outcome needs manual review');
    }
    const out = {
      utc: new Date().toISOString(),
      sourceEvidence: 'scratch/G30-host-ui-08.json',
      sourceState: 'visible ZAŁÓŻ MIASTO prompt; diagnosticOnly capture',
      method: 'user-confirmed click through visible host UI; no app API calls',
      click: { x: point.x, y: point.y, activeField: box },
      visibleCityName: cityName,
      visibleNameMatched: true,
      clickedOutsideActiveField: false,
      sessionId: 'UNKNOWN', turnId: 'UNKNOWN'
    };
    const outPath = path.join(__dirname, 'host-step-result.json');
    fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n', { flag: 'wx' });
    console.log('HOST_STEP_CAPTURED', outPath);
  } finally {
    rl.close();
  }
}

if (process.argv[2] === '--contract-check') contractCheck().catch(e => { console.error(e.message); process.exitCode = 1; });
else if (process.argv[2] === '--host-step') hostStep()
  .then(() => process.exit(0))
  .catch(e => { console.error(e.message); process.exit(2); });
else {
  console.error('Usage: node runner.cjs --contract-check | --host-step');
  process.exitCode = 2;
}
