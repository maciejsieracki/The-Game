'use strict';
/**
 * diplo-shared-war-proposal-test.cjs -- R-WEB-DIPLO-AI-ALLIANCES-STAGE1-SHARED-ENEMY-Q1, etap ALLY1A.
 * Testy na PRAWDZIWYM module gra/src/game/diplomacy-shared-war-proposal.ts (esbuild, bez zmian w pliku).
 *
 *   node tools/diplo-shared-war-proposal-test.cjs   # exit 0 = zielone
 */
const path = require('path');
const GRA_ROOT = path.resolve(__dirname, '..');
const esbuild = require(path.resolve(GRA_ROOT, 'node_modules', 'esbuild'));
const SRC = path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy-shared-war-proposal.ts');

const built = esbuild.buildSync({ entryPoints: [SRC], bundle: true, write: false, format: 'cjs', platform: 'node' });
const m = { exports: {} };
new Function('module', 'exports', built.outputFiles[0].text)(m, m.exports);
const M = m.exports;

let fails = 0;
function check(name, cond) {
  if (cond) console.log('  ok  ' + name);
  else { fails++; console.log('  FAIL ' + name); }
}

const base = {
  aAtWarWithX: true, bAtWarWithX: false, bAtWarWithA: false, xIsBarbarian: false, xIsB: false,
  bXBlockingPact: false, turn: 80, eraForcedWar: false, bIsAiInStoneAge: false, bActiveWarCount: 0,
};
const ok = (over) => M.evaluateSharedWarAcceptance({ ...base, ...over });

console.log('(W1) warunki wstępne');
check('A nie w wojnie z X -> brak', M.canProposeSharedWar({ ...base, aAtWarWithX: false }) === 'brak_wojny_A_z_X');
check('X barbarzyńca -> odrzucone (osobny mechanizm)', M.canProposeSharedWar({ ...base, xIsBarbarian: true }) === 'cel_barbarzyniec');
check('X = B -> odrzucone', M.canProposeSharedWar({ ...base, xIsB: true }) === 'cel_to_B');
check('A w wojnie z X, X nie barbarzyńca -> ok', M.canProposeSharedWar(base) === 'ok');

console.log('(W2) akceptacja (Q117=A: prawie zawsze)');
check('zwykły przypadek -> akceptacja', ok({}) === 'ok');
check('B już w wojnie z X -> odmowa', ok({ bAtWarWithX: true }) === 'B_w_wojnie_z_X');
check('B w wojnie z A -> odmowa', ok({ bAtWarWithA: true }) === 'B_w_wojnie_z_A');
check('blokada pokoju/NAP B-X -> odmowa', ok({ bXBlockingPact: true }) === 'blokada_pokoju_B_X');
check('R1: tura 39 wojna zwykła -> odmowa', ok({ turn: 39 }) === 'r1_tura');
check('R1: tura 40 -> akceptacja', ok({ turn: 40 }) === 'ok');
check('R1: wojna epoki omija R1 (tura 10)', ok({ turn: 10, eraForcedWar: true }) === 'ok');
check('R2: AI w Kamieniu z 1 wojną -> odmowa', ok({ bIsAiInStoneAge: true, bActiveWarCount: 1, turn: 50 }) === 'r2_kamien_limit');
check('R2: AI w Kamieniu bez wojen -> akceptacja', ok({ bIsAiInStoneAge: true, bActiveWarCount: 0, turn: 50 }) === 'ok');
check('R2 nie dotyczy Brązu (bez limitu)', ok({ bIsAiInStoneAge: false, bActiveWarCount: 3, turn: 50 }) === 'ok');

console.log('(W3) skutek: Zaufanie +90 raz na epizod, clamp 0-100');
check('parametry czytane z gra/data/diplomacy.json (zaufanie 90, R1 40, R2 1)',
  M.SHARED_WAR_PARAMS.wspolnaWojnaZaufanie === 90 && M.SHARED_WAR_PARAMS.r1MinTura === 40 && M.SHARED_WAR_PARAMS.r2KamienMaxWojen === 1);
const g1 = M.grantSharedWarTrust(10, { granted: [] }, 1, 2, 3, 80);
check('+90 po pierwszej akceptacji (10 -> 100 po clampie)', g1.trust === 100 && g1.granted === true);
const g1b = M.grantSharedWarTrust(50, { granted: [] }, 1, 2, 3, 80);
check('clamp realny: 50 + 90 = 140 -> 100 (mutacja bez clampa da 140)', g1b.trust === 100);
const g1c = M.grantSharedWarTrust(5, { granted: [] }, 1, 2, 3, 80);
check('bez clampa: 5 + 90 = 95 (nie zaniża)', g1c.trust === 95);
const g3 = M.grantSharedWarTrust(0, { granted: [] }, 1, 2, 3, 80);
check('start 0 -> 90', g3.trust === 90);
const g4 = M.grantSharedWarTrust(g3.trust, g3.episodes, 2, 1, 3, 80);
check('ta sama para (odwrotna kolejność) w tym samym epizodzie -> brak podwójnej premii', g4.granted === false && g4.trust === 90);
const g5 = M.grantSharedWarTrust(90, g3.episodes, 1, 2, 4, 80);
check('inny cel X = nowy epizod -> premia znów', g5.granted === true);
const g6 = M.grantSharedWarTrust(g3.trust, g3.episodes, 1, 2, 3, 95);
check('ta sama para+X po zakończeniu wojny (nowa tura startu) -> NOWY epizod, premia znów', g6.granted === true);

console.log('(W3b) zapis/wczytanie epizodów (save: pole sharedWarGranted)');
M.importSharedWarEpisodes(undefined);
check('import brak pola = stan pusty (stare zapisy)', M.exportSharedWarEpisodes().length === 0);
const first = M.grantSharedWarTrust(0, M.getSharedWarEpisodeState(), 1, 2, 3, 80);
M.importSharedWarEpisodes(JSON.parse(JSON.stringify(first.episodes.granted)));
check('round-trip zapisu zachowuje epizod -> brak premii po wczytaniu', M.grantSharedWarTrust(0, M.getSharedWarEpisodeState(), 2, 1, 3, 80).granted === false);
M.importSharedWarEpisodes([]);
M.importSharedWarEpisodes('zly format');
check('zły format = pusty stan (bez wyjątku)', M.exportSharedWarEpisodes().length === 0);

console.log('(W4) rdzeń sojuszu po wspólnej wojnie (Q118=A)');
check('Zaufanie 90, wojna wspólna, Relacja 0 -> rdzeń spełniony', M.allianceCoreMetDuringSharedWar(90, 90, true, 0, 130) === true);
check('Zaufanie 89 -> nadal nie', M.allianceCoreMetDuringSharedWar(89, 90, true, 200, 130) === false);
check('bez wspólnej wojny Relacja 129 -> nie', M.allianceCoreMetDuringSharedWar(90, 90, false, 129, 130) === false);
check('bez wspólnej wojny Relacja 130 -> tak', M.allianceCoreMetDuringSharedWar(90, 90, false, 130, 130) === true);

console.log(fails === 0 ? 'WSZYSTKO ZIELONE' : `PORAŻKA: ${fails}`);
process.exit(fails === 0 ? 0 : 1);
