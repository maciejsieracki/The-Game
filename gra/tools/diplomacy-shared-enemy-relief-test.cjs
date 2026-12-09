'use strict';
/**
 * diplomacy-shared-enemy-relief-test.cjs -- ALLY1D krok 1 (gra/src/game/diplomacy-shared-enemy-relief.ts).
 * Testy na PRAWDZIWYM module (esbuild), bez regexów na źródle:
 *  (R1) wspólny wróg: gracz/AI w wojnie z X, Y też w wojnie z X -> X znaleziony; bez wspólnej wojny -> null;
 *  (R2) barbarzyńca/rebeliant (isEligibleEnemy=false) -> brak wspólnego wroga;
 *  (R3) X = jedna ze stron pary -> ignorowany;
 *  (R4) ulga rośnie liniowo z turami i jest ucięta sufitem; 0 tur = 0;
 *  (R5) progi po uldze nigdy nie spadają poniżej minimum > 0 (Zaufanie i Relacja dodatnie);
 *  (R6) ulga nie podnosi progu, który już jest niższy niż minimum;
 *  (R7) licznik tur: start zachowany przy kolejnej turze, nowa wojna dostaje bieżącą turę,
 *       zakończona wojna znika (ulga znika); klucz para-niezależny od kolejności a/b;
 *  (R8) para AI↔AI (a,b bez gracza) działa tak samo.
 * Mutanty (kopia źródła w pamięci): M1 ulga bez sufitu; M2 brak clampu minimum; M3 barbarzyńca liczony.
 *   node tools/diplomacy-shared-enemy-relief-test.cjs   # exit 0 = zielone
 */
const fs = require('fs');
const path = require('path');

const GRA_ROOT = path.resolve(__dirname, '..');
const esbuild = require(path.resolve(GRA_ROOT, 'node_modules', 'esbuild'));
const SRC = path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy-shared-enemy-relief.ts');

// Bundlowanie z pamięci (stdin): bez plików tymczasowych w drzewie źródeł.
function bundle(code) {
  const out = esbuild.buildSync({
    stdin: { contents: code, resolveDir: path.dirname(SRC), sourcefile: 'ally1d-under-test.ts', loader: 'ts' },
    bundle: true, format: 'cjs', platform: 'node', write: false,
    loader: { '.json': 'json' },
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}

function load(srcOverride) {
  return bundle(srcOverride !== undefined ? srcOverride : fs.readFileSync(SRC, 'utf8'));
}

// Prawdziwy moduł dyplomacji (wiring allianceCoreMet) — bundlowany z pliku, bez zapisu.
function loadEntry(file) {
  const out = esbuild.buildSync({
    entryPoints: [file], bundle: true, format: 'cjs', platform: 'node', write: false,
    loader: { '.json': 'json' }, logLevel: 'silent',
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}

let fails = 0;
function check(name, cond, detail) {
  if (cond) console.log('OK   ' + name);
  else { fails++; console.log('FAIL ' + name + (detail ? ' :: ' + detail : '')); }
}

const M = load();
const P = M.SHARED_ENEMY_RELIEF_PARAMS;

// (R1)-(R3)
const war = new Set(['0-2', '1-2', '1-3', '2-0']);
const atWar = (a, b) => war.has(a + '-' + b) || war.has(b + '-' + a);
check('R1 wspólny wróg znaleziony', M.findCommonEnemyAtWar(0, 1, [0, 1, 2, 3], atWar, () => true) === 2);
check('R1 brak wspólnego wroga -> null', M.findCommonEnemyAtWar(0, 3, [0, 1, 2, 3], atWar, () => true) === null);
check('R2 barbarzyńca nie liczy się', M.findCommonEnemyAtWar(0, 1, [0, 1, 2], atWar, (x) => x !== 2) === null);
const warSelf = new Set(['0-1', '1-0']);
check('R3 X = strona pary ignorowany', M.findCommonEnemyAtWar(0, 1, [0, 1], (a, b) => warSelf.has(a + '-' + b), () => true) === null);

// (R4)
check('R4 0 tur = 0 ulgi', M.sharedEnemyRelief(0).zaufanie === 0 && M.sharedEnemyRelief(0).relacja === 0);
const r5 = M.sharedEnemyRelief(5);
check('R4 ulga liniowa', r5.zaufanie === 5 * P.ulgaZaufaniePerTura && r5.relacja === 5 * P.ulgaRelacjaPerTura,
  JSON.stringify(r5));
const rBig = M.sharedEnemyRelief(10000);
check('R4 sufit ulgi', rBig.zaufanie === P.ulgaZaufanieSufit && rBig.relacja === P.ulgaRelacjaSufit, JSON.stringify(rBig));

// (R5) + (R6)
const th = M.reliefThresholds(90, 130, M.sharedEnemyRelief(10000));
check('R5 Zaufanie po uldze > 0', th.zaufanie >= P.minZaufaniePoUldze && th.zaufanie > 0, JSON.stringify(th));
check('R5 Relacja po uldze > 0', th.relacja >= P.minRelacjaPoUldze && th.relacja > 0, JSON.stringify(th));
check('R5 ulga obniża progi', th.zaufanie === 90 - P.ulgaZaufanieSufit && th.relacja === 130 - P.ulgaRelacjaSufit);
const thLow = M.reliefThresholds(0, 0, M.sharedEnemyRelief(10000));
check('R6 ulga nie podnosi progu poniżej minimum', thLow.zaufanie === 0 && thLow.relacja === 0, JSON.stringify(thLow));

// (R7) + (R8)
let tr = M.updateSharedEnemyTracker({}, [M.sharedEnemyKey(1, 0, 2)], 40);
check('R7 nowa wojna dostaje bieżącą turę', tr['0-1-x2'] === 40, JSON.stringify(tr));
tr = M.updateSharedEnemyTracker(tr, [M.sharedEnemyKey(0, 1, 2)], 45);
check('R7 start zachowany', tr['0-1-x2'] === 40, JSON.stringify(tr));
check('R7 tury razem = 5', M.sharedEnemyTurnsTogether(tr['0-1-x2'], 45) === 5);
tr = M.updateSharedEnemyTracker(tr, [], 46);
check('R7 koniec wojny -> ulga znika (wpis usunięty)', Object.keys(tr).length === 0);
const ai = M.updateSharedEnemyTracker({}, [M.sharedEnemyKey(3, 4, 5)], 60);
check('R8 para AI↔AI klucz i start', ai['3-4-x5'] === 60);

// Mutanty (M1-M3): każdy MUSI być wykryty przez któryś z testów powyżej.
const src = fs.readFileSync(SRC, 'utf8');
const mutants = [
  ['M1 ulga bez sufitu', src.replace('Math.min(params.ulgaZaufanieSufit, t * params.ulgaZaufaniePerTura)', 't * params.ulgaZaufaniePerTura')],
  ['M2 brak clampu minimum', src.replace('Math.max(Math.min(baseZaufanie, params.minZaufaniePoUldze), baseZaufanie - relief.zaufanie)', 'baseZaufanie - relief.zaufanie')],
  ['M3 barbarzyńca liczony', src.replace('if (!isEligibleEnemy(x)) continue;', '')],
  // Mutanty wiringu licznika (R9/R10): każdy MUSI zmienić wynik probe().
  ['M4 ulga bez sprawdzenia wojny drugiej strony', src.replace('if (!atWar(a, x) || !atWar(b, x)) continue;', 'if (!atWar(a, x)) continue;')],
  ['M5 tura startu liczona od bieżącej (bez licznika)', src.replace('bestTurns = Math.max(bestTurns, sharedEnemyTurnsTogether(start, currentTurn));', 'bestTurns = Math.max(bestTurns, sharedEnemyTurnsTogether(currentTurn, currentTurn));')],
];
function probeWiring(L) {
  const w = new Set(['0-2', '1-2']);
  const aw = (a, b) => w.has(a + '-' + b) || w.has(b + '-' + a);
  const none = new Set();
  const an = (a, b) => none.has(a + '-' + b) || none.has(b + '-' + a);
  L.resetSharedEnemyWarSince();
  L.tickSharedEnemyWar([0, 1, 2, 3], aw, (x) => x !== 9, 40);
  L.tickSharedEnemyWar([0, 1, 2, 3], aw, (x) => x !== 9, 45);
  const r45 = L.sharedEnemyReliefBetween(0, 1, 45, aw).zaufanie;
  const rOther = L.sharedEnemyReliefBetween(0, 3, 45, aw).zaufanie;
  // Tylko jedna strona nadal w wojnie z X (pokój 1-2): ulga musi zniknąć (zanim tura ją usunie).
  const onlyA = new Set(['0-2']);
  const aOnly = (a, b) => onlyA.has(a + '-' + b) || onlyA.has(b + '-' + a);
  const rOneSide = L.sharedEnemyReliefBetween(0, 1, 45, aOnly).zaufanie;
  L.tickSharedEnemyWar([0, 1, 2, 3], an, (x) => x !== 9, 46);
  const rEnd = L.sharedEnemyReliefBetween(0, 1, 46, an).zaufanie;
  return [r45, rOther, rEnd, rOneSide];
}
const expectWiring = [5 * P.ulgaZaufaniePerTura, 0, 0, 0];
for (const [name, mutated] of mutants) {
  if (mutated === src) { fails++; console.log('FAIL ' + name + ' :: mutant not applied'); continue; }
  const MM = load(mutated);
  const PP = MM.SHARED_ENEMY_RELIEF_PARAMS;
  const detected =
    MM.sharedEnemyRelief(10000).zaufanie !== PP.ulgaZaufanieSufit ||
    MM.reliefThresholds(0, 0, MM.sharedEnemyRelief(10000)).zaufanie !== 0 ||
    MM.findCommonEnemyAtWar(0, 1, [0, 1, 2], atWar, (x) => x !== 2) !== null ||
    JSON.stringify(probeWiring(MM)) !== JSON.stringify(expectWiring);
  check(name + ' wykryty', detected);
}

// (R9) licznik co turę (tickSharedEnemyWar) + ulga wg bieżącej tury (sharedEnemyReliefBetween).
{
  const L = load();
  const w = new Set(['0-2', '1-2']);
  const aw = (a, b) => w.has(a + '-' + b) || w.has(b + '-' + a);
  const eligible = (x) => x !== 9;
  L.resetSharedEnemyWarSince();
  L.tickSharedEnemyWar([0, 1, 2, 3], aw, eligible, 40);
  L.tickSharedEnemyWar([0, 1, 2, 3], aw, eligible, 45);
  const rel45 = L.sharedEnemyReliefBetween(0, 1, 45, aw);
  check('R9 ulga po 5 turach wspólnej wojny', rel45.zaufanie === 5 * P.ulgaZaufaniePerTura, JSON.stringify(rel45));
  check('R9 para bez wspólnego wroga = 0', JSON.stringify(L.sharedEnemyReliefBetween(0, 3, 45, aw)) === JSON.stringify(L.NO_SHARED_ENEMY_RELIEF));
  // (R10) koniec wspólnej wojny -> ulga znika już w następnej turze.
  const w2 = new Set();
  L.tickSharedEnemyWar([0, 1, 2, 3], (a, b) => w2.has(a + '-' + b), eligible, 46);
  check('R10 koniec wojny -> zero ulgi', L.sharedEnemyReliefBetween(0, 1, 46, (a, b) => w2.has(a + '-' + b)).zaufanie === 0);
  // (R11) zapis/odczyt: stare/zepsute dane = pusty licznik; poprawne przechodzą.
  L.importSharedEnemyWarSince(undefined);
  check('R11 brak pola w zapisie = pusty licznik', Object.keys(L.exportSharedEnemyWarSince()).length === 0);
  L.importSharedEnemyWarSince({ '0-1-x2': 40, 'zle': 'x', '5-6-x7': 'nan' });
  check('R11 zepsute wpisy odrzucone', JSON.stringify(L.exportSharedEnemyWarSince()) === JSON.stringify({ '0-1-x2': 40 }),
    JSON.stringify(L.exportSharedEnemyWarSince()));
  L.importSharedEnemyWarSince({ '0-1-x2': 40 });
  check('R11 round-trip zapisu', L.sharedEnemyReliefBetween(0, 1, 45, aw).zaufanie === 5 * P.ulgaZaufaniePerTura);
}

// (R12) wiring w prawdziwym allianceCoreMet (diplomacy.ts): ulga obniża progi, nie poniżej minimum.
{
  const D = loadEntry(path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy.ts'));
  const rel = { zaufanie: 30, relacja: 0 };
  const none = { zaufanie: 0, relacja: 0 };
  check('R12 bez ulgi: zaufanie 60 nie wystarcza', D.allianceCoreMet(60, 400, 130, undefined, 0, false, none) === false);
  check('R12 z ulga: zaufanie 60 wystarcza przy wysokiej Relacji', D.allianceCoreMet(60, 400, 130, undefined, 0, false, rel) === true);
  check('R12 ulga nie znosi wymogu Zaufania (0)', D.allianceCoreMet(0, 400, 130, undefined, 0, false, { zaufanie: 9999, relacja: 9999 }) === false);
  const minScore = (r) => { for (let s = 0; s <= 400; s++) if (D.allianceCoreMet(90, s, 130, undefined, 0, false, r)) return s; return -1; };
  const sNone = minScore(none);
  const sRel = minScore({ zaufanie: 0, relacja: 30 });
  check('R12 ulga Relacji obniża minimalny wynik', sRel >= 0 && sRel < sNone, 'bez=' + sNone + ' z=' + sRel);
  check('R12 brak ulgi = zachowanie bazowe (sharedWar=false)', D.allianceCoreMet(90, 400, 130, undefined, 0, false) === true);
}

// (R13) walidacja parametrów z JSON: wartości nieujemne, minima ulgi > 0 (Zaufanie i Relacja dodatnie).
for (const k of ['ulgaZaufaniePerTura', 'ulgaZaufanieSufit', 'ulgaRelacjaPerTura', 'ulgaRelacjaSufit']) {
  check('R13 ' + k + ' >= 0', typeof P[k] === 'number' && P[k] >= 0, String(P[k]));
}
check('R13 minZaufaniePoUldze > 0', P.minZaufaniePoUldze > 0);
check('R13 minRelacjaPoUldze > 0', P.minRelacjaPoUldze > 0);

if (fails > 0) { console.log('FAILS: ' + fails); process.exit(1); }
console.log('ALL GREEN');
