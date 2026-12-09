'use strict';
/**
 * diplo-shared-war-player-channels-test.cjs -- R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1 (ALLY1C, etap 1: logika kanalow gracza).
 *
 * Uruchamia REALNY modul diplomacy-shared-war-proposal.ts (esbuild, bez kopii logiki):
 *  (A) oferta AI->gracz: warunki wstepne (A w wojnie z X, nie barbarzynca, X != gracz);
 *  (B) oferta AI->gracz: gracz nie moze juz walczyc z X ani z A;
 *  (C) czestosc: nie czesciej niz raz na graczCooldownTur tur dla pary; po uplywie znowu ok;
 *  (D) decyzja gracza (gracz->AI, ta sama funkcja akceptacji co AI->AI): akceptacja prawie zawsze,
 *      odmowa z powodem przy twardych przeszkodach (blokada pokoju, R1, R2 Kamienia);
 *  (E) +90 Zaufania raz na epizod (grantSharedWarTrust), kolejny epizod po nowej akceptacji;
 *  (F) mutacje: 5 mutacji modulu musza czerwienic wynik testu.
 *
 *   node tools/diplo-shared-war-player-channels-test.cjs   # exit 0 = zielone, mutanty wykryte
 */
const fs = require('fs');
const path = require('path');

(async () => {
const GRA_ROOT = path.resolve(__dirname, '..');
const esbuild = require(path.resolve(GRA_ROOT, 'node_modules', 'esbuild'));
const ENTRY = path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy-shared-war-proposal.ts');
const SRC = fs.readFileSync(ENTRY, 'utf8');

let failures = 0;
let passes = 0;
function check(name, cond, detail) {
  if (cond) passes++;
  else { failures++; console.log('FAIL ' + name + (detail !== undefined ? ' :: ' + JSON.stringify(detail) : '')); }
}

/** Bundluje modul (opcjonalnie z podmienionym zrodlem = mutacja w pamieci, dysk nie zmieniany). */
async function loadModule(mutate) {
  const plugin = {
    name: 'mut',
    setup(build) {
      build.onLoad({ filter: /diplomacy-shared-war-proposal\.ts$/ }, () => ({
        contents: mutate ? mutate(SRC) : SRC,
        loader: 'ts',
        resolveDir: path.dirname(ENTRY),
      }));
    },
  };
  const res = await esbuild.build({
    entryPoints: [ENTRY],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    plugins: [plugin],
    logLevel: 'silent',
  });
  const out = res.outputFiles[0].text;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out)(mod, mod.exports, require);
  return mod.exports;
}

/** Kontekst bazowy: A w wojnie z X, B pokojowo ustawiony, tura 50, bez barier. */
function baseCtx(over) {
  return Object.assign({
    aAtWarWithX: true,
    bAtWarWithX: false,
    bAtWarWithA: false,
    xIsBarbarian: false,
    xIsB: false,
    bXBlockingPact: false,
    turn: 50,
    eraForcedWar: false,
    bIsAiInStoneAge: false,
    bActiveWarCount: 0,
    xIsAiInStoneAge: false,
    xActiveWarCount: 0,
  }, over || {});
}

function runAll(M) {
  // (A) warunki wstepne oferty AI->gracz
  check('A1 oferta ok przy wojnie A z X', M.evaluateSharedWarOfferToPlayer(baseCtx(), undefined) === 'ok');
  check('A2 brak wojny A z X = brak oferty', M.evaluateSharedWarOfferToPlayer(baseCtx({ aAtWarWithX: false }), undefined) === 'brak_wojny_A_z_X');
  check('A3 barbarzynca nie dostaje oferty', M.evaluateSharedWarOfferToPlayer(baseCtx({ xIsBarbarian: true }), undefined) === 'cel_barbarzyniec');
  check('A4 X = gracz nie dostaje oferty', M.evaluateSharedWarOfferToPlayer(baseCtx({ xIsB: true }), undefined) === 'cel_to_B');

  // (B) gracz nie moze juz walczyc z X ani z A
  check('B1 gracz w wojnie z X = brak oferty', M.evaluateSharedWarOfferToPlayer(baseCtx({ bAtWarWithX: true }), undefined) === 'B_w_wojnie_z_X');
  check('B2 gracz w wojnie z A = brak oferty', M.evaluateSharedWarOfferToPlayer(baseCtx({ bAtWarWithA: true }), undefined) === 'B_w_wojnie_z_A');

  // (C) czestosc: cooldown dla pary
  const cd = M.SHARED_WAR_PARAMS.graczCooldownTur;
  check('C0 cooldown z JSON dodatni', typeof cd === 'number' && cd > 0, cd);
  check('C1 druga oferta w tej samej turze zablokowana', M.evaluateSharedWarOfferToPlayer(baseCtx({ turn: 50 }), 50) === 'czestosc_oferty');
  check('C2 oferta tuz przed uplywem cooldownu zablokowana', M.evaluateSharedWarOfferToPlayer(baseCtx({ turn: 50 + cd - 1 }), 50) === 'czestosc_oferty');
  check('C3 oferta po uplywie cooldownu ok', M.evaluateSharedWarOfferToPlayer(baseCtx({ turn: 50 + cd }), 50) === 'ok');

  // (D) decyzja gracza (ta sama akceptacja co AI->AI)
  check('D1 akceptacja zwykla = ok', M.evaluateSharedWarAcceptance(baseCtx()) === 'ok');
  check('D2 blokada pokoju = odmowa z powodem', M.evaluateSharedWarAcceptance(baseCtx({ bXBlockingPact: true })) === 'blokada_pokoju_B_X');
  check('D3 R1 przed tura 40 = odmowa', M.evaluateSharedWarAcceptance(baseCtx({ turn: 20 })) === 'r1_tura');
  check('D4 R2 Kamien: gracz ma juz wojne = odmowa', M.evaluateSharedWarAcceptance(baseCtx({ bIsAiInStoneAge: true, bActiveWarCount: 1 })) === 'r2_kamien_limit');
  check('D5 wojna epoki omija R1', M.evaluateSharedWarAcceptance(baseCtx({ turn: 20, eraForcedWar: true })) === 'ok');

  // (E) +90 raz na epizod
  const ep0 = M.getSharedWarEpisodeState();
  const g1 = M.grantSharedWarTrust(20, ep0, 1, 0, 2, 50);
  check('E1 pierwsza akceptacja daje +90 (clamp 100)', g1.granted === true && g1.trust === 100, g1.trust);
  const g2 = M.grantSharedWarTrust(g1.trust, g1.episodes, 1, 0, 2, 50);
  check('E2 ten sam epizod nie daje drugi raz', g2.granted === false && g2.trust === g1.trust);
  const g3 = M.grantSharedWarTrust(0, g1.episodes, 1, 0, 2, 60);
  check('E3 nowy epizod (inna tura startu) daje premie', g3.granted === true && g3.trust === 90, g3.trust);
}

// Sanity: realny modul
const M = await loadModule(null);
runAll(M);

// (F) mutacje wykonawcze: kazda musi czerwienic (wykryta = test zwraca bledy)
const mutations = [
  ['M1 bez cooldownu', s => s.replace('ctx.turn - lastOfferTurn < SHARED_WAR_PARAMS.graczCooldownTur', 'false')],
  ['M2 oferta ignoruje wojne gracza z X', s => s.replace("if (ctx.bAtWarWithX) return 'B_w_wojnie_z_X';\n  if (ctx.bAtWarWithA) return 'B_w_wojnie_z_A';\n  // Oferta", "if (ctx.bAtWarWithA) return 'B_w_wojnie_z_A';\n  // Oferta")],
  ['M3 zla premia', s => s.replace('trust + SHARED_WAR_PARAMS.wspolnaWojnaZaufanie', 'trust + 50')],
  ['M4 brak blokady epizodu', s => s.replace('if (episodes.granted.includes(key)) {', 'if (false) {')],
  ['M5 R1 wylaczona', s => s.replace("if (!ctx.eraForcedWar && ctx.turn < SHARED_WAR_PARAMS.r1MinTura) return 'r1_tura';", '')],
];
for (const [name, fn] of mutations) {
  const mutated = await loadModule(s => {
    const out = fn(s);
    if (out === s) throw new Error('mutacja nie zastosowana: ' + name);
    return out;
  });
  let detected = false;
  const before = failures;
  // Uruchamiamy zestaw na mutancie w trybie cichym: liczymy czy jakas asercja padnie.
  const savedLog = console.log;
  console.log = () => {};
  try { runAll(mutated); } catch (e) { detected = true; }
  console.log = savedLog;
  if (failures !== before) detected = true;
  failures = before; // wyniki mutantow nie wchodza do bilansu zielonych testow
  check(name + ' wykryta', detected);
}

console.log(`diplo-shared-war-player-channels-test: ${passes} pass, ${failures} fail`);
process.exit(failures === 0 ? 0 : 1);
})();
