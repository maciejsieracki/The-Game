'use strict';
/**
 * diplo-shared-war-engine-test.cjs -- R-WEB-DIPLO-AI-ALLIANCES-STAGE1 ALLY1A (runda 2: wpięcie w silnik).
 *
 * Testuje PRAWDZIWY moduł gra/src/game/diplomacy-shared-war-proposal.ts (esbuild) oraz wiring w main.ts:
 *  (W1) bramki: brak wojny A↔X, cel barbarzyńca, cel = B -> odmowa / niedostępne;
 *  (W2) akceptacja (Q117=A): B odmawia tylko przy twardych przeszkodach (wojna z A, wojna z X, pakt z X,
 *       R1 tura < 40 poza epoką, R2 Kamień z 1 wojną); epoka wymuszona omija R1;
 *  (W3) +90 Zaufania raz na epizod (clamp 0-100), drugi raz w tym samym epizodzie = 0, nowy epizod = znów;
 *  (W4) zapis/wczytanie epizodów (exportSharedWarEpisodes/importSharedWarEpisodes), stary zapis bez pola;
 *  (W5) rdzeń sojuszu: Zaufanie >= 90 wymagane nadal; wymóg Relacji zniesiony tylko w aktywnej wspólnej wojnie;
 *  (W6) wiring main.ts: runAiAiSharedWarProposals wołane po pętli AI; declareSharedWarOnX bez
 *       chargeWarDeclarationCredibility (brak kary Wiarygodności) i z bezKary; grantSharedWarTrust użyte;
 *  Mutanty (kopia źródła w pamięci, plik na dysku NIE zmieniany) -- każdy MUSI czerwienić test:
 *  M1 brak clamp 0-100; M2 brak idempotencji epizodu; M3 R1 wyłączone; M4 bXBlockingPact ignorowany.
 *
 *   node tools/diplo-shared-war-engine-test.cjs   # exit 0 = wszystko zielone i mutanty wykryte
 */
const fs = require('fs');
const path = require('path');

const GRA_ROOT = path.resolve(__dirname, '..');
const esbuild = require(path.resolve(GRA_ROOT, 'node_modules', 'esbuild'));
const MOD_FILE = path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy-shared-war-proposal.ts');
const MAIN_FILE = path.resolve(GRA_ROOT, 'src', 'main.ts');
const MOD_SRC = fs.readFileSync(MOD_FILE, 'utf8');
const MAIN_SRC = fs.readFileSync(MAIN_FILE, 'utf8');

function loadModule(src) {
  const tmp = path.resolve(GRA_ROOT, 'src', 'game', '__shared_war_probe.ts');
  // Bundle z jawnego źródła (stdin), żeby import JSON działał względem katalogu modułu.
  const out = esbuild.buildSync({
    stdin: { contents: src, resolveDir: path.dirname(MOD_FILE), sourcefile: tmp, loader: 'ts' },
    bundle: true, format: 'cjs', platform: 'node', write: false,
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}

let failures = 0;
let passes = 0;
function check(name, cond, detail) {
  if (cond) passes++;
  else { failures++; console.log('FAIL ' + name + (detail !== undefined ? ' :: ' + JSON.stringify(detail) : '')); }
}

const M = loadModule(MOD_SRC);
const base = {
  aAtWarWithX: true, bAtWarWithX: false, bAtWarWithA: false, xIsBarbarian: false, xIsB: false,
  bXBlockingPact: false, turn: 60, eraForcedWar: false, bIsAiInStoneAge: false, bActiveWarCount: 0,
};
const ctx = (o) => Object.assign({}, base, o);

// (W1) bramki wstępne
check('W1a brak wojny A z X', M.canProposeSharedWar(ctx({ aAtWarWithX: false })) === 'brak_wojny_A_z_X');
check('W1b cel barbarzyńca', M.canProposeSharedWar(ctx({ xIsBarbarian: true })) === 'cel_barbarzyniec');
check('W1c cel = B', M.canProposeSharedWar(ctx({ xIsB: true })) === 'cel_to_B');
check('W1d poprawny warunek wstępny', M.canProposeSharedWar(ctx({})) === 'ok');

// (W2) akceptacja
check('W2a akceptacja zwykła', M.evaluateSharedWarAcceptance(ctx({})) === 'ok');
check('W2b B już w wojnie z X', M.evaluateSharedWarAcceptance(ctx({ bAtWarWithX: true })) === 'B_w_wojnie_z_X');
check('W2c B w wojnie z A', M.evaluateSharedWarAcceptance(ctx({ bAtWarWithA: true })) === 'B_w_wojnie_z_A');
check('W2d pakt B-X blokuje', M.evaluateSharedWarAcceptance(ctx({ bXBlockingPact: true })) === 'blokada_pokoju_B_X');
check('W2e R1 tura 39', M.evaluateSharedWarAcceptance(ctx({ turn: 39 })) === 'r1_tura');
check('W2f R1 tura 40 przepuszcza', M.evaluateSharedWarAcceptance(ctx({ turn: 40 })) === 'ok');
check('W2g epoka wymuszona omija R1', M.evaluateSharedWarAcceptance(ctx({ turn: 10, eraForcedWar: true })) === 'ok');
check('W2h R2 Kamień 1 wojna', M.evaluateSharedWarAcceptance(ctx({ bIsAiInStoneAge: true, bActiveWarCount: 1, turn: 50 })) === 'r2_kamien_limit');
check('W2h2 R2 Kamień cel X z limitem wojen', M.evaluateSharedWarAcceptance(ctx({ xIsAiInStoneAge: true, xActiveWarCount: 1, turn: 50 })) === 'r2_kamien_limit_cel');
check('W2h3 R2 cel poza Kamieniem bez blokady', M.evaluateSharedWarAcceptance(ctx({ xIsAiInStoneAge: false, xActiveWarCount: 3, turn: 50 })) === 'ok');
check('W2i R2 Kamień 0 wojen', M.evaluateSharedWarAcceptance(ctx({ bIsAiInStoneAge: true, bActiveWarCount: 0, turn: 50 })) === 'ok');

// (W3) +90 raz na epizod, clamp
const ep0 = M.getSharedWarEpisodeState();
const g1 = M.grantSharedWarTrust(20, ep0, 1, 2, 3, 60);
check('W3a +90 przy 20 -> 100 (clamp)', g1.trust === 100 && g1.granted === true, g1.trust);
const g0 = M.grantSharedWarTrust(10, ep0, 1, 2, 3, 60);
check('W3b +90 przy 10 -> 100', g0.trust === 100, g0.trust);
const g2 = M.grantSharedWarTrust(g0.trust, g0.episodes, 2, 1, 3, 60);
check('W3c ten sam epizod (para odwrócona) = 0', g2.granted === false && g2.trust === g0.trust, g2);
const g3 = M.grantSharedWarTrust(50, g0.episodes, 1, 2, 3, 80);
check('W3d nowy epizod (inna tura) = znów premia', g3.granted === true && g3.trust === 100, g3);
const g4 = M.grantSharedWarTrust(0, ep0, 1, 2, 4, 60);
check('W3e inny cel X = nowy epizod', g4.granted === true && g4.trust === 90, g4);

// (W4) zapis/wczytanie
M.importSharedWarEpisodes(['1-2-x3-t60']);
check('W4a eksport po imporcie', JSON.stringify(M.exportSharedWarEpisodes()) === JSON.stringify(['1-2-x3-t60']));
M.importSharedWarEpisodes(undefined);
check('W4b brak pola w starym zapisie = pusty stan', M.exportSharedWarEpisodes().length === 0);
M.importSharedWarEpisodes(['ok', 7, null]);
check('W4c zły format odfiltrowany', JSON.stringify(M.exportSharedWarEpisodes()) === JSON.stringify(['ok']));
M.importSharedWarEpisodes([]);

// (W5) rdzeń sojuszu (Q118=A)
check('W5a Zaufanie < 90 -> nie', M.allianceCoreMetDuringSharedWar(89, 90, true, 500, 130) === false);
check('W5b wojna wspólna znosi Relację', M.allianceCoreMetDuringSharedWar(90, 90, true, 0, 130) === true);
check('W5c bez wojny wspólnej wymagana Relacja', M.allianceCoreMetDuringSharedWar(90, 90, false, 0, 130) === false);
check('W5d bez wojny, Relacja spełniona', M.allianceCoreMetDuringSharedWar(90, 90, false, 130, 130) === true);

// (W6) wiring w main.ts
const mainHasRunCall = /runAiAiSharedWarProposals\(\);/.test(MAIN_SRC);
check('W6a wywołanie pętli wspólnej wojny w main.ts', mainHasRunCall);
const declStart = MAIN_SRC.indexOf('function declareSharedWarOnX(');
const declEnd = declStart >= 0 ? MAIN_SRC.indexOf('function runAiAiSharedWarProposals(', declStart) : -1;
const declBody = declStart >= 0 && declEnd > declStart ? MAIN_SRC.slice(declStart, declEnd) : '';
check('W6b declareSharedWarOnX istnieje', declBody.length > 0);
check('W6c brak kary Wiarygodności w deklaracji wspólnej', declBody.length > 0 && !/chargeWarDeclarationCredibility/.test(declBody));
check('W6d zerwanie traktatów bez kary', /breakTreatiesOnWar\(b, x, false, \{ bezKary: true \}\)/.test(declBody));
// Okno = treść funkcji do następnej deklaracji "function" na tym samym poziomie wcięcia (nie stały offset znaków).
const propStart = MAIN_SRC.indexOf('function runAiAiSharedWarProposals(');
const propNext = propStart >= 0 ? MAIN_SRC.indexOf('\n    function ', propStart + 10) : -1;
const propBody = propStart >= 0 ? MAIN_SRC.slice(propStart, propNext > propStart ? propNext : propStart + 8000) : '';
check('W6e premia przez grantSharedWarTrust', propBody.length > 0 && /grantSharedWarTrust\(/.test(propBody));

// Mutanty na kopii źródła (w pamięci)
function mutantFails(label, from, to) {
  if (MOD_SRC.indexOf(from) < 0) { check('MUT ' + label + ' wzorzec istnieje', false); return; }
  const mut = loadModule(MOD_SRC.replace(from, to));
  let red = false;
  try {
    const e0 = mut.getSharedWarEpisodeState();
    const a = mut.grantSharedWarTrust(20, e0, 1, 2, 3, 60);
    const b = mut.grantSharedWarTrust(a.trust, a.episodes, 1, 2, 3, 60);
    const r1 = mut.evaluateSharedWarAcceptance(ctx({ turn: 39 }));
    const pact = mut.evaluateSharedWarAcceptance(ctx({ bXBlockingPact: true }));
    red = a.trust !== 100 || b.granted !== false || r1 !== 'r1_tura' || pact !== 'blokada_pokoju_B_X';
  } catch (e) { red = true; }
  check('MUT ' + label + ' wykryty', red);
}
mutantFails('M1 brak clamp', 'Math.max(0, Math.min(100, trust + SHARED_WAR_PARAMS.wspolnaWojnaZaufanie))', 'trust + SHARED_WAR_PARAMS.wspolnaWojnaZaufanie + 10');
mutantFails('M2 brak idempotencji', 'if (episodes.granted.includes(key)) {', 'if (false) {');
mutantFails('M3 R1 wyłączone', 'if (!ctx.eraForcedWar && ctx.turn < SHARED_WAR_PARAMS.r1MinTura) return', 'if (false) return');
mutantFails('M4 pakt ignorowany', 'if (ctx.bXBlockingPact) return', 'if (false) return');

console.log(`diplo-shared-war-engine-test: ${passes} pass / ${failures} fail`);
process.exit(failures === 0 ? 0 : 1);
