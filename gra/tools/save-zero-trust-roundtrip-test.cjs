'use strict';
/**
 * save-zero-trust-roundtrip-test.cjs — R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1 (r3, regresja stała).
 * Licznik zerowego zaufania AI (diplomacy-zero-trust.ts) jest zapisywany w meta.zeroTrustCounters
 * i odtwarzany przy wczytaniu. Funkcje zapisu/odtworzenia żyją w main.ts (nieeksportowane, wewnątrz boot),
 * więc test WYCINA ich źródło z MAIN_TS, transpiluje esbuildem i uruchamia na prawdziwym module
 * diplomacy-zero-trust (bez kopii logiki). Test:
 *  (A) zapis: format [ai, partner, licznik], kolejność jak w pętli main.ts, tylko pary > 0;
 *  (B) zapis przy wyłączonej fladze zwraca pusto;
 *  (C) round-trip przez JSON (jak plik zapisu): zapis -> reset -> odtworzenie = te same liczniki;
 *  (D) stary zapis (brak pola) wczytuje się z licznikiem 0 i czyści stan sprzed wczytania;
 *  (E) walidacja wierszy: zły typ, zła długość, n < 1, n > 10000, niecałkowity — odrzucane;
 *  (F) kontrola: zaufanie > 0 zeruje odtworzony licznik;
 *  (G) okablowanie w main.ts (zapis warunkowy, wywołanie restore w restoreGameFromSave).
 * Uwaga: test NIE dowodzi zachowania całej gry; dowód żywy (egipt s4242 T25) jest w raporcie operatora.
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

const MAIN = process.env.MAIN_TS || path.resolve(ROOT, 'src', 'main.ts');
const src = fs.readFileSync(MAIN, 'utf8');

/** Wycina z main.ts pełne źródło funkcji `name` (dopasowanie nawiasów klamrowych). */
function wytnijFunkcje(text, name) {
  const m = new RegExp('function ' + name + '\\(').exec(text);
  if (!m) throw new Error('brak funkcji ' + name + ' w main.ts');
  const start = text.indexOf('{', m.index);
  let depth = 0;
  for (let j = start; j < text.length; j++) {
    if (text[j] === '{') depth++;
    else if (text[j] === '}') {
      depth--;
      if (depth === 0) return text.slice(m.index, j + 1);
    }
  }
  throw new Error('niedomknięta funkcja ' + name);
}

const FN_ZAPIS = wytnijFunkcje(src, 'zeroTrustCountersForSave');
const FN_ODTW = wytnijFunkcje(src, 'restoreZeroTrustCountersFromSave');
const OWNERS = [4, 7];
const ME_ID = 1;
const opakowanie =
  'export function __make(isZeroTrustEnabled, zeroTrustOwners, ME, zeroTrustCount, zeroTrustAdvancePair, resetZeroTrustSession) {\n' +
  FN_ZAPIS + '\n' + FN_ODTW + '\n' +
  'return { zeroTrustCountersForSave, restoreZeroTrustCountersFromSave };\n}\n';
const przetlumaczone = esbuild.transformSync(opakowanie, { loader: 'ts', format: 'cjs' }).code;
const modul = { exports: {} };
new Function('module', 'exports', przetlumaczone)(modul, modul.exports);
const fabryka = modul.exports.__make;

const kod = fabryka(
  () => M.isZeroTrustEnabled(),
  () => OWNERS.slice(),
  () => ME_ID,
  (a, p) => M.zeroTrustCount(a, p),
  (a, p, z) => M.zeroTrustAdvancePair(a, p, z),
  () => M.resetZeroTrustSession()
);
const zapiszZT = kod.zeroTrustCountersForSave;
const odtworzZT = kod.restoreZeroTrustCountersFromSave;

let pass = 0;
let fail = 0;
function check(name, ok, extra) {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); }
}
const rowna = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const licznik = (ai, p) => M.zeroTrustCount(ai, p);

M.setZeroTrustEnabledForTest(true);

// Stan wyjściowy: AI 4 -> gracz 1 (1 tura), AI 4 -> AI 7 (3 tury), AI 7 -> AI 4 zerowany.
M.resetZeroTrustSession();
M.zeroTrustAdvancePair(4, 7, 0);
M.zeroTrustAdvancePair(4, 7, 0);
M.zeroTrustAdvancePair(4, 7, 0);
M.zeroTrustAdvancePair(4, 1, 0);
M.zeroTrustAdvancePair(7, 4, 0);
M.zeroTrustAdvancePair(7, 4, 5);

// (A) Format i kolejność zapisu (pętla: ai z listy, partner = [ME, ...ai]).
const zapisA = zapiszZT();
check('(A) zapis: tylko pary > 0, format [ai, partner, licznik], kolejność jak w main.ts',
  rowna(zapisA, [[4, 1, 1], [4, 7, 3]]), zapisA);

// (B) Flaga OFF -> zapis pusty (licznik w pamięci nadal > 0).
M.setZeroTrustEnabledForTest(false);
check('(B) flaga OFF: zapis = [] mimo licznika > 0', rowna(zapiszZT(), []) && licznik(4, 7) === 3);
M.setZeroTrustEnabledForTest(true);

// (C) Round-trip przez JSON (jak plik zapisu).
const plik = JSON.parse(JSON.stringify({ zeroTrustCounters: zapisA }));
M.resetZeroTrustSession();
check('(C) po resecie licznik = 0', licznik(4, 7) === 0 && licznik(4, 1) === 0);
odtworzZT(plik.zeroTrustCounters);
check('(C) round-trip: odtworzone liczniki = przed zapisem',
  licznik(4, 1) === 1 && licznik(4, 7) === 3 && licznik(7, 4) === 0 && licznik(7, 1) === 0 && rowna(zapiszZT(), zapisA),
  [licznik(4, 1), licznik(4, 7), zapiszZT()]);

// (D) Stary zapis (brak pola): czyści stan sprzed wczytania, licznik 0.
M.resetZeroTrustSession();
M.zeroTrustAdvancePair(4, 7, 0);
M.zeroTrustAdvancePair(4, 7, 0);
odtworzZT(undefined);
check('(D) stary zapis bez pola: licznik = 0 i stan sprzed wczytania wyczyszczony',
  licznik(4, 7) === 0 && rowna(zapiszZT(), []));

// (E) Walidacja wierszy.
M.resetZeroTrustSession();
odtworzZT([[4, 7, 3, 9], [4, 1], ['4', 1, 1], [4, 1, 10001], [4, 1.5, 1], [4, 1, 0], [4, 1, -2], [4, 7, 2]]);
check('(E) zły wiersz odrzucony, tylko poprawny [4,7,2] zastosowany',
  licznik(4, 7) === 2 && licznik(4, 1) === 0 && licznik(7, 1) === 0,
  [licznik(4, 7), licznik(4, 1)]);

// (F) Kontrola: zaufanie > 0 zeruje odtworzony licznik.
M.resetZeroTrustSession();
odtworzZT([[4, 7, 3]]);
M.zeroTrustAdvancePair(4, 7, 9);
check('(F) zaufanie > 0 zeruje odtworzony licznik', licznik(4, 7) === 0);

// (G) Okablowanie w main.ts.
check('(G) zapis: meta.zeroTrustCounters dopisywany warunkowo (> 0)',
  /\.\.\.\(zeroTrustCountersForSave\(\)\.length > 0 \? \{ zeroTrustCounters: zeroTrustCountersForSave\(\) \} : \{\}\)/.test(src));
check('(G) odtworzenie: restoreZeroTrustCountersFromSave wołane z meta.zeroTrustCounters w restoreGameFromSave',
  /restoreZeroTrustCountersFromSave\(\(saved\.meta as \{ zeroTrustCounters\?: unknown \} \| undefined\)\?\.zeroTrustCounters\);/.test(src));
check('(G) odtworzenie używa zeroTrustAdvancePair (ten sam mechanizm co test)',
  /for \(let i = 0; i < n; i\+\+\) zeroTrustAdvancePair\(ai, partner, 0\);/.test(src));
check('(G) zeroTrustAdvancePair importowany z jednej linii (bez duplikatu)',
  (src.match(/from '\.\/game\/diplomacy-zero-trust';/g) || []).length === 1);

M.setZeroTrustEnabledForTest(null);
console.log('');
console.log('save-zero-trust-roundtrip: PASS=' + pass + ' FAIL=' + fail);
process.exit(fail === 0 ? 0 : 1);
