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

function load(srcOverride) {
  const os = require('os');
  const tmpDir = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'ally1d-'));
  // Plik tymczasowy obok źródła nie jest tworzony: bundlujemy z kopii w katalogu skryptu.
  const tmpFile = path.resolve(GRA_ROOT, 'src', 'game', '.ally1d-tmp-' + process.pid + '.ts');
  try {
    const code = srcOverride !== undefined ? srcOverride : fs.readFileSync(SRC, 'utf8');
    fs.writeFileSync(tmpFile, code);
    const out = esbuild.buildSync({
      entryPoints: [tmpFile], bundle: true, format: 'cjs', platform: 'node', write: false,
      loader: { '.json': 'json' },
    });
    const m = { exports: {} };
    new Function('module', 'exports', 'require', out.outputFiles[0].text)(m, m.exports, require);
    return m.exports;
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (e) { /* ignore */ }
    try { fs.rmdirSync(tmpDir); } catch (e) { /* ignore */ }
  }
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
];
for (const [name, mutated] of mutants) {
  if (mutated === src) { fails++; console.log('FAIL ' + name + ' :: mutant not applied'); continue; }
  const MM = load(mutated);
  const PP = MM.SHARED_ENEMY_RELIEF_PARAMS;
  const detected =
    MM.sharedEnemyRelief(10000).zaufanie !== PP.ulgaZaufanieSufit ||
    MM.reliefThresholds(0, 0, MM.sharedEnemyRelief(10000)).zaufanie !== 0 ||
    MM.findCommonEnemyAtWar(0, 1, [0, 1, 2], atWar, (x) => x !== 2) !== null;
  check(name + ' wykryty', detected);
}

if (fails > 0) { console.log('FAILS: ' + fails); process.exit(1); }
console.log('ALL GREEN');
