'use strict';
// Execute the production open/refresh/direct-render call sites extracted from the TS module.
// DOM creation and the two render endpoints are stubbed; provider selection and call ordering
// come from the production functions themselves.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require(require.resolve('esbuild', { paths: [path.resolve(__dirname, '..')] }));
const src = fs.readFileSync(path.join(__dirname, '../src/ui/empireDetailPanel.ts'), 'utf8');
let pass = 0, fail = 0;
function check(label, ok) { if (ok) { pass++; console.log('PASS ' + label); } else { fail++; console.error('FAIL ' + label); } }
function body(name, next) { const i = src.indexOf(name); if (i < 0) return ''; const j = src.indexOf(next, i + name.length); return j < 0 ? '' : src.slice(i, j); }
const renderBody = body('function renderWithSnapshot(sharedSnap?: EmpireDetailSnap)', 'function renderHeader');
const header = body('function renderHeader(sharedSnap?: EmpireDetailSnap)', '/** Montuje panel');
const show = body('export function showEmpireDetailPanel', 'export function hideEmpireDetailPanel');
const refresh = body('export function refreshEmpireDetailPanel', 'export function isEmpireDetailPanelOpen');
const directRender = body('function render(): void', 'function renderWithSnapshot');
check('body resolves an omitted snapshot through the current provider', /sharedSnap \?\? getSnap\(\)/.test(renderBody));
check('header resolves an omitted snapshot through the current provider', /\(sharedSnap \?\? getSnap\(\)\)\.global/.test(header));

const runtimeSource = `
let open = false, activeSection = null, pendingScrollSection = null;
let resetScrollOnNextRender = false;
let getSnap = null, root = null, backdrop = null;
const calls = [];
function ensureDom() { root = { classList: { add() {}, remove() {} } }; backdrop = { classList: { add() {}, remove() {} } }; }
function renderHeader(snap) { calls.push(['header', snap]); }
function renderWithSnapshot(snap) { calls.push(['body', snap]); }
function pushOverlay() {}
function hideEmpireDetailPanel() {}
${show}\n${refresh}\n${directRender}
globalThis.harness = {
  calls,
  setProvider(fn) { getSnap = fn; },
  setOpen(value) { open = value; },
  showEmpireDetailPanel,
  refreshEmpireDetailPanel,
  render,
};`;
let harness = null;
try {
  const js = esbuild.transformSync(runtimeSource, { loader: 'ts', target: 'es2020', format: 'cjs' }).code;
  const context = vm.createContext({ module: { exports: {} }, exports: {} });
  vm.runInContext(js, context, { timeout: 1000 });
  harness = context.harness;
  check('production open, refresh, and direct render excerpts compile and execute', !!harness);
} catch (error) {
  console.error(error && error.message);
  check('production open, refresh, and direct render excerpts compile and execute', false);
}
if (harness) {
  let calls = 0;
  const provider = () => ({ revision: ++calls });
  harness.setProvider(provider);
  harness.showEmpireDetailPanel();
  check('production open captures exactly one snapshot and shares it with header and body', calls === 1 && harness.calls.length === 2 && harness.calls[0][0] === 'header' && harness.calls[1][0] === 'body' && harness.calls[0][1] === harness.calls[1][1] && harness.calls[0][1].revision === 1);
  harness.calls.length = 0;
  harness.refreshEmpireDetailPanel();
  check('production refresh captures exactly one snapshot and shares it with header and body', calls === 2 && harness.calls.length === 2 && harness.calls[0][0] === 'header' && harness.calls[1][0] === 'body' && harness.calls[0][1] === harness.calls[1][1] && harness.calls[0][1].revision === 2);
  harness.calls.length = 0;
  harness.render();
  check('production direct render omits the shared snapshot argument', harness.calls.length === 1 && harness.calls[0][0] === 'body' && harness.calls[0][1] === undefined);
}
console.log(`${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0;
