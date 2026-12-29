'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function block(message) { throw new Error(`BLOCK: ${message}`); }
function paeth(a, b, c) {
  const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
function summarizePng(input) {
  const bytes = Buffer.from(input);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error('invalid PNG signature');
  let width = 0; let height = 0; let bitDepth = 0; let colorType = 0; let interlace = 0;
  const idat = [];
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = bytes.readUInt32BE(offset); const type = bytes.toString('ascii', offset + 4, offset + 8);
    if (offset + 12 + length > bytes.length) throw new Error('truncated PNG chunk');
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; interlace = data[12]; }
    if (type === 'IDAT') idat.push(data);
    offset += 12 + length;
    if (type === 'IEND') break;
  }
  const channels = ({ 0: 1, 2: 3, 4: 2, 6: 4 })[colorType];
  if (!width || !height || width * height > 60000000 || bitDepth !== 8 || !channels || interlace !== 0) throw new Error(`unsupported PNG layout (type ${colorType}, depth ${bitDepth}, interlace ${interlace})`);
  const stride = width * channels; const decoded = zlib.inflateSync(Buffer.concat(idat));
  if (decoded.length < (stride + 1) * height) throw new Error('incomplete PNG pixel stream');
  const pixels = Buffer.alloc(stride * height); let source = 0;
  for (let y = 0; y < height; y++) {
    const filter = decoded[source++]; const row = y * stride; const prior = row - stride;
    if (filter > 4) throw new Error(`invalid PNG filter ${filter}`);
    for (let i = 0; i < stride; i++) {
      const raw = decoded[source++]; const left = i >= channels ? pixels[row + i - channels] : 0;
      const up = y ? pixels[prior + i] : 0; const upperLeft = y && i >= channels ? pixels[prior + i - channels] : 0;
      const predictor = filter === 0 ? 0 : filter === 1 ? left : filter === 2 ? up : filter === 3 ? Math.floor((left + up) / 2) : paeth(left, up, upperLeft);
      pixels[row + i] = (raw + predictor) & 255;
    }
  }
  const distinct = new Set(); let minLuminance = 255; let maxLuminance = 0; let sampledPixels = 0;
  const step = Math.max(1, Math.floor(Math.sqrt(width * height / 65536)));
  for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
    const offset = y * stride + x * channels;
    let r; let g; let b;
    if (colorType === 0 || colorType === 4) { r = g = b = pixels[offset]; }
    else { r = pixels[offset]; g = pixels[offset + 1]; b = pixels[offset + 2]; }
    const luminance = Math.round((r * 299 + g * 587 + b * 114) / 1000);
    minLuminance = Math.min(minLuminance, luminance); maxLuminance = Math.max(maxLuminance, luminance); sampledPixels++;
    if (distinct.size < 1024) distinct.add(`${r},${g},${b}`);
  }
  const luminanceRange = maxLuminance - minLuminance;
  const nonEmpty = distinct.size >= 8 && luminanceRange >= 12;
  return { width, height, sampledPixels, distinctColors: distinct.size, minLuminance, maxLuminance,
    luminanceRange, nonEmpty, blankSurface: !nonEmpty };
}
function saveDiagnosticPng(outputDir, name, bytes) {
  const file = path.join(outputDir, name);
  const fd = fs.openSync(file, 'wx');
  try { fs.writeSync(fd, bytes); fs.fsyncSync(fd); }
  finally { fs.closeSync(fd); }
  return { path: file, bytes: bytes.length, sha256: digest(bytes) };
}
function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function deriveVisibleText(bodyText) {
  const bodyLines = String(bodyText || '').split(/\n+/).map(s => s.trim()).filter(Boolean);
  const loadingLines = bodyLines.filter(s => /tworzenie|creating world|generating world/i.test(s));
  const phaseLines = bodyLines.filter(s => /\b\d+\s*\/\s*\d+\b/.test(s));
  const turnLines = [...new Set(bodyLines.filter(s => /^TURA\s+\d+\b/i.test(s)))].slice(0, 5);
  return { overlay: { active: loadingLines.length > 0, lastPhase: phaseLines.at(-1) || loadingLines.at(-1) || null,
      lines: [...loadingLines, ...phaseLines].slice(-10) }, turnObservation: { lines: turnLines } };
}
async function runRenderDiagnostic({ adapter, outputDir, timeoutMs = 12000, intervalMs = 250, stableFrames = 2,
  consoleErrors = [], createdUtc = () => new Date().toISOString() }) {
  if (!adapter || typeof adapter.inspect !== 'function' || typeof adapter.captureCanvas !== 'function' ||
      typeof adapter.captureFullPage !== 'function' || typeof adapter.probeWebgl !== 'function') block('read-only render diagnostic adapter incomplete');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 60000) block('render timeout must be 1000..60000 ms');
  if (!Number.isInteger(intervalMs) || intervalMs < 50 || intervalMs > 2000) block('render sample interval must be 50..2000 ms');
  if (!Number.isInteger(stableFrames) || stableFrames < 2 || stableFrames > 8) block('stableFrames must be 2..8');
  if (!fs.existsSync(outputDir)) block('diagnostic output directory must already exist');
  const deadline = Date.now() + timeoutMs; let initialUrl; let lastCanvas = null; let lastSummary = null; let lastHud = null; let canvasCandidates = [];
  let lastOverlay = { active: false, lastPhase: null, lines: [] }; let overlayStableCount = 0;
  let lastTurnLines = []; let turnStableCount = 0;
  let lastHash = null; let stableCount = 0; let nonEmptyStable = false; let canvasStable = false;
  let canvasInfo = null; let lastCanvasKey = null; let sampleCount = 0;
  let webgl = { status: 'UNKNOWN' }; let error = null;
  try { webgl = await adapter.probeWebgl(); } catch (e) { webgl = { status: 'UNAVAILABLE', reason: String(e?.message || e) }; }
  while (Date.now() < deadline) {
    let state;
    try { state = await adapter.inspect(); }
    catch (e) { error = `page inspection failed: ${e?.message || e}`; break; }
    if (!initialUrl) initialUrl = state.url;
    if (state.url !== initialUrl) { error = 'page URL changed during read-only diagnostic'; break; }
    canvasInfo = state.canvas || null; lastHud = state.hud || null; canvasCandidates = state.canvasCandidates || [];
    const canvasKey = canvasInfo ? JSON.stringify([canvasInfo.index, canvasInfo.id, canvasInfo.className, canvasInfo.width, canvasInfo.height,
      canvasInfo.rect?.x, canvasInfo.rect?.y, canvasInfo.rect?.width, canvasInfo.rect?.height]) : null;
    if (canvasKey !== lastCanvasKey) { stableCount = 0; lastHash = null; canvasStable = false; nonEmptyStable = false; }
    lastCanvasKey = canvasKey;
    const overlay = state.overlay || { active: false, lastPhase: null, lines: [] };
    overlayStableCount = JSON.stringify(overlay) === JSON.stringify(lastOverlay) ? overlayStableCount + 1 : 1;
    lastOverlay = overlay;
    const turnLines = state.turnObservation?.lines || [];
    turnStableCount = JSON.stringify(turnLines) === JSON.stringify(lastTurnLines) ? turnStableCount + 1 : 1;
    lastTurnLines = turnLines;
    if (canvasInfo?.visible && canvasInfo.width > 0 && canvasInfo.height > 0 && canvasInfo.width * canvasInfo.height <= 60000000 &&
        canvasInfo.rect?.width > 0 && canvasInfo.rect?.height > 0) {
      try {
        const frame = Buffer.from(await adapter.captureCanvas(canvasInfo));
        const summary = summarizePng(frame); const hash = digest(frame); sampleCount++;
        lastCanvas = frame; lastSummary = summary;
        if (summary.nonEmpty && hash === lastHash) stableCount++;
        else if (summary.nonEmpty) stableCount = 1;
        else stableCount = 0;
        lastHash = summary.nonEmpty ? hash : null;
        if (summary.nonEmpty && stableCount >= stableFrames) { canvasStable = true; if (!lastOverlay.active) { nonEmptyStable = true; break; } }
      } catch (e) { error = `canvas capture/analysis failed: ${e?.message || e}`; break; }
    }
    await delay(Math.min(intervalMs, Math.max(0, deadline - Date.now())));
  }
  try {
    const finalState = await adapter.inspect();
    if (initialUrl && finalState.url !== initialUrl) error = 'page URL changed during final diagnostic capture';
    else {
      lastHud = finalState.hud || lastHud; canvasCandidates = finalState.canvasCandidates || canvasCandidates;
      const finalOverlay = finalState.overlay || lastOverlay;
      overlayStableCount = JSON.stringify(finalOverlay) === JSON.stringify(lastOverlay) ? overlayStableCount + 1 : 1;
      lastOverlay = finalOverlay;
      const finalTurnLines = finalState.turnObservation?.lines || lastTurnLines;
      turnStableCount = JSON.stringify(finalTurnLines) === JSON.stringify(lastTurnLines) ? turnStableCount + 1 : 1;
      lastTurnLines = finalTurnLines;
      const finalCanvas = finalState.canvas || null;
      const finalCanvasKey = finalCanvas ? JSON.stringify([finalCanvas.index, finalCanvas.id, finalCanvas.className, finalCanvas.width, finalCanvas.height,
        finalCanvas.rect?.x, finalCanvas.rect?.y, finalCanvas.rect?.width, finalCanvas.rect?.height]) : null;
      if (finalCanvasKey !== lastCanvasKey) { canvasStable = false; nonEmptyStable = false; error = 'canvas identity changed during final diagnostic capture'; }
      canvasInfo = finalCanvas;
    }
  } catch (e) { error = `final page inspection failed: ${e?.message || e}`; }
  let canvasPng = null; let fullPagePng = null;
  try { if (lastCanvas) canvasPng = saveDiagnosticPng(outputDir, 'render-canvas.png', lastCanvas); }
  catch (e) { error = `canvas diagnostic PNG save failed: ${e?.message || e}`; }
  try {
    const full = Buffer.from(await adapter.captureFullPage());
    fullPagePng = saveDiagnosticPng(outputDir, 'render-full-page.png', full);
  } catch (e) { error = `full-page diagnostic PNG capture/save failed: ${e?.message || e}`; }
  const status = error ? 'RENDER_DIAGNOSTIC_BLOCK' : lastOverlay.active ? 'RENDER_OVERLAY_ACTIVE_TIMEOUT' :
    nonEmptyStable ? 'RENDER_READY_STABLE' :
    !canvasInfo ? 'CANVAS_NOT_FOUND_TIMEOUT' : lastSummary?.blankSurface ? 'CANVAS_READBACK_BLANK_TIMEOUT' : 'CANVAS_NOT_STABLE_TIMEOUT';
  return { status, ready: nonEmptyStable && !lastOverlay.active && !error, canvasStable, createdUtc: createdUtc(), pageUrl: initialUrl || null,
    timeoutMs, intervalMs, stableFramesRequired: stableFrames, sampleCount, canvas: canvasInfo, canvasCandidates,
    canvasPixels: lastSummary, canvasCaptureMethod: 'HTMLCanvasElement.toDataURL',
    canvasReadbackCaveat: 'WebGL with preserveDrawingBuffer=false may yield a blank readback even if the compositor displayed a frame',
    canvasSha256: lastCanvas ? digest(lastCanvas) : null, canvasPng, fullPagePng,
    hud: lastHud || { visibleControlCount: 0, visibleTextCount: 0 }, overlay: lastOverlay,
    overlayStableSamples: overlayStableCount, turnObservation: { lines: lastTurnLines, stableSamples: turnStableCount,
      status: !lastTurnLines.length ? 'NOT_OBSERVED' : turnStableCount >= stableFrames ? 'STABLE' : 'UNSTABLE' }, webgl,
    consoleErrors: consoleErrors.slice(0, 100), pageNavigated: Boolean(error && /URL changed/.test(error)),
    clickCount: 0, approvalPath: false, error: error || null };
}

class CdpConnection {
  constructor(socket, commandTimeoutMs = 8000) {
    this.socket = socket; this.commandTimeoutMs = commandTimeoutMs; this.nextId = 0;
    this.pending = new Map(); this.handlers = new Map();
    socket.addEventListener('message', event => {
      let message; try { message = JSON.parse(event.data); } catch { return; }
      if (message.id) {
        const pending = this.pending.get(message.id); if (!pending) return;
        this.pending.delete(message.id); clearTimeout(pending.timer);
        if (message.error) pending.reject(new Error(`CDP ${pending.method}: ${message.error.message}`));
        else pending.resolve(message.result || {});
        return;
      }
      const handlers = this.handlers.get(message.method) || [];
      for (const handler of handlers) handler(message.params || {}, message.sessionId);
    });
  }
  static async connect(endpoint, commandTimeoutMs = 8000) {
    let url; try { url = new URL(endpoint); } catch { block('C22_DIAGNOSTIC_CDP_WS must be an absolute WebSocket URL'); }
    if (!['ws:', 'wss:'].includes(url.protocol)) block('diagnostic CDP endpoint must use ws: or wss:');
    if (typeof WebSocket !== 'function') block('Node WebSocket support unavailable');
    const socket = new WebSocket(url.toString());
    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('CDP WebSocket connect timeout')), commandTimeoutMs);
        socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
        socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('CDP WebSocket connect failed')); }, { once: true });
      });
    } catch (error) { try { socket.close(); } catch {} throw error; }
    return new CdpConnection(socket, commandTimeoutMs);
  }
  send(method, params = {}, sessionId) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`CDP ${method} timeout`)); }, this.commandTimeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      try { this.socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); }
      catch (error) { clearTimeout(timer); this.pending.delete(id); reject(error); }
    });
  }
  on(method, handler) {
    const handlers = this.handlers.get(method) || []; handlers.push(handler); this.handlers.set(method, handlers);
    return () => { const next = (this.handlers.get(method) || []).filter(item => item !== handler); this.handlers.set(method, next); };
  }
  close() { try { this.socket.close(); } catch {} }
}
function evaluateValue(connection, sessionId, expression) {
  return connection.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId).then(result => {
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Runtime.evaluate exception');
    return result.result?.value;
  });
}
async function attachReadOnlyPage({ endpoint, expectedUrl, consoleErrors = [] }) {
  if (typeof endpoint !== 'string' || !endpoint) block('C22_DIAGNOSTIC_CDP_WS is required');
  if (typeof expectedUrl !== 'string' || !/^https?:\/\//i.test(expectedUrl)) block('C22_DIAGNOSTIC_TARGET_URL must be the exact current page URL');
  const connection = await CdpConnection.connect(endpoint);
  try {
    const { targetInfos = [] } = await connection.send('Target.getTargets');
    const matches = targetInfos.filter(info => info.type === 'page' && info.url === expectedUrl);
    if (matches.length !== 1) block(`expected exactly one already-open page at C22_DIAGNOSTIC_TARGET_URL; found ${matches.length}`);
    const targetId = matches[0].targetId;
    const attached = await connection.send('Target.attachToTarget', { targetId, flatten: true });
    const sessionId = attached.sessionId;
    const removeConsole = connection.on('Runtime.consoleAPICalled', (params, eventSessionId) => {
      if (eventSessionId !== sessionId || params.type !== 'error') return;
      const text = (params.args || []).map(arg => arg.value ?? arg.description ?? '').join(' ').slice(0, 2000);
      consoleErrors.push({ source: 'console', type: params.type, text, timestamp: params.timestamp });
    });
    const removeException = connection.on('Runtime.exceptionThrown', (params, eventSessionId) => {
      if (eventSessionId !== sessionId) return;
      consoleErrors.push({ source: 'exception', text: String(params.exceptionDetails?.text || 'page exception').slice(0, 2000), timestamp: params.timestamp });
    });
    try {
      await connection.send('Page.enable', {}, sessionId);
      await connection.send('Runtime.enable', {}, sessionId);
      const adapter = {
        async inspect() {
          const expression = `(() => {
            const visible = el => { const s=getComputedStyle(el), r=el.getBoundingClientRect(); return s.display!=='none' && s.visibility!=='hidden' && Number(s.opacity||1)>0 && r.width>0 && r.height>0; };
            const list=[...document.querySelectorAll('canvas')].map((el,index)=>{ const r=el.getBoundingClientRect(),s=getComputedStyle(el); return {index,visible:visible(el),width:el.width,height:el.height,rect:{x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height},cssWidth:r.width,cssHeight:r.height,id:el.id||null,className:typeof el.className==='string'?el.className:null,zIndex:s.zIndex}; });
            list.sort((a,b)=>(b.rect.width*b.rect.height)-(a.rect.width*a.rect.height));
            const controls=[...document.querySelectorAll('button,[role="button"],header,nav,[data-act]')].filter(visible);
            const textNodes=[...document.querySelectorAll('h1,h2,h3,[role="heading"],button,[role="button"]')].filter(visible).map(el=>(el.innerText||el.getAttribute('aria-label')||'').trim()).filter(Boolean).slice(0,30);
            const textState=(${deriveVisibleText.toString()})(document.body?.innerText||'');
            const vp={width:document.documentElement.clientWidth,height:document.documentElement.clientHeight};
            return {url:location.href,viewport:vp,canvas:list.find(x=>x.visible)||null,canvasCandidates:list,
              hud:{visibleControlCount:controls.length,visibleTextCount:textNodes.length,text:textNodes},
              overlay:textState.overlay,turnObservation:textState.turnObservation};
          })()`;
          return evaluateValue(connection, sessionId, expression);
        },
        async captureCanvas(canvas) {
          const expression = `(() => { const el=document.querySelectorAll('canvas')[${Number(canvas.index)}]; if(!el) throw new Error('canvas index disappeared'); return el.toDataURL('image/png'); })()`;
          const dataUrl = await evaluateValue(connection, sessionId, expression);
          const match = typeof dataUrl === 'string' && dataUrl.match(/^data:image\/png;base64,(.+)$/);
          if (!match) throw new Error('canvas toDataURL did not return a PNG data URL');
          return Buffer.from(match[1], 'base64');
        },
        async captureFullPage() {
          const metrics = await connection.send('Page.getLayoutMetrics', {}, sessionId);
          const size = metrics.cssContentSize || metrics.contentSize;
          if (!size || !size.width || !size.height || size.width * size.height > 60000000) throw new Error('full-page capture size unavailable or exceeds 60 MP budget');
          const { data } = await connection.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true,
            clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 } }, sessionId);
          return Buffer.from(data, 'base64');
        },
        async probeWebgl() {
          const expression = `(() => { const c=document.createElement('canvas'); const g2=c.getContext('webgl2'); const g1=g2?null:(c.getContext('webgl')||c.getContext('experimental-webgl')); return {status:(g2||g1)?'AVAILABLE':'UNAVAILABLE',webgl2:Boolean(g2),webgl1:Boolean(g1),probeCanvasDetached:true,gameCanvasContextTouched:false}; })()`;
          return evaluateValue(connection, sessionId, expression);
        },
      };
      return { adapter, targetId, sessionId, detach: async () => {
        removeConsole(); removeException();
        await connection.send('Target.detachFromTarget', { sessionId }).catch(() => {});
        connection.close();
      } };
    } catch (error) {
      removeConsole(); removeException();
      await connection.send('Target.detachFromTarget', { sessionId }).catch(() => {});
      throw error;
    }
  } catch (error) { connection.close(); throw error; }
}
async function runAttachedRenderDiagnostic({ endpoint, expectedUrl, outputDir, timeoutMs, intervalMs, stableFrames }) {
  const consoleErrors = [];
  const attached = await attachReadOnlyPage({ endpoint, expectedUrl, consoleErrors });
  try {
    const result = await runRenderDiagnostic({ adapter: attached.adapter, outputDir, timeoutMs, intervalMs, stableFrames, consoleErrors });
    return { ...result, targetId: attached.targetId, attachedReadOnly: true, browserClosed: false,
      approvalPath: false, clickCount: 0, turnChanged: 'NOT_OBSERVED', mapStateEstablished: false };
  } finally { await attached.detach(); }
}

module.exports = { CdpConnection, attachReadOnlyPage, deriveVisibleText, digest, runAttachedRenderDiagnostic, runRenderDiagnostic,
  saveDiagnosticPng, summarizePng };

