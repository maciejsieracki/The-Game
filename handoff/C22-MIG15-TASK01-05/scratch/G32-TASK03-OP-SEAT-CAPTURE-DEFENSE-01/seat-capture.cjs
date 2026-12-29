'use strict';

class SeatCaptureError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'SeatCaptureError';
    this.code = code;
  }
}

/** Read public label text from the caller-specified seat-label elements. */
async function captureSeatLabels(page, { phase, selector }) {
  if (!page || typeof page.locator !== 'function') {
    throw new SeatCaptureError('INVALID_PAGE', 'A page with locator(selector) is required.');
  }
  if (typeof phase !== 'string' || phase.trim() === '') {
    throw new SeatCaptureError('INVALID_PHASE', 'A nonempty phase name is required.');
  }
  if (typeof selector !== 'string' || selector.trim() === '') {
    throw new SeatCaptureError('INVALID_SELECTOR', 'An explicit public seat-label selector is required.');
  }

  const locator = page.locator(selector);
  if (!locator || typeof locator.allInnerTexts !== 'function') {
    throw new SeatCaptureError('INVALID_LOCATOR', 'The selector must resolve to a Playwright-style locator.');
  }
  const rawLabels = await locator.allInnerTexts();
  const labels = validateLabels(rawLabels, phase);
  return { phase: phase.trim(), selector, labels };
}

function validateLabels(rawLabels, phase) {
  if (!Array.isArray(rawLabels) || rawLabels.length !== 2) {
    throw new SeatCaptureError('SEAT_COUNT', `${phase}: expected exactly two public seat labels.`);
  }
  const labels = rawLabels.map((label) => typeof label === 'string' ? label.trim() : '');
  if (labels.some((label) => label === '')) {
    throw new SeatCaptureError('MISSING_LABEL', `${phase}: a public seat label is empty or missing.`);
  }
  if (labels[0] === labels[1]) {
    throw new SeatCaptureError('IDENTICAL_LABELS', `${phase}: both seats expose the same public label.`);
  }
  return labels;
}

/** Compare stage snapshots in seat order; never assign or infer label text. */
function validateSeatSnapshots(creator, afterBuild) {
  if (!creator || !afterBuild || !Array.isArray(creator.labels) || !Array.isArray(afterBuild.labels)) {
    throw new SeatCaptureError('INVALID_SNAPSHOT', 'Creator and after-build snapshots are required.');
  }
  const before = validateLabels(creator.labels, creator.phase || 'creator');
  const after = validateLabels(afterBuild.labels, afterBuild.phase || 'after-build');
  if (before[0] !== after[0] || before[1] !== after[1]) {
    const swapped = before[0] === after[1] && before[1] === after[0];
    throw new SeatCaptureError(
      swapped ? 'PLAYER_SWAP' : 'SEAT_IDENTITY_CHANGED',
      swapped ? 'After-build seat order is the reverse of creator seat order.'
        : 'After-build public labels differ from creator labels by seat position.'
    );
  }
  return { valid: true, creator: before, afterBuild: after };
}

module.exports = { SeatCaptureError, captureSeatLabels, validateSeatSnapshots };
