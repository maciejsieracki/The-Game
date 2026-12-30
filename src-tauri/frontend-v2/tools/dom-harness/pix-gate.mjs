/**
 * pix-gate.mjs — switch for the PNG (PIX) comparisons of the repin harnesses (R-CLAUDE-D5-HARNESS-REPIN-CI-20261230).
 *
 * Default: PIX is gated like every other check (web and port PNG bytes must be equal, or match the baseline).
 * `--pix-report-only <powód>`: PIX differences are printed and reported with the given reason, but they do not fail
 * the run. DOM, vector (VEC), error (ERR) and coverage (COVER) checks stay gated.
 *
 * Why the switch exists: PNG bytes depend on the browser build and on the system fonts. On the CI runner the browser is
 * Playwright's Chromium on Ubuntu, on the dev box it is google-chrome; a web/port pair that is byte-identical on the dev
 * box differed on CI (run 52827421726, ui3b) with no code change, so the byte comparison is not portable. The reason is
 * mandatory: a report-only run without a written reason is a usage error.
 * Pure functions: no I/O.
 */

export const PIX_REPORT_ONLY_FLAG = '--pix-report-only';

/**
 * @param {string[]} argv harness arguments (process.argv.slice(2))
 * @returns {{reportOnly: boolean, reason: string | null}}
 * @throws {Error} the flag is given without a non-empty reason
 */
export function pixGate(argv) {
  const i = argv.indexOf(PIX_REPORT_ONLY_FLAG);
  if (i < 0) return { reportOnly: false, reason: null };
  const reason = argv[i + 1];
  if (typeof reason !== 'string' || reason.trim() === '' || reason.startsWith('--')) {
    throw new Error(`${PIX_REPORT_ONLY_FLAG} wymaga powodu (niepustego tekstu zaraz po fladze)`);
  }
  return { reportOnly: true, reason: reason.trim() };
}
