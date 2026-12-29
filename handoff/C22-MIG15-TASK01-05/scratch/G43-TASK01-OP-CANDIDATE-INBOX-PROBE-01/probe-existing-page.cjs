'use strict';

const { observeCallerPage } = require('./inputs/offer-page-reader.cjs');

const KEY = 'C22/MIG15/TASK01/G43/OP/CANDIDATE-INBOX-PROBE/01';

function block(code, details = {}) {
  return { key: KEY, verdict: 'BLOCK', code, details };
}

/**
 * Read-only adapter for a caller-supplied, already-open Playwright Page.
 * The caller must pass the trusted page URL, authentic selected inbox row ID,
 * visible turn selector, and requested action. This module never connects to,
 * navigates, clicks, dispatches events in, or reads private globals from a page.
 */
async function probeExistingPage(existingPage, options = {}) {
  if (!existingPage) return block('EXISTING_PAGE_UNAVAILABLE');
  try {
    const result = await observeCallerPage(existingPage, options);
    return { key: KEY, ...result };
  } catch (error) {
    return block('READ_ONLY_PAGE_OBSERVATION_FAILED', {
      reason: error instanceof Error ? error.message : String(error),
    });
  }
}

module.exports = { probeExistingPage };
