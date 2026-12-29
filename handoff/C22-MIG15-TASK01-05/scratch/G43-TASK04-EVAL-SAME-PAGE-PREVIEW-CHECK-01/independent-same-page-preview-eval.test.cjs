'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const preview = require('./same-page-preview.cjs');
const render = require('./render-readiness.cjs');

function png(width, height, salt = 0) {
  function chunk(type, data) {
    const body = Buffer.concat([Buffer.from(type), data]);
    let crc = 0xffffffff;
    for (const byte of body) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0); }
    const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
    const check = Buffer.alloc(4); check.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([length, body, check]);
  }
  const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const at = y * (width * 3 + 1) + 1 + x * 3;
    rows[at] = (x * 17 + y * 3 + salt) % 256;
    rows[at + 1] = (y * 19 + x * 7 + salt * 2) % 256;
    rows[at + 2] = (x * y * 11 + salt * 3) % 256;
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

const expectedUrl = 'http://127.0.0.1:50061/index.html';
const expectedTurn = ['TURA 1 · 4000 P.N.E.'];
const stablePng = png(96, 72);
const changedPng = png(97, 72, 1);
function state({ url = expectedUrl, turnLines = expectedTurn, overlay = { active: false, textualLines: [], visibleElements: [] }, canvas = null } = {}) {
  return { url, turnLines, overlay, canvas: canvas || { index: 0, visible: true, width: 1280, height: 720,
    id: null, className: '', rect: { x: 0, y: 0, width: 1280, height: 720 }, zIndex: 'auto' } };
}
function fakePage({ states = [state(), state(), state()], screenshots = [stablePng, stablePng], afterScreenshot = () => {} } = {}) {
  let stateCount = 0; let screenshotCount = 0; let url = expectedUrl;
  const listeners = new Map(); const mainFrame = {};
  const page = { url: () => url, mainFrame: () => mainFrame,
    on(name, fn) { listeners.set(name, fn); },
    off(name, fn) { if (listeners.get(name) === fn) listeners.delete(name); },
    async evaluate(fn) { assert.equal(fn.name, 'inspectVisiblePage'); return states[Math.min(stateCount++, states.length - 1)]; },
    async screenshot(options) {
      assert.equal(options.type, 'png'); assert.equal(options.fullPage, true);
      const index = screenshotCount++; afterScreenshot(index, value => { url = value; });
      return screenshots[Math.min(index, screenshots.length - 1)];
    },
  };
  return { page, get stateCount() { return stateCount; }, get screenshotCount() { return screenshotCount; }, setUrl(value) { url = value; } };
}
function attempt(n) { return `C22-T04-PREVIEW-20261229T115900000Z-${n.toString(16).padStart(18, '0')}`; }
async function inOutputDir(fn) {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'g43-same-page-preview-eval-'));
  try { return await fn(outputDir); } finally { fs.rmSync(outputDir, { recursive: true, force: true }); }
}

(async () => {
  await inOutputDir(async outputDir => {
    const fake = fakePage(); const id = attempt(1);
    const result = await preview.runExistingPagePreview({ existingPageProvider: () => fake.page, outputDir, attemptId: id,
      expectedUrl, timeoutMs: 1000, sampleGapMs: 0 });
    assert.equal(result.status, 'PREVIEW_READY_FOR_HUMAN_DECISION');
    assert.equal(result.samePlaywrightPageObject, true);
    assert.equal(fake.screenshotCount, 2);
    assert.equal(result.samples.stateSamples, 3);
    assert.equal(result.samples.agree, true);
    assert.equal(result.samples.firstSha256, render.digest(stablePng));
    assert.equal(result.samples.secondSha256, render.digest(stablePng));
    assert.equal(result.preview.sha256, render.digest(stablePng), 'sample and saved-preview SHA values agree');
    assert.equal(result.preview.bytes, stablePng.length);
    assert.equal(result.clickCount, 0);
    assert.equal(result.approvalPath, false);
    assert.equal(result.pointAuthorized, false);
    assert.equal(result.pointCommitAllowed, false);
    assert.equal(result.mapStateEstablished, false);
    assert.equal(result.workflow, 'STOP'); assert.equal(result.p8, 'HOLD');
    assert.equal(fs.existsSync(path.join(outputDir, `${id}-full-page.png`)), true);
    assert.equal(fs.existsSync(path.join(outputDir, `${id}-result.json`)), true);
    assert.equal('mouse' in fake.page, false, 'fake page has no click API');
    assert.equal('keyboard' in fake.page, false, 'fake page has no keyboard API');
  });

  await inOutputDir(async outputDir => {
    const fake = fakePage({ screenshots: [stablePng, changedPng] });
    const result = await preview.runExistingPagePreview({ existingPageProvider: () => fake.page, outputDir, attemptId: attempt(2), expectedUrl, timeoutMs: 1000, sampleGapMs: 0 });
    assert.equal(result.status, 'BLOCK_SAME_PAGE_PREVIEW'); assert.match(result.reason, /did not agree/);
    assert.equal(fake.screenshotCount, 2); assert.equal(result.pointCommitAllowed, false);
  });

  await inOutputDir(async outputDir => {
    const fake = fakePage({ states: [state(), state({ turnLines: ['TURA 2 · 3990 P.N.E.'] }), state()] });
    const result = await preview.runExistingPagePreview({ existingPageProvider: () => fake.page, outputDir, attemptId: attempt(3), expectedUrl, timeoutMs: 1000, sampleGapMs: 0 });
    assert.equal(result.status, 'BLOCK_SAME_PAGE_PREVIEW'); assert.match(result.reason, /turn changed/);
    assert.equal(fake.screenshotCount, 1);
  });

  await inOutputDir(async outputDir => {
    const fake = fakePage({ afterScreenshot(index, setUrl) { if (index === 0) setUrl('http://127.0.0.1:50061/substituted.html'); } });
    const result = await preview.runExistingPagePreview({ existingPageProvider: () => fake.page, outputDir, attemptId: attempt(4), expectedUrl, timeoutMs: 1000, sampleGapMs: 0 });
    assert.equal(result.status, 'BLOCK_SAME_PAGE_PREVIEW'); assert.match(result.reason, /URL changed/);
    assert.equal(fake.screenshotCount, 1);
  });

  await inOutputDir(async outputDir => {
    const fake = fakePage(); let providerCalls = 0; const replacement = fakePage().page;
    const result = await preview.runExistingPagePreview({ existingPageProvider: () => (++providerCalls < 5 ? fake.page : replacement), outputDir,
      attemptId: attempt(5), expectedUrl, timeoutMs: 1000, sampleGapMs: 0 });
    assert.equal(result.status, 'BLOCK_SAME_PAGE_PREVIEW'); assert.match(result.reason, /object identity was substituted/);
    assert.equal(fake.screenshotCount, 1);
  });

  await inOutputDir(async outputDir => {
    let overlayAttempt = 6;
    for (const [overlay, overlayStates, expectedScreenshots] of [
      [{ active: true, textualLines: [], visibleElements: [{ className: 'modal' }] }, [state(), state({ overlay: { active: true, textualLines: [], visibleElements: [{ className: 'modal' }] } }), state()], 1],
      [{ active: true, textualLines: ['Ładowanie gry'], visibleElements: [] }, [state({ overlay: { active: true, textualLines: ['Ładowanie gry'], visibleElements: [] } }), state(), state()], 0],
    ]) {
      const fake = fakePage({ states: overlayStates });
      const result = await preview.runExistingPagePreview({ existingPageProvider: () => fake.page, outputDir, attemptId: attempt(overlayAttempt++), expectedUrl, timeoutMs: 1000, sampleGapMs: 0 });
      assert.equal(result.status, 'BLOCK_SAME_PAGE_PREVIEW'); assert.match(result.reason, /overlay or loading text/);
      assert.equal(fake.screenshotCount, expectedScreenshots);
    }
  });

  await inOutputDir(async outputDir => {
    const fake = fakePage(); const id = attempt(8);
    const first = await preview.runExistingPagePreview({ existingPageProvider: () => fake.page, outputDir, attemptId: id, expectedUrl, timeoutMs: 1000, sampleGapMs: 0 });
    assert.equal(first.status, 'PREVIEW_READY_FOR_HUMAN_DECISION');
    const replay = await preview.runExistingPagePreview({ existingPageProvider: () => fake.page, outputDir, attemptId: id, expectedUrl, timeoutMs: 1000, sampleGapMs: 0 });
    assert.equal(replay.status, 'BLOCK_SAME_PAGE_PREVIEW'); assert.match(replay.reason, /already exists|file already exists/i);
    assert.equal(fake.screenshotCount, 2, 'reused attempt ID did not perform another screenshot');
  });

  console.log('PASS_INDEPENDENT_SAME_PAGE_PREVIEW_EVAL: SHA agreement, page/turn/URL substitution, overlays, differing PNGs, one-shot ID, zero input/approval/commit');
})().catch(error => { console.error(error); process.exitCode = 1; });
