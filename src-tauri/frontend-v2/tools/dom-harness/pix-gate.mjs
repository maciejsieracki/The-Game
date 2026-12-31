/**
 * pix-gate.mjs — switch for the PNG (PIX) comparisons of the repin harnesses (R-CLAUDE-D5-HARNESS-REPIN-CI-20261230).
 *
 * Default: PIX is gated like every other check (web and port PNG bytes must be equal, or match the baseline).
 * `--pix-report-only <powód>`: PIX differences are printed and reported with the given reason, but they do not fail
 * the run. DOM, vector (VEC), error (ERR) and coverage (COVER) checks stay gated.
 *
 * Why the switch exists (hypothesis, cause not established): on CI run 52827421726 (ui3b) 10 PNG pairs differed on the
 * runner while DOM and VEC matched. Measured: the same pin scenes give different web PNG bytes on the runner (Chrome for
 * Testing 153.0.8010.12) and locally (HeadlessChrome 159.0.0.0). The suspected cause is the system
 * fonts or the rendering stack of the runner; this is not verified. Round 3 refuted the browser build alone: local Chrome for
 * Testing 153.0.8010.12 gives the same web PNG bytes as local HeadlessChrome 159.0.0.0, not the runner's bytes.
 * The reason is mandatory: a report-only run without a written reason is a usage error.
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
    throw new Error(`${PIX_REPORT_ONLY_FLAG} requires a non-empty reason right after the flag`);
  }
  return { reportOnly: true, reason: reason.trim() };
}
