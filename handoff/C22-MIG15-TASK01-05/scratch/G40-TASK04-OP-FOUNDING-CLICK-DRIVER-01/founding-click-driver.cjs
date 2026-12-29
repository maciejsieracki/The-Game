'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK04/G40/OP/FOUNDING-CLICK-DRIVER/01';
const PRODUCER_PATH = path.resolve(__dirname, '../G39-TASK04-OP-CITY-FOUNDING-PATH-01/city-founding-path.cjs');
const PRODUCER_SHA256 = '2ab2ddd8efe3cb507bc645685ef36f75e3efdec9b9b509e0908e29d7b1f79a23';
const BUILD_INDEX_PATH = path.resolve(__dirname, '../host-task14-cfbe3ae0-02/index.html');
const BUILD_INDEX_SHA256 = '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26';
const HOST_ENTRY_PATH = path.resolve(__dirname, '../host-8329-a.json');
const HOST_ENTRY_SHA256 = '7d7aaf0e6309e8b2c647937c4f0debe7bbc5a906532b2d5e0a0ad22af322de25';

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function loadPinnedProducer(file = PRODUCER_PATH) {
  const actual = sha256File(file);
  if (actual !== PRODUCER_SHA256) throw new Error(`BLOCK: producer pin mismatch (${actual})`);
  return require(file);
}

function parseVisibleCityCount(text) {
  if (typeof text !== 'string') return null;
  const patterns = [
    /(?:miasta\s+gracza|miasta\s+twoje|your\s+cities)\s*[:(]\s*(\d+)/i,
    /(?:miasta\s+gracza|miasta\s+twoje|your\s+cities)\s+(\d+)/i,
    /(?:^|\n)\s*(\d+)\s+(?:miasto|miasta|miast)\s*(?:$|\n)/i,
  ];
  for (const re of patterns) {
    const match = text.match(re);
    if (match) return Number(match[1]);
  }
  return null;
}

function validateFirstCityTransition(beforeCount, afterCount, producer) {
  if (beforeCount !== 0) return { verdict: 'BLOCK', reason: `Expected zero cities before first founding; saw ${beforeCount}.` };
  if (afterCount !== 1) return { verdict: 'NO_COUNT_INCREASE', reason: `Expected first city count 0→1; saw ${beforeCount}→${afterCount}.` };
  const result = producer.validateFounding({
    before: { cityCount: beforeCount },
    after: { cityCount: afterCount },
    target: 12,
    actionResult: { affordanceOk: true },
  });
  if (result.verdict !== 'INCREASE_CONFIRMED' || result.after !== 1 || result.complete !== false) {
    return { verdict: 'BLOCK', reason: 'Producer did not confirm the exact first-city UI increment.', producer: result };
  }
  return { verdict: 'FIRST_CITY_CONFIRMED', before: beforeCount, after: afterCount, producer: result };
}

async function readCount(page, selector) {
  if (!selector || typeof selector !== 'string') throw new Error('BLOCK: host must provide a visible city-count CSS selector');
  const locator = page.locator(selector);
  if (await locator.count() !== 1 || !(await locator.isVisible())) throw new Error('BLOCK: city-count UI selector must resolve to one visible element');
  const text = (await locator.innerText()).trim();
  const count = parseVisibleCityCount(text);
  if (count === null) throw new Error(`BLOCK: visible city-count UI text is not an explicit count: ${JSON.stringify(text)}`);
  return { count, text };
}

async function assertCanvasReady(page, x, y) {
  const canvases = page.locator('canvas:visible');
  if (await canvases.count() !== 1) throw new Error('BLOCK: expected exactly one visible game canvas');
  const dialogs = page.locator('[role="dialog"]:visible, .civ-sl:visible, .modal:visible');
  if (await dialogs.count()) throw new Error('BLOCK: visible overlay remains; remove it in the game UI and retry');
  const canvas = canvases.first();
  const box = await canvas.boundingBox();
  if (!box || x < box.x || y < box.y || x >= box.x + box.width || y >= box.y + box.height) {
    throw new Error('BLOCK: chosen site is outside the visible canvas bounds');
  }
  const hit = await page.evaluate(({ x, y }) => {
    const target = document.elementFromPoint(x, y);
    const canvas = Array.from(document.querySelectorAll('canvas')).find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && x >= r.left && y >= r.top && x < r.right && y < r.bottom;
    });
    return { targetIsCanvas: !!canvas && target === canvas, targetTag: target && target.tagName, canvasFound: !!canvas };
  }, { x, y });
  if (!hit.canvasFound || !hit.targetIsCanvas) throw new Error(`BLOCK: canvas hit-test failed (${JSON.stringify(hit)}); overlay or UI layer is intercepting the point`);
  return { box, hit };
}

async function runFoundingClick({ page, x, y, cityCountSelector, producer = loadPinnedProducer(), timeoutMs = 12000 }) {
  if (!page || !page.mouse || typeof page.evaluate !== 'function') throw new Error('BLOCK: an existing host Playwright page is required');
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('BLOCK: choose a site by visible canvas coordinates x,y');
  const before = await readCount(page, cityCountSelector);
  if (before.count !== 0) throw new Error(`BLOCK: first-city action requires visible count 0, saw ${before.count}`);
  const canvas = await assertCanvasReady(page, x, y);
  // Real Playwright input action. Coordinates must be selected by the host from the visible map.
  await page.mouse.click(x, y, { button: 'left', clickCount: 1, delay: 50 });
  await page.waitForTimeout(300);
  let after;
  const deadline = Date.now() + timeoutMs;
  do {
    after = await readCount(page, cityCountSelector);
    if (after.count === 1) break;
    await page.waitForTimeout(250);
  } while (Date.now() < deadline);
  const result = validateFirstCityTransition(before.count, after.count, producer);
  return {
    taskKey: TASK_KEY,
    verdict: result.verdict,
    before: { count: before.count, uiText: before.text },
    after: { count: after.count, uiText: after.text },
    selectedPoint: { x, y },
    canvasHitTest: canvas.hit,
    producer: result.producer || null,
    reason: result.reason || null,
    runtimeEvidence: true,
  };
}

function verifyPins() {
  const producer = sha256File(PRODUCER_PATH);
  const build = sha256File(BUILD_INDEX_PATH);
  const hostEntry = sha256File(HOST_ENTRY_PATH);
  if (producer !== PRODUCER_SHA256) throw new Error(`BLOCK: producer artifact mismatch ${producer}`);
  if (build !== BUILD_INDEX_SHA256) throw new Error(`BLOCK: frozen host build mismatch ${build}`);
  if (hostEntry !== HOST_ENTRY_SHA256) throw new Error(`BLOCK: frozen host entry record mismatch ${hostEntry}`);
  return {
    producer: { path: PRODUCER_PATH, sha256: producer, bytes: fs.statSync(PRODUCER_PATH).size },
    build: { path: BUILD_INDEX_PATH, sha256: build, bytes: fs.statSync(BUILD_INDEX_PATH).size },
    hostEntry: { path: HOST_ENTRY_PATH, sha256: hostEntry, bytes: fs.statSync(HOST_ENTRY_PATH).size },
  };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === '--host-run') { out.hostRun = true; continue; }
    if (key.startsWith('--') && argv[i + 1] && !argv[i + 1].startsWith('--')) { out[key.slice(2)] = argv[++i]; continue; }
    throw new Error(`BLOCK: unknown or incomplete argument ${key}`);
  }
  return out;
}

async function runHost(args) {
  if (!args.hostRun) throw new Error('BLOCK: host action requires --host-run');
  const modulePath = process.env.C22_PLAYWRIGHT_MODULE;
  if (!modulePath || !path.isAbsolute(modulePath)) throw new Error('BLOCK: host must provide absolute C22_PLAYWRIGHT_MODULE');
  if (!args.endpoint || !/^https?:\/\//i.test(args.endpoint)) throw new Error('BLOCK: provide the existing host CDP --endpoint');
  const x = Number(args.x), y = Number(args.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('BLOCK: provide visible map point --x and --y');
  const { chromium } = require(modulePath);
  const pins = verifyPins();
  const browser = await chromium.connectOverCDP(args.endpoint);
  try {
    const pages = browser.contexts().flatMap((context) => context.pages());
    const page = pages.find((candidate) => /^https?:/.test(candidate.url()) && /(?:127\.0\.0\.1|localhost)/.test(candidate.url()));
    if (!page) throw new Error('BLOCK: no local game page found in the existing host browser');
    const result = await runFoundingClick({ page, x, y, cityCountSelector: args['city-count-selector'] });
    result.pins = pins;
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if (result.verdict !== 'FIRST_CITY_CONFIRMED') process.exitCode = 78;
  } finally {
    // Keep the host-owned Chrome process and tab alive.
    await browser.close().catch(() => {});
  }
}

module.exports = { TASK_KEY, PRODUCER_PATH, PRODUCER_SHA256, BUILD_INDEX_PATH, BUILD_INDEX_SHA256, HOST_ENTRY_PATH, HOST_ENTRY_SHA256, parseVisibleCityCount, validateFirstCityTransition, assertCanvasReady, runFoundingClick, verifyPins, loadPinnedProducer, parseArgs, runHost };

if (require.main === module) runHost(parseArgs(process.argv.slice(2))).catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exitCode = 78;
});

