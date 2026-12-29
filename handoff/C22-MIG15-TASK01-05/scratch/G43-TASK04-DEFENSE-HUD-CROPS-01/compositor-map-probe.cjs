'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const RENDER_MODULE = path.resolve(__dirname, '../G43-TASK04-OP-MAP-RENDER-DIAGNOSTIC-01/render-readiness.cjs');
const RENDER_SHA256 = '22fcdaae2f34f36c2d1b5aafd840621dbd31f3cde8cd96bf389c4311d0e7929f';
const bytes = fs.readFileSync(RENDER_MODULE);
const actual = crypto.createHash('sha256').update(bytes).digest('hex');
if (actual !== RENDER_SHA256) throw new Error(`BLOCK: pinned render PNG analyzer mismatch (${actual})`);
const { digest, summarizePng } = require(RENDER_MODULE);
const PROBE_KEY = 'C22/MIG15/TASK04/G43/OP/COMPOSITOR-MAP-PROBE/01';
function block(message) { throw new Error(`BLOCK: ${message}`); }
function rectIntersects(a, b) { return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y; }
function cropKey(rect) { return [rect.x, rect.y, rect.width, rect.height].join(':'); }
function safeHudContainerEvidence(style, before, after, hasDirectPaintText = false) {
  if (!style || !before || !after || hasDirectPaintText) return false;
  const transparent = value => value === 'transparent' || /^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/i.test(String(value || '').replace(/\s+/g, ' '));
  const noBorder = side => (Number.parseFloat(style[`${side}Width`] || '0') === 0 || style[`${side}Style`] === 'none' || transparent(style[`${side}Color`]));
  const pseudoAbsent = pseudo => !pseudo || ['none', 'normal', '""', "''"].includes(String(pseudo.content || '').trim());
  return style.pointerEvents === 'none' && style.opacity === '1' &&
    transparent(style.backgroundColor) && style.backgroundImage === 'none' &&
    ['none', ''].includes(style.boxShadow || '') && ['none', ''].includes(style.textShadow || '') &&
    ['none', ''].includes(style.filter || '') && ['none', ''].includes(style.backdropFilter || '') &&
    ['none', ''].includes(style.outlineStyle || '') && ['none', ''].includes(style.clipPath || '') &&
    ['none', ''].includes(style.maskImage || '') && ['none', ''].includes(style.webkitMaskImage || '') &&
    ['top', 'right', 'bottom', 'left'].every(noBorder) && pseudoAbsent(before) && pseudoAbsent(after);
}
function canvasSignature(canvas) {
  return JSON.stringify([canvas?.index, canvas?.id, canvas?.className, canvas?.width, canvas?.height,
    canvas?.rect?.x, canvas?.rect?.y, canvas?.rect?.width, canvas?.rect?.height]);
}
function chooseSafeMapCrops(geometry, required = 2) {
  const canvas = geometry?.canvas; if (!canvas || !canvas.visible || !canvas.rect || !geometry.viewport) return [];
  const exclusions = geometry.exclusions || [];
  const valid = (geometry.mapCandidates || []).filter(candidate => candidate.hitCanvas === true &&
    candidate.rect && candidate.rect.width >= 64 && candidate.rect.height >= 48 &&
    candidate.rect.x >= canvas.rect.x && candidate.rect.y >= canvas.rect.y &&
    candidate.rect.x + candidate.rect.width <= canvas.rect.x + canvas.rect.width &&
    candidate.rect.y + candidate.rect.height <= canvas.rect.y + canvas.rect.height &&
    !exclusions.some(item => item.rect && rectIntersects(candidate.rect, item.rect)));
  const chosen = [];
  for (const candidate of valid) {
    if (chosen.some(item => rectIntersects(candidate.rect, item.rect))) continue;
    chosen.push(candidate);
    if (chosen.length === required) break;
  }
  return chosen;
}
function collectPageGeometry() {
  const transparentColor = value => value === 'transparent' || /^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/i.test(String(value || '').replace(/\s+/g, ' '));
  const safeContainer = (style, before, after, directText) => {
    if (!style || !before || !after || directText) return false;
    const noBorder = side => Number.parseFloat(style[`${side}Width`] || '0') === 0 || style[`${side}Style`] === 'none' || transparentColor(style[`${side}Color`]);
    const absent = pseudo => !pseudo || ['none','normal','""',"''"].includes(String(pseudo.content || '').trim());
    return style.pointerEvents === 'none' && style.opacity === '1' && transparentColor(style.backgroundColor) && style.backgroundImage === 'none' &&
      style.boxShadow === 'none' && style.textShadow === 'none' && style.filter === 'none' && style.backdropFilter === 'none' &&
      style.outlineStyle === 'none' && style.clipPath === 'none' && style.maskImage === 'none' && style.webkitMaskImage === 'none' &&
      ['top','right','bottom','left'].every(noBorder) && absent(before) && absent(after);
  };
  const visible = el => {
    const style = getComputedStyle(el); const rect = el.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0 && rect.width > 0 && rect.height > 0;
  };
  const toRect = rect => ({ x: rect.left + scrollX, y: rect.top + scrollY, width: rect.width, height: rect.height });
  const canvasList = [...document.querySelectorAll('canvas')].map((el, index) => {
    const rect = el.getBoundingClientRect(); const style = getComputedStyle(el);
    return { element: el, index, visible: visible(el), width: el.width, height: el.height, rect: toRect(rect),
      cssWidth: rect.width, cssHeight: rect.height, id: el.id || null, className: typeof el.className === 'string' ? el.className : el.getAttribute('class') || '', zIndex: style.zIndex };
  }).sort((a,b) => (b.rect.width * b.rect.height) - (a.rect.width * a.rect.height));
  const canvas = canvasList.find(item => item.visible) || null;
  const viewport = { x: scrollX, y: scrollY, width: document.documentElement.clientWidth, height: document.documentElement.clientHeight };
  const exclusions = []; const seen = new Set();
  const selectors = 'button,[role="button"],header,nav,[data-act],[aria-label],[role="dialog"],[aria-modal="true"],[aria-busy="true"],dialog[open],[class*="hud" i],[class*="overlay" i],[class*="modal" i],[class*="menu" i],[class*="toolbar" i],[class*="sidebar" i],[class*="panel" i]';
  const addExclude = (el, reason) => {
    if (!el || el === canvas?.element || seen.has(el) || !visible(el)) return;
    seen.add(el); const rect = toRect(el.getBoundingClientRect());
    if (rect.width <= 0 || rect.height <= 0) return;
    if (el.classList?.contains('civ-hud')) {
      const style = getComputedStyle(el);
      const before = getComputedStyle(el, '::before'); const after = getComputedStyle(el, '::after');
      const directPaintText = [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.nodeValue.trim());
      if (safeContainer(style, before, after, directPaintText)) return;
    }
    exclusions.push({ tag: el.tagName, id: el.id || null, className: typeof el.className === 'string' ? el.className : el.getAttribute('class') || '',
      role: el.getAttribute('role'), reason, rect });
  };
  for (const el of document.querySelectorAll(selectors)) addExclude(el, 'known-ui-or-overlay');
  for (const el of document.querySelectorAll('body *')) {
    if (el === canvas?.element || !visible(el)) continue;
    const style = getComputedStyle(el); const z = Number.parseInt(style.zIndex, 10); const rect = el.getBoundingClientRect();
    const hudRoot = el.closest('.civ-hud');
    if (hudRoot && el !== hudRoot) {
      const before = getComputedStyle(el, '::before'); const after = getComputedStyle(el, '::after');
      const directPaintText = [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.nodeValue.trim());
      const hasVisiblePseudo = pseudo => pseudo && !['none', 'normal', '""', "''"].includes(String(pseudo.content || '').trim());
      const hasOwnPaint = directPaintText || style.backgroundImage !== 'none' || !transparentColor(style.backgroundColor) ||
        style.boxShadow !== 'none' || style.textShadow !== 'none' || style.filter !== 'none' || style.backdropFilter !== 'none' ||
        ['top','right','bottom','left'].some(side => Number.parseFloat(style[`${side}Width`] || '0') > 0 && style[`${side}Style`] !== 'none' && !transparentColor(style[`${side}Color`])) ||
        hasVisiblePseudo(before) || hasVisiblePseudo(after);
      if (hasOwnPaint || style.pointerEvents !== 'none' || /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(el.tagName))
        addExclude(el, 'civ-hud-painted-or-interactive-descendant');
    }
    const positionLayer = (style.position === 'fixed' || style.position === 'absolute') && Number.isFinite(z) && z >= 1 &&
      rect.width * rect.height >= viewport.width * viewport.height * 0.02;
    const classText = typeof el.className === 'string' ? el.className : el.getAttribute('class') || '';
    if (positionLayer || /(overlay|modal|loading|hud|toolbar|sidebar|panel)/i.test(classText)) addExclude(el, 'positioned-ui-layer');
  }
  const mapCandidates = [];
  if (canvas?.rect && canvas.rect.width >= 400 && canvas.rect.height >= 260) {
    const cw = Math.floor(canvas.rect.width * 0.16); const ch = Math.floor(canvas.rect.height * 0.16);
    for (const fy of [0.16, 0.40, 0.64]) for (const fx of [0.12, 0.39, 0.66]) {
      const rect = { x: Math.round(canvas.rect.x + canvas.rect.width * fx), y: Math.round(canvas.rect.y + canvas.rect.height * fy), width: cw, height: ch };
      const probes = [[0.08,0.08],[0.92,0.08],[0.5,0.5],[0.08,0.92],[0.92,0.92]];
      const hitCanvas = probes.every(([px,py]) => {
        const x = rect.x + rect.width * px - scrollX; const y = rect.y + rect.height * py - scrollY;
        const top = document.elementFromPoint(x,y); return top === canvas.element || canvas.element.contains(top);
      });
      mapCandidates.push({ rect, hitCanvas });
    }
  }
  const bodyLines = String(document.body?.innerText || '').split(/\n+/).map(item => item.trim()).filter(Boolean);
  const turnLines = [...new Set(bodyLines.filter(item => /^TURA\s+\d+\b/i.test(item)))].slice(0,5);
  return { url: location.href, viewport, canvas: canvas ? { index: canvas.index, visible: canvas.visible, width: canvas.width,
    height: canvas.height, rect: canvas.rect, id: canvas.id, className: canvas.className, zIndex: canvas.zIndex } : null,
    canvasCandidates: canvasList.map(({ element, ...rest }) => rest), exclusions: exclusions.slice(0,150), mapCandidates, turnLines };
}
function transparentColor(value) {
  return value === 'transparent' || /^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/i.test(String(value || '').replace(/\s+/g, ' '));
}
function readCanvasDataUrl(index) {
  const canvas = document.querySelectorAll('canvas')[index];
  if (!canvas) throw new Error('selected canvas disappeared');
  return canvas.toDataURL('image/png');
}
function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function withTimeout(promise, timeoutMs, label) {
  let timer;
  return Promise.race([Promise.resolve(promise), new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timeout after ${timeoutMs} ms`)), timeoutMs);
  })]).finally(() => clearTimeout(timer));
}
function savePng(outputDir, name, png) {
  const file = path.join(outputDir, name); const fd = fs.openSync(file, 'wx');
  try { fs.writeSync(fd, png); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  return { path: file, bytes: png.length, sha256: digest(png) };
}
function classifyProbe(canvas, compositor) {
  const mapCropsNonEmpty = compositor.filter(item => item.pixels.nonEmpty).length;
  if (mapCropsNonEmpty === 2 && !canvas.nonEmpty) return 'COMPOSITOR_NONEMPTY_CANVAS_READBACK_BLANK';
  if (mapCropsNonEmpty === 2 && canvas.nonEmpty) return 'COMPOSITOR_AND_CANVAS_NONEMPTY';
  if (mapCropsNonEmpty === 1) return 'COMPOSITOR_CROPS_MIXED';
  if (mapCropsNonEmpty === 0 && !canvas.nonEmpty) return 'SAFE_MAP_CROPS_AND_CANVAS_READBACK_BLANK';
  return 'CANVAS_READBACK_NONEMPTY_COMPOSITOR_CROPS_BLANK';
}
async function runCompositorMapProbe({ page, outputDir, timeoutMs = 8000, captureGapMs = 100 }) {
  if (!page || typeof page.url !== 'function' || typeof page.evaluate !== 'function' || typeof page.screenshot !== 'function') block('same existing Playwright page with url/evaluate/screenshot is required');
  if (!fs.existsSync(outputDir)) block('compositor probe output directory must already exist');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30000) block('timeoutMs must be 1000..30000 ms');
  if (!Number.isInteger(captureGapMs) || captureGapMs < 0 || captureGapMs > 2000) block('captureGapMs must be 0..2000 ms');
  const pageIdentity = page; const startUrl = page.url();
  const inspect = () => withTimeout(page.evaluate(collectPageGeometry), timeoutMs, 'page geometry inspection');
  let initial; try { initial = await inspect(); } catch (error) { block(`initial read-only geometry inspection failed: ${error.message || error}`); }
  if (initial.url !== startUrl) block('Playwright page URL changed before probe');
  const crops = chooseSafeMapCrops(initial, 2);
  if (crops.length !== 2) return { probeKey: PROBE_KEY, status: 'BLOCK_NO_TWO_SAFE_MAP_CROPS', pageUrl: startUrl,
    canvas: initial.canvas, exclusions: initial.exclusions, mapCandidates: initial.mapCandidates,
    clickCount: 0, approvalPath: false, pointAuthorized: false, pointCommitAllowed: false, mapStateEstablished: false,
    workflow: 'STOP', p8: 'HOLD', live: false, turnChanged: 'NOT_OBSERVED' };
  const canvasSignatureAtStart = canvasSignature(initial.canvas);
  let canvasPng;
  try {
    const dataUrl = await withTimeout(page.evaluate(readCanvasDataUrl, initial.canvas.index), timeoutMs, 'canvas readback');
    const match = typeof dataUrl === 'string' && dataUrl.match(/^data:image\/png;base64,(.+)$/);
    if (!match) block('canvas readback returned no PNG data URL');
    canvasPng = Buffer.from(match[1], 'base64');
  } catch (error) { block(`canvas readback failed: ${error.message || error}`); }
  const compositorPngs = [];
  for (let i = 0; i < crops.length; i++) {
    if (page !== pageIdentity || page.url() !== startUrl) block('page identity or URL changed before compositor capture');
    try {
      const png = Buffer.from(await withTimeout(page.screenshot({ type: 'png', clip: crops[i].rect, timeout: timeoutMs }), timeoutMs, `compositor crop ${i + 1}`));
      compositorPngs.push(png);
    } catch (error) { block(`compositor crop ${i + 1} failed; no retry: ${error.message || error}`); }
    if (i === 0 && captureGapMs) await delay(captureGapMs);
  }
  if (page !== pageIdentity || page.url() !== startUrl) block('page identity or URL changed after compositor captures');
  let finalGeometry; try { finalGeometry = await inspect(); } catch (error) { block(`final read-only geometry inspection failed: ${error.message || error}`); }
  if (finalGeometry.url !== startUrl || canvasSignature(finalGeometry.canvas) !== canvasSignatureAtStart) block('page/canvas identity changed during probe');
  const finalSafe = chooseSafeMapCrops(finalGeometry, 2).map(item => item.rect);
  if (crops.some(crop => !finalSafe.some(rect => cropKey(rect) === cropKey(crop.rect)))) block('HUD or overlay entered a compositor crop during probe');
  if (JSON.stringify(initial.turnLines) !== JSON.stringify(finalGeometry.turnLines)) block('visible turn text changed during probe; result is inconclusive');
  const canvasPixels = summarizePng(canvasPng);
  const compositor = compositorPngs.map((png, index) => ({ index, rect: crops[index].rect, pixels: summarizePng(png), sha256: digest(png) }));
  const canvasFile = savePng(outputDir, 'canvas-readback.png', canvasPng);
  const compositorFiles = compositorPngs.map((png, index) => savePng(outputDir, `compositor-map-${index + 1}.png`, png));
  return { probeKey: PROBE_KEY, status: classifyProbe(canvasPixels, compositor), createdUtc: new Date().toISOString(),
    pageUrl: startUrl, samePlaywrightPageObject: true, canvas: initial.canvas, canvasSignature: canvasSignatureAtStart,
    safeMapCrops: crops.map(item => item.rect), exclusions: initial.exclusions, cropMethod: 'two independent page.screenshot compositor captures',
    canvasReadback: { method: 'HTMLCanvasElement.toDataURL', pixels: canvasPixels, file: canvasFile },
    compositorCaptures: compositor.map((item, index) => ({ ...item, file: compositorFiles[index] })),
    turnTextStart: initial.turnLines, turnTextEnd: finalGeometry.turnLines, turnChanged: false,
    mapStateEstablished: false, clickCount: 0, approvalPath: false, pointAuthorized: false, pointCommitAllowed: false,
    workflow: 'STOP', p8: 'HOLD', live: false, runtimeQualified: false };
}
module.exports = { PROBE_KEY, RENDER_MODULE, RENDER_SHA256, chooseSafeMapCrops, classifyProbe,
  collectPageGeometry, runCompositorMapProbe, safeHudContainerEvidence };
