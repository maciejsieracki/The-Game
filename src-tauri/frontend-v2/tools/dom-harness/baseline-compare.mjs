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
 * @returns {{unexpected: Array<object>, stale: Array<object>, matched: number}}
 */
export function reconcileBaseline(observed, baseline, ranScenarios) {
  const entries = baseline && Array.isArray(baseline.entries) ? baseline.entries : [];
  const baseKeys = new Set(entries.map(recKey));
  const obsKeys = new Set(observed.map(recKey));
  const unexpected = observed.filter((r) => !baseKeys.has(recKey(r)));
  const stale = entries.filter((e) => ranScenarios.has(e.scenario) && !obsKeys.has(recKey(e)));
  return { unexpected, stale, matched: observed.length - unexpected.length };
}
