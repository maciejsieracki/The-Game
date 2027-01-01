/**
 * baseline-compare.mjs — exact reconciliation of observed differences with a baseline of known differences
 * (R-CLAUDE-D5-HARNESS-REPIN-CI-20261230, used by run-repin-ui3b.mjs).
 *
 * Key of a record: scenario | kind | part | id (exact match, see the `purpose` field of expected-repin-ui3b-diffs.json).
 *  - observed record with no baseline entry  -> unexpected (NIEOCZEKIWANA), the harness fails;
 *  - baseline entry of an executed scenario with no observed record -> stale (NIEAKTUALNY-WPIS), the harness fails;
 *  - baseline entry of a scenario that did not run -> neither (it cannot be judged).
 * Pure function: no I/O, no browser.
 */

/** @param {{scenario:string, kind:string, part:string, id?:string}} r */
export function recKey(r) {
  return [r.scenario, r.kind, r.part, r.id].join('|');
}

/**
 * @param {Array<object>} observed observed differences of this run
 * @param {{entries: Array<object>}} baseline baseline file content (`{ entries: [] }` = empty baseline)
 * @param {Set<string>} ranScenarios scenario names executed in this run
 * @param {{ignoreKinds?: string[]}} [opts] kinds that are not gated in this run (both observed and baseline records of
 *   these kinds are left out; used for PIX in report-only mode, see pix-gate.mjs)
 * @returns {{unexpected: Array<object>, stale: Array<object>, matched: number}}
 */
export function reconcileBaseline(observed, baseline, ranScenarios, opts = {}) {
  const skip = new Set(opts.ignoreKinds ?? []);
  const entries = (baseline && Array.isArray(baseline.entries) ? baseline.entries : []).filter((e) => !skip.has(e.kind));
  const gated = observed.filter((r) => !skip.has(r.kind));
  const baseKeys = new Set(entries.map(recKey));
  const obsKeys = new Set(gated.map(recKey));
  const unexpected = gated.filter((r) => !baseKeys.has(recKey(r)));
  const stale = entries.filter((e) => ranScenarios.has(e.scenario) && !obsKeys.has(recKey(e)));
  return { unexpected, stale, matched: gated.length - unexpected.length };
}
