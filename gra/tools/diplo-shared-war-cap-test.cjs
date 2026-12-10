'use strict';
/**
 * diplo-shared-war-cap-test.cjs — R-WEB-DIPLO-AI-SHARED-WAR-CAP-ONE-EXTRA-Q1 (Q124=C).
 * Komputer z jedną wspólną wojną ('wspolna') nie dołącza do drugiej; flaga limitu OFF = parytet.
 * Run: node tools/diplo-shared-war-cap-test.cjs
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const ENTRY = path.resolve(ROOT, 'src', 'game', 'diplomacy-war-limit.ts');

const src = fs.readFileSync(ENTRY, 'utf8');
const out = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019, esModuleInterop: true },
  fileName: ENTRY,
}).outputText;
const mod = new Module(ENTRY, module);
mod.filename = ENTRY;
mod.paths = Module._nodeModulePaths(path.dirname(ENTRY));
mod._compile(out, ENTRY);
const M = mod.exports;

let pass = 0;
let fail = 0;
function eq(name, got, want) {
  const ok = Object.is(got, want);
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
}

const ON = { limitWojenAktywny: true, maxWojenEpoki: 1, maxWojenNaturalnych: 1 };
const OFF = { limitWojenAktywny: false, maxWojenEpoki: 1, maxWojenNaturalnych: 1 };
M.setWarLimitEnabledForTest(null);

eq('cap constant = 1', M.MAX_WOJEN_WSPOLNYCH_NA_KOMPUTER, 1);
eq('zero wspolnych -> dolacza', M.sharedWarCapAllows(0, ON), true);
eq('jedna wspolna -> nie dolacza do drugiej', M.sharedWarCapAllows(1, ON), false);
eq('dwie wspolne -> nie dolacza', M.sharedWarCapAllows(2, ON), false);
eq('flaga OFF: zero', M.sharedWarCapAllows(0, OFF), true);
eq('flaga OFF: jedna (parytet)', M.sharedWarCapAllows(1, OFF), true);
eq('flaga OFF: dwie (parytet)', M.sharedWarCapAllows(2, OFF), true);
eq('wspolna nadal poza limitem naturalnych', M.warLimitAllows('wspolna', ['naturalna'], ['naturalna'], ON), true);

M.setWarLimitEnabledForTest(null);
console.log(`diplo-shared-war-cap-test: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
