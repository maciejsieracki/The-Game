'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { PREP_KEY, CONTINUITY_KEY, EXPECTED_BUILD, parsePrepReport } = require('./continuity-lib.cjs');

function readJson(filePath) {
  let bytes = fs.readFileSync(filePath);
  let text;
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) text = bytes.subarray(2).toString('utf16le');
  else {
    text = bytes.toString('utf8');
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  }
  return JSON.parse(text);
}

const READ_VISIBLE = async function readVisiblePreparedPair({ sender, recipient, runTag }) {
  const visible = (node) => Boolean(node && node.getClientRects().length);
  const overlay = document.querySelector('.civ-ihd-overlay');
  return {
    inboxVisible: visible(overlay),
    headings: [...document.querySelectorAll('.civ-ihd-box h3')].filter(visible).map((node) => node.textContent?.trim() ?? ''),
    rows: [...document.querySelectorAll('.civ-ihd-item[data-id]')].filter(visible).map((row) => ({
      id: row.getAttribute('data-id'), kind: row.getAttribute('data-kind'),
      sender: row.querySelector('.civ-ihd-item-head > span:first-child')?.textContent?.trim() ?? '',
      detail: row.querySelector('.civ-ihd-detail')?.textContent?.trim() ?? '',
    })),
    sender, recipient, runTag,
  };
};

async function main() {
  const reportPath = process.argv[2];
  if (!reportPath) throw new Error('BLOCK: pass existing prepare.cjs JSON output file; do not rerun preparation');
  const priorContextPath = process.env.C22_PREP_CONTEXT_PATH;
  if (!priorContextPath) throw new Error('BLOCK: original preparation did not emit page/build context; provide its contemporaneous host context receipt, do not infer it now');
  const priorContext = readJson(path.resolve(priorContextPath));
  if (priorContext.buildId !== EXPECTED_BUILD || !priorContext.pageUrl || !priorContext.buildMarker
    || typeof priorContext.preparedAtUtc !== 'string' || !priorContext.preparedAtUtc.endsWith('Z')) {
    throw new Error('BLOCK: prior preparation context must contain pinned buildId, pageUrl, visible buildMarker and preparedAtUtc');
  }
  const preparation = readJson(path.resolve(reportPath));
  const parsed = parsePrepReport(preparation);
  if (!parsed.ok) throw new Error(`BLOCK: preparation output invalid: ${parsed.reason}`);
  if (process.env.C22_BUILD_ID !== EXPECTED_BUILD) throw new Error(`BLOCK: C22_BUILD_ID must be the already-pinned ${EXPECTED_BUILD}`);
  const endpoint = process.env.C22_CDP_ENDPOINT;
  if (!endpoint) throw new Error('BLOCK: missing host-owned C22_CDP_ENDPOINT');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }
  const browser = await chromium.connectOverCDP(endpoint);
  try {
    const pages = browser.contexts().flatMap((context) => context.pages());
    const matchingPages = pages.filter((page) => page.url() === priorContext.pageUrl);
    if (matchingPages.length !== 1) throw new Error(`BLOCK: expected one current pinned product page, found ${matchingPages.length}`);
    const page = matchingPages[0];
    const visibleState = await page.evaluate(READ_VISIBLE, { sender: parsed.sender, recipient: parsed.recipient, runTag: parsed.runTag });
    if (!visibleState.inboxVisible) throw new Error('BLOCK: expected recipient inbox to remain open on the same page after preparation');
    const heading = `Złóż nową propozycję do ${parsed.sender}`;
    if (!visibleState.headings.some((text) => text.includes(heading))) throw new Error('BLOCK: current seat is not the prepared recipient');
    const check = require('./continuity-lib.cjs').validateLivePair(visibleState.rows, parsed);
    if (!check.ok) throw new Error(`BLOCK: live page does not match prepared IDs/tag: ${check.reason}`);
    const stamp = page.locator('#civ-build-stamp');
    if (await stamp.count() !== 1 || !(await stamp.isVisible())) {
      throw new Error('BLOCK: public build stamp is not visible; host must reveal it using the ordinary info toggle before capture');
    }
    const buildMarker = (await stamp.textContent())?.replace(/\s+/g, ' ').trim() ?? '';
    if (!buildMarker || buildMarker !== priorContext.buildMarker) throw new Error('BLOCK: current visible build stamp differs from the original preparation context');
    const receipt = {
      key: CONTINUITY_KEY,
      verdict: 'PASS',
      preparation,
      hostContext: {
        buildId: priorContext.buildId,
        pageUrl: priorContext.pageUrl,
        buildMarker: priorContext.buildMarker,
        preparedAtUtc: priorContext.preparedAtUtc,
      },
      livePreparedPair: visibleState,
      sourcePin: PREP_KEY,
    };
    process.stdout.write(JSON.stringify(receipt, null, 2) + '\n');
  } finally { await browser.close(); }
}

if (require.main === module) main().catch((error) => {
  process.stderr.write(JSON.stringify({ key: CONTINUITY_KEY, verdict: 'BLOCK', error: error.message }) + '\n');
  process.exitCode = 2;
});

module.exports = { READ_VISIBLE, readJson };
