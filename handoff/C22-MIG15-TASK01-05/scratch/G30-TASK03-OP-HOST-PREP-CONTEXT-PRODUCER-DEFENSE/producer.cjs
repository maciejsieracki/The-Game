'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { EXPECTED_BUILD, PRODUCER_KEY, buildArtifacts, parsePrep } = require('./producer-lib.cjs');
const { connectOverCDPSafe, disconnectSafely } = require('./safe-disconnect.cjs');

const PREP_PATH = path.resolve(__dirname, '../G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/prepare.cjs');
const PREP_SHA256 = '44770CC24797E71E6E845B8CE95F6A04FD012F065C416A52713B836CE7D81426';

const READ_PAGE = async function readPageContext() {
  const visible = (el) => Boolean(el && el.getClientRects().length);
  const stamp = document.querySelector('#civ-build-stamp');
  const rows = [...document.querySelectorAll('.civ-ihd-item[data-id]')].filter(visible).map((row) => ({
    id: row.getAttribute('data-id'), kind: row.getAttribute('data-kind'),
    sender: row.querySelector('.civ-ihd-item-head > span:first-child')?.textContent?.trim() ?? '',
    detail: row.querySelector('.civ-ihd-detail')?.textContent?.trim() ?? '',
  }));
  return { buildMarkerVisible: visible(stamp), buildMarker: stamp?.textContent?.replace(/\s+/g, ' ').trim() ?? '', rows };
};

function parseStdout(stdout) {
  try { return JSON.parse(stdout); } catch { throw new Error('BLOCK: preparation stdout is not one original JSON report'); }
}

async function findProductPage(browser, urlPrefix) {
  const pages = browser.contexts().flatMap((context) => context.pages());
  const candidates = pages.filter((page) => urlPrefix ? page.url().startsWith(urlPrefix) : /\/gra\//.test(page.url()));
  if (candidates.length !== 1) throw new Error(`BLOCK: expected exactly one already-open product tab, found ${candidates.length}`);
  return candidates[0];
}

async function capture(page) {
  const pageUrl = page.url();
  const session = await page.context().newCDPSession(page);
  try {
    const target = await session.send('Target.getTargetInfo');
    const visible = await page.evaluate(READ_PAGE);
    if (!target?.targetInfo?.targetId) throw new Error('BLOCK: CDP target identity unavailable');
    if (!visible.buildMarkerVisible || !visible.buildMarker) throw new Error('BLOCK: pinned public build stamp must already be visible; capture does not click or change the page');
    return { pageUrl, targetId: target.targetInfo.targetId, buildId: EXPECTED_BUILD, buildMarker: visible.buildMarker, capturedAtUtc: new Date().toISOString(), rows: visible.rows };
  } finally { await session.detach(); }
}

async function main() {
  const outputDir = process.argv[2];
  const endpoint = process.env.C22_CDP_ENDPOINT;
  if (!outputDir) throw new Error('BLOCK: pass a new output directory for this fresh host run');
  if (!endpoint) throw new Error('BLOCK: set host-owned C22_CDP_ENDPOINT');
  if (process.env.C22_BUILD_ID !== EXPECTED_BUILD) throw new Error(`BLOCK: set C22_BUILD_ID=${EXPECTED_BUILD}`);
  if (!fs.existsSync(PREP_PATH) || crypto.createHash('sha256').update(fs.readFileSync(PREP_PATH)).digest('hex').toUpperCase() !== PREP_SHA256) {
    throw new Error('BLOCK: existing preparation driver source pin differs; do not run it');
  }
  const destination = path.resolve(outputDir);
  if (fs.existsSync(destination)) throw new Error('BLOCK: output directory already exists; choose a fresh empty path');

  let chromium;
  try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }
  const browser = await connectOverCDPSafe(chromium, endpoint);
  let contextBefore;
  let contextAfter;
  try {
    const page = await findProductPage(browser, process.env.C22_GAME_URL);
    contextBefore = await capture(page);
    const preload = path.resolve(__dirname, 'safe-preload.cjs');
    const oldNodeOptions = process.env.NODE_OPTIONS || '';
    const childEnv = { ...process.env, C22_GAME_URL: contextBefore.pageUrl, NODE_OPTIONS: `${oldNodeOptions} --require="${preload}"`.trim() };
    const child = spawnSync(process.execPath, [PREP_PATH], { cwd: process.cwd(), env: childEnv, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    if (child.error) throw new Error(`BLOCK: preparation driver process failed: ${child.error.message}`);
    if (child.status !== 0) throw new Error(`BLOCK: preparation driver did not PASS (exit ${child.status}): ${(child.stderr || child.stdout).trim()}`);
    const preparation = parseStdout(child.stdout);
    const parsed = parsePrep(preparation);
    if (!parsed.ok) throw new Error(`BLOCK: original preparation JSON invalid: ${parsed.reason}`);
    if (page.isClosed()) throw new Error('BLOCK: captured page closed during preparation');
    contextAfter = await capture(page);
    const rows = contextAfter.rows;
    for (const [kind, id] of [['zaproponuj_pakt', parsed.offerIds.pact], ['zaproponuj_audiencje', parsed.offerIds.audience]]) {
      const matches = rows.filter((row) => row.id === id && row.kind === kind && row.sender === parsed.sender && row.detail.includes(parsed.runTag));
      if (matches.length !== 1) throw new Error(`BLOCK: visible post-run page does not match original ${kind} ID/sender/tag`);
    }
    contextAfter.visibleOfferIds = { ...parsed.offerIds };
    const built = buildArtifacts(preparation, contextBefore, contextAfter);
    if (!built.ok) throw new Error(`BLOCK: context bundle invalid: ${built.reason}`);
    const parent = path.dirname(destination);
    fs.mkdirSync(parent, { recursive: true });
    const staging = fs.mkdtempSync(path.join(parent, '.host-prep-context-'));
    try {
      fs.writeFileSync(path.join(staging, 'preparation.json'), `${JSON.stringify(preparation, null, 2)}\n`, { flag: 'wx' });
      fs.writeFileSync(path.join(staging, 'context.json'), `${JSON.stringify(built.artifacts.context, null, 2)}\n`, { flag: 'wx' });
      fs.writeFileSync(path.join(staging, 'bundle.json'), `${JSON.stringify(built.artifacts, null, 2)}\n`, { flag: 'wx' });
      fs.renameSync(staging, destination);
    } catch (error) {
      fs.rmSync(staging, { recursive: true, force: true });
      throw error;
    }
    process.stdout.write(JSON.stringify({ key: PRODUCER_KEY, verdict: 'PASS', outputDir: destination, pageUrl: contextBefore.pageUrl, targetId: contextBefore.targetId, offerIds: parsed.offerIds }) + '\n');
  } finally { disconnectSafely(browser); }
}

if (require.main === module) main().catch((error) => {
  process.stderr.write(JSON.stringify({ key: PRODUCER_KEY, verdict: 'BLOCK', error: error.message }) + '\n');
  process.exitCode = 2;
});

module.exports = { READ_PAGE, parseStdout, findProductPage, capture, PREP_PATH, PREP_SHA256 };
