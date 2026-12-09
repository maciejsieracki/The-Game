'use strict';
/**
 * diplo-knife-in-back-test.cjs — R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1.
 * Macierz decyzji „nóż w plecy” na prawdziwej funkcji decideKnifeInBack (esbuild, bez DOM):
 * trudność AI × epoka AI × wojny gracza z innymi × silniejszy gracz × counter dojrzały.
 * Oczekiwane: wojna TYLKO dla normal|hard × epoka AI ≥ 2 × gracz w wojnie z inną cywilizacją
 * × counter dojrzały × gracz silniejszy × reguła włączona. Mutacja: usunięcie warunku wojny gracza
 * czerwieni test (przypadek „brak wojny gracza”).
 * Run: node tools/diplo-knife-in-back-test.cjs
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ROOT = path.resolve(__dirname, '..');
const ENTRY = path.resolve(ROOT, 'src', '.dip-knife-entry.ts');
const BUNDLE = path.resolve(__dirname, '.dip-knife-bundle.cjs');

fs.writeFileSync(ENTRY, "export * from './game/diplomacy-knife-in-back';\n");
try {
  esbuild.buildSync({ entryPoints: [ENTRY], bundle: true, format: 'cjs', platform: 'node', outfile: BUNDLE, logLevel: 'silent' });
} finally {
  try { fs.unlinkSync(ENTRY); } catch (_) { /* ignore */ }
}
const M = require(BUNDLE);

let pass = 0;
let fail = 0;
function check(name, cond, extra) {
  if (cond) pass++;
  else { fail++; console.log('FAIL: ' + name + (extra ? ' ' + extra : '')); }
}

const DIFFS = ['easy', 'normal', 'hard'];
const ERAS = [1, 2, 3];
const WARS = [0, 1, 2];
const STRONGER = [true, false];
const MATURE = [true, false];
let cells = 0;
let allowedCells = 0;
for (const difficulty of DIFFS) for (const aiEra of ERAS) for (const playerWarsWithOthers of WARS)
  for (const playerStronger of STRONGER) for (const counterMature of MATURE) {
    cells++;
    const d = M.decideKnifeInBack({ difficulty, aiEra, playerWarsWithOthers, playerStronger, counterMature });
    const expected = (difficulty === 'normal' || difficulty === 'hard') && aiEra >= 2
      && playerWarsWithOthers > 0 && playerStronger && counterMature;
    if (expected) allowedCells++;
    check(`matrix ${difficulty}/era${aiEra}/wars${playerWarsWithOthers}/stronger${playerStronger}/mature${counterMature}`,
      d.allowed === expected, JSON.stringify(d));
  }
check('matrix size', cells === 108, String(cells));
check('exactly normal|hard x era>=2 x war x stronger x mature allowed', allowedCells === 2 * 2 * 2, String(allowedCells));

// Powody (kolejność bramek): wyłączona reguła > silniejszy > dojrzałość > poziom > epoka > brak wojny gracza.
check('reason off', M.decideKnifeInBack({ difficulty: 'normal', aiEra: 2, playerWarsWithOthers: 1, playerStronger: true, counterMature: true }, { wlaczone: false, poziomyTrudnosciAi: ['normal', 'hard'], epokaMinimalnaAi: 2 }).reason === 'off');
check('reason no-player-war', M.decideKnifeInBack({ difficulty: 'hard', aiEra: 2, playerWarsWithOthers: 0, playerStronger: true, counterMature: true }).reason === 'no-player-war');
check('reason difficulty easy', M.decideKnifeInBack({ difficulty: 'easy', aiEra: 2, playerWarsWithOthers: 1, playerStronger: true, counterMature: true }).reason === 'difficulty');
check('reason era stone', M.decideKnifeInBack({ difficulty: 'normal', aiEra: 1, playerWarsWithOthers: 1, playerStronger: true, counterMature: true }).reason === 'era');
check('reason immature', M.decideKnifeInBack({ difficulty: 'normal', aiEra: 2, playerWarsWithOthers: 1, playerStronger: true, counterMature: false }).reason === 'counter-immature');
check('reason not-stronger', M.decideKnifeInBack({ difficulty: 'normal', aiEra: 2, playerWarsWithOthers: 1, playerStronger: false, counterMature: true }).reason === 'not-player-stronger');

// Dane: parametry z JSON (poziomy i epoka bez zmian w kodzie).
check('default params normal/hard', M.DEFAULT_KNIFE_IN_BACK_PARAMS.poziomyTrudnosciAi.join(',') === 'normal,hard');
check('default epoka brazu', M.DEFAULT_KNIFE_IN_BACK_PARAMS.epokaMinimalnaAi === 2);
check('default wlaczone', M.DEFAULT_KNIFE_IN_BACK_PARAMS.wlaczone === true);

try { fs.unlinkSync(BUNDLE); } catch (_) { /* ignore */ }
console.log(`diplo-knife-in-back-test: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
