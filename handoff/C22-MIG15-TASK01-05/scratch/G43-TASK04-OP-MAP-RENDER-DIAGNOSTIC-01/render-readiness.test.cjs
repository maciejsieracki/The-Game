'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const render = require('./render-readiness.cjs');
const runner = require('./same-page-city-host.cjs');
assert.equal(render.digest(fs.readFileSync(runner.RENDER_DIAGNOSTIC_PATH)), runner.RENDER_DIAGNOSTIC_SHA256, 'renderer module pin is exact');
const runnerSource = fs.readFileSync(require.resolve('./same-page-city-host.cjs'), 'utf8');
const diagnosticBranch = runnerSource.indexOf('if (args.diagnosticOnly === true) return runDiagnosticOnlyHost(env);');
const ui14Branch = runnerSource.indexOf('runUi14FirstTurn(page)');
assert.ok(diagnosticBranch >= 0 && diagnosticBranch < ui14Branch, 'diagnostic-only dispatches before any UI14 setup');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'g43-render-diagnostic-'));
const fixtures = path.join(__dirname, 'fixtures');
const host42 = JSON.parse(fs.readFileSync(path.join(fixtures, 'host-same42-b.json'), 'utf8'));
const host42Composite = fs.readFileSync(path.join(fixtures, 'host-same42-b-map-review.png'));
const host9376 = JSON.parse(fs.readFileSync(path.join(fixtures, 'host-9376-a-result.json'), 'utf8'));
const host9376Screen = fs.readFileSync(path.join(fixtures, 'host-9376-a-screen.png'));
assert.equal(host42.status, 'DIAGNOSTIC_PNG_ONLY');
assert.equal(host42.map.sha256, render.digest(host42Composite));
assert.equal(render.digest(host42Composite), '1e9ee5b3611c0f6e4e70f936315b6fc1fe04b275253548d108f9e74d408cb0d6');
assert.equal(render.summarizePng(host42Composite).nonEmpty, true, 'historical full-page fixture includes visible HUD pixels');
assert.equal(host9376.reason, 'MAP_COVERED_OR_AMBIGUOUS');
assert.equal(render.digest(host9376Screen), 'add187b6fb9af752a4e8076d7dba1982af3b8955ed768ded16088279201a3d69');
assert.equal(host9376.diagnostics.mapUncovered, false);
assert.equal(host9376.diagnostics.turnText, '');
assert.equal(host9376.mapClicked, false); assert.equal(host9376.turnChanged, false);
const v137VisibleText = render.deriveVisibleText('Tworzenie \u015bwiata\nStandardowy - Kontynenty\n3/10 - L\u0105d i ocean\nUpłynęło: 0:00');
assert.equal(v137VisibleText.overlay.active, true);
assert.equal(v137VisibleText.overlay.lastPhase, '3/10 - L\u0105d i ocean');
assert.deepEqual(v137VisibleText.turnObservation.lines, [], 'loading overlay fixture has no visible turn text');
function chunk(type, data) {
  const name = Buffer.from(type); const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0); name.copy(out, 4); data.copy(out, 8); return out;
}
function rgbaPng(width, height, pixel) {
  const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 6; header[10] = 0; header[11] = 0; header[12] = 0;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1); raw[row] = 0;
    for (let x = 0; x < width; x++) pixel(x, y).forEach((value, k) => { raw[row + 1 + x * 4 + k] = value; });
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const blankPng = rgbaPng(32, 24, () => [255,255,255,255]);
const variedPng = rgbaPng(32, 24, (x,y) => [(x * 37 + y * 3) & 255, (y * 49 + x * 5) & 255, (x * 13 + y * 17) & 255, 255]);
function adapter({ canvasPng, fullPng = variedPng, urlChanges = false, calls = {}, overlay = { active: false, lastPhase: null, lines: [] }, turnLines = [] }) {
  let inspections = 0;
  return {
    async inspect() { inspections++; calls.inspect = inspections; return { url: urlChanges && inspections > 1 ? 'http://127.0.0.1/changed' : 'http://127.0.0.1/game',
      canvas: { index: 0, visible: true, width: 32, height: 24, rect: { x: 10, y: 20, width: 32, height: 24 }, id: 'game-layer', tagName: 'CANVAS' },
      canvasCandidates: [{ index: 0, tagName: 'CANVAS' }],
      hud: { visibleControlCount: 3, visibleTextCount: 2, text: ['TURN 1', 'CITY PROMPT'] }, overlay, turnObservation: { lines: turnLines } }; },
    async captureCanvas() { calls.canvas = (calls.canvas || 0) + 1; return canvasPng; },
    async captureFullPage() { calls.full = (calls.full || 0) + 1; return fullPng; },
    async probeWebgl() { calls.webgl = (calls.webgl || 0) + 1; return { status: 'AVAILABLE', webgl2: true, webgl1: false, probeCanvasDetached: true, gameCanvasContextTouched: false }; },
  };
}
(async () => {
  const blank = render.summarizePng(blankPng);
  assert.equal(blank.blankSurface, true);
  assert.equal(blank.nonEmpty, false);
  const varied = render.summarizePng(variedPng);
  assert.equal(varied.nonEmpty, true);
  assert.ok(varied.distinctColors >= 8);

  const blankDir = path.join(temp, 'blank'); fs.mkdirSync(blankDir);
  const blankCalls = {}; const errors = [{ source: 'console', type: 'error', text: 'fixture WebGL warning' }];
  const blankResult = await render.runRenderDiagnostic({ adapter: adapter({ canvasPng: blankPng, fullPng: host42Composite, calls: blankCalls }),
    outputDir: blankDir, timeoutMs: 1000, intervalMs: 100, stableFrames: 2, consoleErrors: errors });
  assert.equal(blankResult.status, 'CANVAS_READBACK_BLANK_TIMEOUT');
  assert.equal(blankResult.ready, false);
  assert.ok(blankResult.sampleCount >= 2);
  assert.equal(blankResult.hud.visibleControlCount, 3, 'HUD is reported separately from the canvas sample');
  assert.equal(blankResult.webgl.gameCanvasContextTouched, false);
  assert.equal(blankResult.clickCount, 0); assert.equal(blankResult.approvalPath, false);
  assert.ok(fs.existsSync(path.join(blankDir, 'render-canvas.png')));
  assert.ok(fs.existsSync(path.join(blankDir, 'render-full-page.png')));
  assert.equal(blankResult.fullPagePng.sha256, render.digest(host42Composite), 'HUD-rich page screenshot does not make the canvas sample nonempty');
  assert.equal(blankResult.consoleErrors[0].text, 'fixture WebGL warning');
  assert.ok(blankCalls.full >= 1 && blankCalls.canvas >= 2 && blankCalls.webgl === 1);

  const readyDir = path.join(temp, 'ready'); fs.mkdirSync(readyDir);
  const ready = await render.runRenderDiagnostic({ adapter: adapter({ canvasPng: variedPng }),
    outputDir: readyDir, timeoutMs: 1500, intervalMs: 50, stableFrames: 2 });
  assert.equal(ready.status, 'RENDER_READY_STABLE'); assert.equal(ready.ready, true);
  assert.equal(ready.sampleCount, 2);

  const overlayDir = path.join(temp, 'overlay'); fs.mkdirSync(overlayDir);
  const overlay = await render.runRenderDiagnostic({ adapter: adapter({ canvasPng: variedPng, fullPng: host9376Screen,
    overlay: { active: true, lastPhase: '3/10 - LAND AND OCEAN', lines: ['Creating world', '3/10 - LAND AND OCEAN'] },
    turnLines: ['TURN 1 - YEAR 4000'] }), outputDir: overlayDir, timeoutMs: 1000, intervalMs: 100, stableFrames: 2 });
  assert.equal(overlay.status, 'RENDER_OVERLAY_ACTIVE_TIMEOUT');
  assert.equal(overlay.canvasStable, true, 'canvas samples can stabilize while an overlay remains');
  assert.equal(overlay.ready, false, 'loading overlay prevents render-ready status');
  assert.equal(overlay.overlay.lastPhase, '3/10 - LAND AND OCEAN');
  assert.equal(overlay.turnObservation.status, 'STABLE');

  const changedDir = path.join(temp, 'changed'); fs.mkdirSync(changedDir);
  const changed = await render.runRenderDiagnostic({ adapter: adapter({ canvasPng: variedPng, urlChanges: true }),
    outputDir: changedDir, timeoutMs: 1000, intervalMs: 50, stableFrames: 2 });
  assert.equal(changed.status, 'RENDER_DIAGNOSTIC_BLOCK');
  assert.equal(changed.pageNavigated, true);
  assert.equal(changed.clickCount, 0);
  await assert.rejects(() => render.runRenderDiagnostic({ adapter: adapter({ canvasPng: blankPng }), outputDir: blankDir, timeoutMs: 999 }), /timeout/);

  const originalWebSocket = global.WebSocket; const wire = [];
  class FakeWebSocket {
    constructor(endpoint) { this.endpoint = endpoint; this.handlers = new Map(); this.closed = false; queueMicrotask(() => this.emit('open', {})); }
    addEventListener(name, fn) { const list = this.handlers.get(name) || []; list.push(fn); this.handlers.set(name, list); }
    emit(name, event) { for (const fn of this.handlers.get(name) || []) fn(event); }
    send(text) {
      const message = JSON.parse(text); wire.push(message.method);
      let result = {};
      if (message.method === 'Target.getTargets') result = { targetInfos: [{ targetId: 'target-1', type: 'page', url: 'http://127.0.0.1/map' }] };
      else if (message.method === 'Target.attachToTarget') result = { sessionId: 'session-1' };
      else if (message.method === 'Runtime.evaluate') {
        const value = message.params.expression.includes('document.createElement')
          ? { status: 'AVAILABLE', webgl2: true, webgl1: false, probeCanvasDetached: true, gameCanvasContextTouched: false }
          : message.params.expression.includes('toDataURL') ? `data:image/png;base64,${variedPng.toString('base64')}`
          : { url: 'http://127.0.0.1/map', viewport: { width: 800, height: 600 },
              canvas: { index: 0, visible: true, width: 32, height: 24, rect: { x: 1, y: 1, width: 32, height: 24 }, tagName: 'CANVAS' }, canvasCandidates: [{ index: 0, tagName: 'CANVAS' }],
              hud: { visibleControlCount: 2, visibleTextCount: 1, text: ['TURA 1'] } };
        result = { result: { value } };
      } else if (message.method === 'Page.getLayoutMetrics') result = { cssContentSize: { width: 800, height: 600 } };
      else if (message.method === 'Page.captureScreenshot') result = { data: variedPng.toString('base64') };
      queueMicrotask(() => this.emit('message', { data: JSON.stringify({ id: message.id, result }) }));
      if (message.method === 'Runtime.enable') queueMicrotask(() => this.emit('message', { data: JSON.stringify({
        method: 'Runtime.consoleAPICalled', sessionId: 'session-1', params: { type: 'error', timestamp: 5,
          args: [{ value: 'captured fake console error' }] } }) }));
    }
    close() { this.closed = true; }
  }
  global.WebSocket = FakeWebSocket;
  try {
    const attachedDir = path.join(temp, 'attached'); fs.mkdirSync(attachedDir);
    const attached = await render.runAttachedRenderDiagnostic({ endpoint: 'ws://127.0.0.1:9222/devtools/browser/mock',
      expectedUrl: 'http://127.0.0.1/map', outputDir: attachedDir, timeoutMs: 1200, intervalMs: 50, stableFrames: 2 });
    assert.equal(attached.ready, true); assert.equal(attached.attachedReadOnly, true);
    assert.equal(attached.mapStateEstablished, false); assert.equal(attached.clickCount, 0); assert.equal(attached.approvalPath, false);
    assert.equal(attached.consoleErrors[0].text, 'captured fake console error');
    assert.equal(wire.includes('Page.navigate'), false); assert.equal(wire.includes('Input.dispatchMouseEvent'), false);
    assert.equal(wire.includes('Browser.close'), false); assert.equal(wire.includes('Target.closeTarget'), false);
    assert.equal(wire.filter(method => method === 'Page.captureScreenshot').length, 1, 'only full-page PNG uses compositor screenshot; canvas PNG comes from its own canvas element');
    const hostRoot = path.join(temp, 'host-entry');
    const hostReport = await runner.runDiagnosticOnlyHost({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'offline-double',
      C22_DIAGNOSTIC_CDP_WS: 'ws://127.0.0.1:9222/devtools/browser/mock',
      C22_DIAGNOSTIC_TARGET_URL: 'http://127.0.0.1/map', C22_RENDER_TIMEOUT_MS: '1000' }, hostRoot);
    assert.equal(hostReport.result, 'RENDER_READY');
    assert.equal(hostReport.mode, 'diagnostic-only'); assert.equal(hostReport.mapStateEstablished, false);
    assert.equal(hostReport.turnChanged, 'NOT_OBSERVED'); assert.equal(hostReport.clickCount, 0); assert.equal(hostReport.approvalPath, false);
    assert.ok(fs.existsSync(path.join(hostRoot, hostReport.attemptId, 'result.json')));
  } finally { global.WebSocket = originalWebSocket; }

  const args = require('./same-page-city-host.cjs').parseArgs(['--host-run', '--diagnostic-only']);
  assert.deepEqual(args, { hostRun: true, diagnosticOnly: true });
  assert.throws(() => require('./same-page-city-host.cjs').parseArgs(['--diagnostic-only', '--diagnostic-png']), /cannot be combined/);
  console.log('PASS_G43_RENDER_DIAGNOSTIC_OFFLINE: blank canvas, stable nonempty canvas, separate HUD evidence, console errors, detached WebGL probe, no page navigation/click/approval');
  console.log(`offlineTempRoot=${temp}`);
})().catch(error => { console.error(error); process.exitCode = 1; });
