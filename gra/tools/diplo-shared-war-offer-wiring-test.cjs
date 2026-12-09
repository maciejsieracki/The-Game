'use strict';
/**
 * diplo-shared-war-offer-wiring-test.cjs -- R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1 (ALLY1C, runda 2: wiring KROKU 1).
 *
 * Uruchamia REALNE moduly przez esbuild (bez kopii logiki):
 *  (A) diplomacy-proposals.ts: akcja 'wspolna_wojna' jest akceptowana przez resolvePlayerAcceptsAiPending
 *      (klik „Przyjmij” gracza) i nie tworzy traktatu (skutek wojny liczy main.ts applyProposalOutcome);
 *  (B) diplomacy-shared-war-proposal.ts: evaluateSharedWarOfferToPlayer blokuje ofertę przy trwającej
 *      wojnie gracza z X i przy częstości (cooldown), a stara tura z innej gry nie blokuje;
 *  (C) mutacje: usunięcie case 'wspolna_wojna' w diplomacy-proposals.ts MUSI czerwienić test (A).
 *
 * Wiring w main.ts (runAiSharedWarOffersToPlayer, applySharedWarAcceptedByPlayer, branch w
 * applyProposalOutcomeImpl) nie jest uruchamialny w tym teście (main.ts to bundle DOM); jest pokryty
 * przez test wykonawczy w przeglądarce / pomiar na żywo w kolejnych krokach.
 *
 *   node tools/diplo-shared-war-offer-wiring-test.cjs   # exit 0 = zielone, mutanty wykryte
 */
const fs = require('fs');
const path = require('path');

(async () => {
const GRA_ROOT = path.resolve(__dirname, '..');
const esbuild = require(path.resolve(GRA_ROOT, 'node_modules', 'esbuild'));
const PROPOSALS = path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy-proposals.ts');
const SHARED = path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy-shared-war-proposal.ts');
const PROPOSALS_SRC = fs.readFileSync(PROPOSALS, 'utf8');

let failures = 0;
let passes = 0;
function check(name, cond, detail) {
  if (cond) passes++;
  else { failures++; console.log('FAIL ' + name + (detail !== undefined ? ' :: ' + JSON.stringify(detail) : '')); }
}

async function bundle(entry, mutate) {
  const plugin = {
    name: 'mut',
    setup(build) {
      build.onLoad({ filter: /diplomacy-proposals\.ts$/ }, () => ({
        contents: mutate ? mutate(PROPOSALS_SRC) : PROPOSALS_SRC,
        loader: 'ts',
        resolveDir: path.dirname(PROPOSALS),
      }));
    },
  };
  const out = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    loader: { '.json': 'json' },
    plugins: [plugin],
    logLevel: 'silent',
  });
  const code = out.outputFiles[0].text;
  const m = { exports: {} };
  new Function('module', 'exports', 'require', code)(m, m.exports, require);
  return m.exports;
}

const pendingWojna = {
  id: 'w1',
  fromOwnerId: 2,
  toOwnerId: 0,
  actionId: 'wspolna_wojna',
  payload: { targetOwnerId: 3 },
  createdTurn: 50,
  expiresTurn: null,
  source: 'ai',
};

// (A) akceptacja przez gracza
const real = await bundle(PROPOSALS);
let resA;
try {
  resA = real.resolvePlayerAcceptsAiPending(pendingWojna, 50, 'normal');
} catch (e) {
  resA = { accepted: false, reason: 'throw: ' + e.message };
}
check('A1 wspolna_wojna akceptowana przez gracza', resA && resA.accepted === true, resA);
check('A2 wspolna_wojna nie tworzy traktatu', resA && resA.deal === undefined, resA);

// (B) bramki oferty
const sh = await bundle(SHARED);
const base = {
  aAtWarWithX: true, bAtWarWithX: false, bAtWarWithA: false, xIsBarbarian: false, xIsB: false,
  bXBlockingPact: false, turn: 60, eraForcedWar: false, bIsAiInStoneAge: false, bActiveWarCount: 0,
};
check('B1 oferta OK bez historii', sh.evaluateSharedWarOfferToPlayer(base, undefined) === 'ok');
check('B2 gracz walczy z X — brak oferty', sh.evaluateSharedWarOfferToPlayer({ ...base, bAtWarWithX: true }, undefined) === 'B_w_wojnie_z_X');
check('B3 gracz walczy z A — brak oferty', sh.evaluateSharedWarOfferToPlayer({ ...base, bAtWarWithA: true }, undefined) === 'B_w_wojnie_z_A');
check('B4 A nie walczy z X — brak oferty', sh.evaluateSharedWarOfferToPlayer({ ...base, aAtWarWithX: false }, undefined) === 'brak_wojny_A_z_X');
check('B5 cooldown: ostatnia oferta 3 tury temu — blok', sh.evaluateSharedWarOfferToPlayer(base, 57) === 'czestosc_oferty');
check('B6 cooldown minął — ok', sh.evaluateSharedWarOfferToPlayer(base, 40) === 'ok');
check('B7 stara tura z innej gry nie blokuje', sh.evaluateSharedWarOfferToPlayer({ ...base, turn: 5 }, 50) === 'ok');

// (C) mutacja: brak case w resolve -> test A1 musi czerwieniec
const mutOut = await bundle(PROPOSALS, (s) => s.replace("case 'wspolna_wojna': {", "case 'wspolna_wojna_MUT': {"));
let resC;
try { resC = mutOut.resolvePlayerAcceptsAiPending(pendingWojna, 50, 'normal'); } catch (e) { resC = { accepted: false }; }
check('C1 mutacja (brak case) wykryta przez A1', !(resC && resC.accepted === true), resC);

console.log(`diplo-shared-war-offer-wiring-test: PASS=${passes} FAIL=${failures}`);
process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
