'use strict';

const KEY = 'C22/MIG15/TASK02/G43/DEFENSE/WORLD-READY/01';
const DEFAULTS = Object.freeze({ timeoutMs: 90000, pollMs: 250, stableForMs: 750 });

function normalized(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function visible(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0;
}

/** Read-only snapshot using frozen selectors from mapLoadingOverlay.ts and the host evidence. */
async function observeWorld(page) {
  return page.evaluate(() => {
    const isVisible = el => {
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0;
    };
    const handoff = [...document.querySelectorAll('#hot-seat-handoff,.hot-seat-handoff-overlay,[class*="hot-seat-handoff"]')].find(isVisible);
    if (handoff) return { phase: 'HOTSEAT_HANDOFF', hotseatOverlayVisible: true, overlayText: String(handoff.innerText || '').trim() };

    const generationOverlays = [...document.querySelectorAll('.civ-map-load-overlay')].filter(isVisible);
    if (generationOverlays.length > 1) return { phase: 'FOREIGN_OVERLAY', foreignOverlay: true, overlayCount: generationOverlays.length };
    if (generationOverlays.length === 1) {
      const root = generationOverlays[0];
      const title = String(root.querySelector('.civ-map-load-title')?.innerText || '').trim();
      const phaseText = String(root.querySelector('#civ-map-load-phase')?.innerText || '').trim();
      const elapsedText = String(root.querySelector('#civ-map-load-elapsed')?.innerText || '').trim();
      const progressText = String(root.querySelector('#civ-map-load-bar')?.style.width || '').trim();
      if (title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() !== 'tworzenie swiata') {
        return { phase: 'FOREIGN_OVERLAY', foreignOverlay: true, overlayTitle: title, phaseText, elapsedText };
      }
      return { phase: 'WORLD_GENERATION', generationOverlayVisible: true, overlayTitle: title, phaseText, elapsedText, progressText };
    }

    const foreign = [...document.querySelectorAll('[role="dialog"],[aria-modal="true"],[class*="overlay"],[class*="modal"]')]
      .filter(isVisible)
      .map(el => ({ selectorHint: el.id ? `#${el.id}` : `.${String(el.className || '').trim().replace(/\s+/g, '.')}`, text: String(el.innerText || '').trim().slice(0, 180) }))
      .filter(item => item.selectorHint !== '.' && item.selectorHint !== '.civ-map-load-overlay');
    if (foreign.length) return { phase: 'FOREIGN_OVERLAY', foreignOverlay: true, overlays: foreign.slice(0, 12) };

    const fullCanvases = [...document.querySelectorAll('canvas')].filter(el => {
      if (!isVisible(el)) return false;
      const rect = el.getBoundingClientRect();
      return rect.width >= innerWidth * .8 && rect.height >= innerHeight * .8;
    });
    let mapUncovered = false;
    if (fullCanvases.length === 1) {
      const canvas = fullCanvases[0];
      const rect = canvas.getBoundingClientRect();
      const points = [[.38, .48], [.62, .48], [.50, .68]];
      mapUncovered = points.every(([x, y]) => {
        const top = document.elementFromPoint(rect.left + rect.width * x, rect.top + rect.height * y);
        return top === canvas || canvas.contains(top);
      });
    }
    const turn = document.querySelector('.turn');
    const turnText = isVisible(turn) ? String(turn.innerText || '').trim() : '';
    const turnValid = /^tura\s+\d+\b/i.test(turnText);
    return {
      phase: 'MAP_EVIDENCE', generationOverlayVisible: false, foreignOverlay: false,
      fullMapCanvasCount: fullCanvases.length, mapUncovered, turnText, turnValid,
    };
  });
}

async function observeWithinBudget(page, timeoutMs) {
  let timer;
  try {
    return await Promise.race([
      observeWorld(page),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('PAGE_OBSERVATION_TIMEOUT')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function validateOptions(options) {
  const settings = { ...DEFAULTS, ...options };
  if (!Number.isFinite(settings.timeoutMs) || settings.timeoutMs < 1 || settings.timeoutMs > 300000) throw new RangeError('timeoutMs must be in [1, 300000]');
  if (!Number.isFinite(settings.pollMs) || settings.pollMs < 10 || settings.pollMs > 5000) throw new RangeError('pollMs must be in [10, 5000]');
  if (!Number.isFinite(settings.stableForMs) || settings.stableForMs < 100 || settings.stableForMs > 10000) throw new RangeError('stableForMs must be in [100, 10000]');
  return settings;
}

/** Waits for world generation and stable map evidence; never clicks or changes game state. */
async function waitForWorldReady(page, options = {}) {
  if (!page || typeof page.evaluate !== 'function' || typeof page.waitForTimeout !== 'function') throw new TypeError('PLAYWRIGHT_PAGE_REQUIRED');
  const settings = validateOptions(options);
  const report = {
    taskKey: KEY, status: 'BLOCK', reason: null, waitBoundMs: settings.timeoutMs,
    pollMs: settings.pollMs, stableForMs: settings.stableForMs,
    actions: [], clicks: 0, sendClicked: false, commitClicked: false, turnChanged: false,
    pageClosed: false, lastObservedPhase: null, observations: 0,
  };
  const started = Date.now();
  let stableSince = null;
  let stableProof = null;
  while (Date.now() - started <= settings.timeoutMs) {
    const remainingBeforeObservation = settings.timeoutMs - (Date.now() - started);
    if (remainingBeforeObservation <= 0) break;
    let observation;
    try { observation = await observeWithinBudget(page, remainingBeforeObservation); }
    catch (error) {
      const timedOut = error?.message === 'PAGE_OBSERVATION_TIMEOUT';
      report.reason = timedOut ? 'WORLD_READY_TIMEOUT' : 'PAGE_OBSERVATION_FAILED';
      if (!report.lastObservedPhase) report.lastObservedPhase = { phase: timedOut ? 'NO_OBSERVATION_BEFORE_TIMEOUT' : 'OBSERVATION_ERROR', detail: String(error?.message || error) };
      report.observationTimedOut = timedOut;
      report.elapsedMs = Date.now() - started;
      return { page, report };
    }
    report.observations++;
    report.lastObservedPhase = observation;
    if (observation?.phase === 'HOTSEAT_HANDOFF') {
      report.reason = 'HOTSEAT_HANDOFF_OVERLAY_VISIBLE';
      report.elapsedMs = Date.now() - started;
      return { page, report };
    }
    if (observation?.phase === 'FOREIGN_OVERLAY' || observation?.foreignOverlay) {
      report.reason = 'FOREIGN_OVERLAY_VISIBLE';
      report.elapsedMs = Date.now() - started;
      return { page, report };
    }
    if (observation?.phase === 'WORLD_GENERATION' && observation.generationOverlayVisible) {
      stableSince = null;
      stableProof = null;
      report.lastObservedPhase = { ...observation, phase: 'WORLD_GENERATION_WAIT' };
    } else {
      const ready = observation?.phase === 'MAP_EVIDENCE' && observation.fullMapCanvasCount === 1 && observation.mapUncovered === true && observation.turnValid === true;
      if (ready) {
        const signature = JSON.stringify({ canvasCount: observation.fullMapCanvasCount, uncovered: observation.mapUncovered, turnText: observation.turnText });
        if (signature !== stableProof) { stableProof = signature; stableSince = Date.now(); }
        if (stableSince !== null && Date.now() - stableSince >= settings.stableForMs) {
          report.status = 'WORLD_READY';
          report.reason = null;
          report.worldReady = observation;
          report.stableObservationMs = Date.now() - stableSince;
          report.elapsedMs = Date.now() - started;
          return { page, report };
        }
      } else {
        stableSince = null;
        stableProof = null;
        report.lastObservedPhase = { ...observation, phase: 'MAP_NOT_STABLE_OR_INCOMPLETE' };
      }
    }
    const remaining = settings.timeoutMs - (Date.now() - started);
    if (remaining > 0) await page.waitForTimeout(Math.min(settings.pollMs, remaining));
  }
  report.elapsedMs = Date.now() - started;
  report.reason = report.lastObservedPhase?.generationOverlayVisible ? 'WORLD_GENERATION_TIMEOUT' : 'WORLD_READY_TIMEOUT';
  return { page, report };
}

module.exports = { DEFAULTS, KEY, observeWorld, validateOptions, waitForWorldReady };
