'use strict';
/**
 * diplo-shared-war-limit-exempt-test.cjs — R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1 (Q120=A).
 * Wojna wspólna ('wspolna') nie podlega limitowi wojen i nie zajmuje miejsca w limicie
 * wojen 'naturalna'/'epoki'. Zwykłe deklaracje pod limitem bez zmian.
 *
 * Moduł src/game/diplomacy-war-limit.ts ładowany przez kompilator TypeScript (transpileModule),
 * bez esbuild, więc test działa także tam, gdzie brak gra/node_modules/esbuild.
 * Run: node tools/diplo-shared-war-limit-exempt-test.cjs
 *      (poza gra/node_modules: NODE_PATH=<katalog z typescript> node tools/...)
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const ENTRY = path.resolve(ROOT, 'src', 'game', 'diplomacy-war-limit.ts');
const MAIN = path.resolve(ROOT, 'src', 'main.ts');

// Ładowanie modułu: transpilacja do CJS, require względem src/game (dla ../../data/*.json).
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
  const ok = Object.is(got, want) || JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
}

const ON = { limitWojenAktywny: true, maxWojenEpoki: 1, maxWojenNaturalnych: 1 };
const OFF = { limitWojenAktywny: false, maxWojenEpoki: 1, maxWojenNaturalnych: 1 };
M.setWarLimitEnabledForTest(null);

// --- 1. parser typu wojny ---
eq('parse wspolna', M.parseTypWojny('wspolna'), 'wspolna');
eq('parse naturalna', M.parseTypWojny('naturalna'), 'naturalna');
eq('parse epoki', M.parseTypWojny('epoki'), 'epoki');
eq('parse brak pola = naturalna', M.parseTypWojny(undefined), 'naturalna');
eq('parse null = naturalna', M.parseTypWojny(null), 'naturalna');

// --- 2. wojna wspólna nie zajmuje miejsca w limicie naturalnych ---
eq('naturalna dozwolona, gdy atakujący ma tylko wspólne',
  M.warLimitAllows('naturalna', ['wspolna', 'wspolna'], [], ON), true);
eq('naturalna dozwolona, gdy obrońca ma tylko wspólne',
  M.warLimitAllows('naturalna', [], ['wspolna'], ON), true);
eq('epoki dozwolona, gdy atakujący ma tylko wspólne',
  M.warLimitAllows('epoki', ['wspolna'], [], ON), true);
eq('countWarsOfType naturalna pomija wspolna',
  M.countWarsOfType(['wspolna', 'naturalna', 'wspolna'], 'naturalna'), 1);

// --- 3. zwykłe deklaracje pod limitem bez zmian ---
eq('naturalna zablokowana przy 1 naturalnej (atakujący)',
  M.warLimitAllows('naturalna', ['naturalna'], [], ON), false);
eq('naturalna zablokowana przy 1 naturalnej (obrońca)',
  M.warLimitAllows('naturalna', [], ['naturalna'], ON), false);
eq('naturalna dozwolona przy 1 wspolnej + 0 naturalnych',
  M.warLimitAllows('naturalna', ['wspolna'], ['wspolna'], ON), true);
eq('naturalna zablokowana przy 1 wspolnej + 1 naturalnej',
  M.warLimitAllows('naturalna', ['wspolna', 'naturalna'], [], ON), false);
eq('epoki zablokowana przy 1 epoce',
  M.warLimitAllows('epoki', ['epoki'], [], ON), false);
eq('flaga OFF = zawsze true (parytet)',
  M.warLimitAllows('naturalna', ['naturalna'], ['naturalna'], OFF), true);

// --- 4. przyłączenie do wspólnej wojny nie podlega limitowi (obie strony) ---
eq('wspolna dozwolona przy naturalnych po obu stronach',
  M.warLimitAllows('wspolna', ['naturalna'], ['naturalna', 'epoki'], ON), true);
eq('wspolna dozwolona przy 1 wspolnej po stronie atakującego',
  M.warLimitAllows('wspolna', ['wspolna'], ['wspolna'], ON), true);

// --- 5. zapis: typ wspolna przeżywa serializację meta pary (main.ts: JSON.parse(JSON.stringify(m))) ---
const meta0 = {};
const tagged = M.withWarTyp(meta0, 'wspolna');
const roundtrip = JSON.parse(JSON.stringify(tagged));
eq('meta roundtrip zachowuje wspolna', M.getWarTypFromMeta(roundtrip), 'wspolna');
eq('meta bez tagu = naturalna', M.getWarTypFromMeta({}), 'naturalna');

// --- 6. collectWarTypes: para wspólna nie wchodzi do liczby wojen naturalnych ---
const rows = [
  { otherId: 2, atWar: true, isBarbarian: false, excluded: false, meta: tagged },
  { otherId: 3, atWar: true, isBarbarian: false, excluded: false, meta: { typWojny: 'naturalna' } },
];
const wars = M.collectWarTypes(rows);
eq('collectWarTypes zwraca wspolna i naturalna', wars, ['wspolna', 'naturalna']);
eq('po collectWarTypes 1 naturalna', M.countWarsOfType(wars, 'naturalna'), 1);

// --- 7. wiring w main.ts (źródłowo): deklaracja wspólna bez bramki, typ 'wspolna' także dla sojuszników ---
const mainSrc = fs.readFileSync(MAIN, 'utf8');
const startIdx = mainSrc.indexOf('function declareSharedWarOnX(');
const endIdx = startIdx < 0 ? -1 : mainSrc.indexOf('\n    }\n', startIdx);
const body = startIdx < 0 || endIdx < 0 ? '' : mainSrc.slice(startIdx, endIdx);
eq('declareSharedWarOnX istnieje', body.length > 0, true);
eq('declareSharedWarOnX bez bramki limitu', body.includes('warLimitAllowsDeclaration'), false);
eq('declareSharedWarOnX: sojusznicy zostaja przy typie domyslnym (naturalna, jak w bazie)', body.includes('applyAllianceObligationsOnWar(b, x);'), true);
eq('declareSharedWarOnX: brak typu wspolna dla sojusznikow', body.includes("applyAllianceObligationsOnWar(b, x, 'wspolna')"), false);
eq('declareSharedWarOnX: para tagowana wspolna', body.includes("withWarTyp(getDiploPairMeta(b, x), 'wspolna')"), true);

console.log(`diplo-shared-war-limit-exempt-test: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
