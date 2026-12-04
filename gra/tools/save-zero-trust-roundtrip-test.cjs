'use strict';
/**
 * save-zero-trust-roundtrip-test.cjs — R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1 (r3, regresja stała).
 * Licznik zerowego zaufania AI (diplomacy-zero-trust.ts) jest zapisywany w meta.zeroTrustCounters
 * i odtwarzany przy wczytaniu (restoreZeroTrustCountersFromSave w main.ts). Test:
 *  (1) na prawdziwych funkcjach modułu (esbuild): zapis listy [ai, partner, licznik] + reset + odtworzenie
 *      przez zeroTrustAdvancePair daje te same liczniki co przed zapisem (ten sam mechanizm co w main.ts);
 *  (2) licznik > 0 zeruje się po zaufaniu > 0 (kontrola, że odtwarzanie nie jest no-opem);
 *  (3) połączenie w main.ts (zapis tylko gdy > 0, odtworzenie w restoreGameFromSave) jest obecne w źródle.
 * Uwaga: walidator wiersza żyje w main.ts (nieeksportowany); test (3) pilnuje okablowania, a dowód
 * zachowania gry to test żywy egipt s4242 T25 (evidence-r3).
 * Run: node tools/save-zero-trust-roundtrip-test.cjs   (MAIN_TS=/ścieżka opcjonalnie: mutacja)
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ROOT = path.resolve(__dirname, '..');
const ENTRY = path.resolve(ROOT, 'src', '.dip-zt-roundtrip-entry.ts');
const BUNDLE = path.resolve(__dirname, '.dip-zt-roundtrip-bundle.cjs');

fs.writeFileSync(ENTRY, "export * from './game/diplomacy-zero-trust';\n");
try {
  esbuild.buildSync({ entryPoints: [ENTRY], bundle: true, format: 'cjs', platform: 'node', outfile: BUNDLE, logLevel: 'silent' });
} finally {
  try { fs.unlinkSync(ENTRY); } catch (_) { /* ignore */ }
}
const M = require(BUNDLE);

let pass = 0;
let fail = 0;
function check(name, ok, extra) {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); }
}

// Flaga musi być włączona dla samego licznika (advance działa niezależnie, ale ustawiamy jawnie).
M.setZeroTrustEnabledForTest(true);

// (1) Zapis -> reset -> odtworzenie daje te same liczniki.
M.resetZeroTrustSession();
M.zeroTrustAdvancePair(4, 7, 0);
M.zeroTrustAdvancePair(4, 7, 0);
M.zeroTrustAdvancePair(4, 7, 0);
M.zeroTrustAdvancePair(4, 1, 0);
M.zeroTrustAdvancePair(7, 4, 5); // zaufanie > 0 -> 0, nie trafia do zapisu
const pary = [[4, 7], [4, 1], [7, 4], [7, 1]];
const zapis = [];
for (const [ai, p] of pary) {
  const n = M.zeroTrustCount(ai, p);
  if (n > 0) zapis.push([ai, p, n]);
}
check('zapis zawiera pary z licznikiem > 0', JSON.stringify(zapis) === JSON.stringify([[4, 7, 3], [4, 1, 1]]), zapis);

M.resetZeroTrustSession();
check('po resecie licznik = 0', M.zeroTrustCount(4, 7) === 0 && M.zeroTrustCount(4, 1) === 0);

// Odtworzenie identyczne jak restoreZeroTrustCountersFromSave w main.ts (n wywołań advance z zaufaniem 0).
for (const [ai, p, n] of zapis) for (let i = 0; i < n; i++) M.zeroTrustAdvancePair(ai, p, 0);
const po = pary.map(([ai, p]) => M.zeroTrustCount(ai, p));
check('odtworzone liczniki = przed zapisem', JSON.stringify(po) === JSON.stringify([3, 1, 0, 0]), po);

// (2) Kontrola: zaufanie > 0 zeruje odtworzony licznik.
M.zeroTrustAdvancePair(4, 7, 9);
check('zaufanie > 0 zeruje odtworzony licznik', M.zeroTrustCount(4, 7) === 0);

// (3) Okablowanie w main.ts.
const MAIN = process.env.MAIN_TS || path.resolve(ROOT, 'src', 'main.ts');
const src = fs.readFileSync(MAIN, 'utf8');
check('zapis: meta.zeroTrustCounters dopisywany warunkowo (> 0)',
  /\.\.\.\(zeroTrustCountersForSave\(\)\.length > 0 \? \{ zeroTrustCounters: zeroTrustCountersForSave\(\) \} : \{\}\)/.test(src));
check('odtworzenie: restoreZeroTrustCountersFromSave wołane z meta.zeroTrustCounters w restoreGameFromSave',
  /restoreZeroTrustCountersFromSave\(\(saved\.meta as \{ zeroTrustCounters\?: unknown \} \| undefined\)\?\.zeroTrustCounters\);/.test(src));
check('odtworzenie używa zeroTrustAdvancePair (ten sam mechanizm co test 1)',
  /for \(let i = 0; i < n; i\+\+\) zeroTrustAdvancePair\(ai, partner, 0\);/.test(src));
check('zeroTrustAdvancePair importowany z jednej linii (bez duplikatu)',
  (src.match(/from '\.\/game\/diplomacy-zero-trust';/g) || []).length === 1);

console.log('');
console.log('save-zero-trust-roundtrip: PASS=' + pass + ' FAIL=' + fail);
process.exit(fail === 0 ? 0 : 1);
