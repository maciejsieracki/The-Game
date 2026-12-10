'use strict';
/**
 * diplo-shared-war-player-request-test.cjs -- R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1, runda 3, KROK 2 (gracz->AI).
 *
 * Uruchamia REALNY modul diplomacy-shared-war-proposal.ts (esbuild, bez kopii logiki):
 *  (A) sharedWarRefusalText: każdy powód odmowy ma niepusty tekst po polsku bez identyfikatorów technicznych;
 *      'ok' daje pusty napis;
 *  (B) decyzja AI na prośbę gracza (ta sama evaluateSharedWarAcceptance) dla przypadków z dispatchu:
 *      A w wojnie z X, gracz nie walczy z X -> 'ok'; gracz w wojnie z A -> odmowa; pokój gracza z X -> odmowa;
 *      R1 przed 40. turą -> odmowa; wyjątek epoki omija R1;
 *  (C) mutacje: 3 mutacje modulu (zmiana tekstu odmowy na pusty, odwrócenie R1, usunięcie blokady pokoju)
 *      muszą czerwienić wynik testu.
 *
 *   node tools/diplo-shared-war-player-request-test.cjs   # exit 0 = zielone, mutanty wykryte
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
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', res.outputFiles[0].text)(mod, mod.exports, require);
  return mod.exports;
}

/** Kontekst prośby gracza: A (AI) w wojnie z X, gracz (B) nie walczy z X ani z A, tura 50, bez barier. */
function playerCtx(over) {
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

const REASONS = ['brak_wojny_A_z_X', 'cel_barbarzyniec', 'cel_to_B', 'B_w_wojnie_z_X', 'B_w_wojnie_z_A',
  'blokada_pokoju_B_X', 'r1_tura', 'r2_kamien_limit', 'r2_kamien_limit_cel', 'czestosc_oferty'];

const m = await loadModule();

// (A) teksty odmów
for (const r of REASONS) {
  const t = m.sharedWarRefusalText(r, 'Rzym', 'Egipt');
  check('A tekst niepusty dla ' + r, typeof t === 'string' && t.length > 10, t);
  check('A tekst bez identyfikatorow technicznych dla ' + r, !/[a-z]+_[a-z]+/.test(t), t);
}
check('A ok -> pusty napis', m.sharedWarRefusalText('ok', 'Rzym', 'Egipt') === '');

// (B) decyzja na prośbę gracza
check('B ok gdy A w wojnie z X', m.evaluateSharedWarAcceptance(playerCtx()) === 'ok');
check('B odmowa gdy gracz w wojnie z A', m.evaluateSharedWarAcceptance(playerCtx({ bAtWarWithA: true })) === 'B_w_wojnie_z_A');
check('B odmowa gdy pokój gracza z X', m.evaluateSharedWarAcceptance(playerCtx({ bXBlockingPact: true })) === 'blokada_pokoju_B_X');
check('B odmowa R1 przed 40. turą', m.evaluateSharedWarAcceptance(playerCtx({ turn: 39 })) === 'r1_tura');
check('B epoka wymuszona omija R1', m.evaluateSharedWarAcceptance(playerCtx({ turn: 10, eraForcedWar: true })) === 'ok');
check('B odmowa gdy A nie walczy z X', m.evaluateSharedWarAcceptance(playerCtx({ aAtWarWithX: false })) === 'brak_wojny_A_z_X');

// (C) mutacje: każda musi czerwienić wynik
const mutants = [
  ['pusty tekst odmowy', s => s.replace("case 'r1_tura': return 'Wspólna wojna jest możliwa dopiero od 40. tury.';", "case 'r1_tura': return '';")],
  ['odwrocony prog R1', s => s.replace('if (!ctx.eraForcedWar && ctx.turn < SHARED_WAR_PARAMS.r1MinTura) return', 'if (false) return')],
  ['zniesiona blokada pokoju', s => s.replace('if (ctx.bXBlockingPact) return', 'if (false) return')],
];
for (const [name, fn] of mutants) {
  const src = SRC;
  if (fn(src) === src) { check('C mutant wzorzec obecny: ' + name, false); continue; }
  const mm = await loadModule(fn);
  const caught =
    mm.sharedWarRefusalText('r1_tura', 'Rzym', 'Egipt') === '' ||
    mm.evaluateSharedWarAcceptance(playerCtx({ turn: 39 })) !== 'r1_tura' ||
    mm.evaluateSharedWarAcceptance(playerCtx({ bXBlockingPact: true })) !== 'blokada_pokoju_B_X';
  check('C mutant wykryty: ' + name, caught);
}

console.log(`diplo-shared-war-player-request-test: ${passes} pass / ${failures} fail`);
process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
