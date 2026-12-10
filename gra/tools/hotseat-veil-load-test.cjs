'use strict';
/**
 * hotseat-veil-load-test.cjs -- bramka R-WEB-HOTSEAT-HANDOFF-VEIL-LIVE-AND-LOAD-Q1 (K3).
 *
 * Po WCZYTANIU zapisu w trybie hot-seat aktywny fotel z zapisu musi dostać zasłonę
 * „Kliknij aby kontynuować” (showHotSeatVeilOnSeatChange), zanim zobaczy planszę
 * poprzednika. Kontrakt źródłowy (main.ts, loadGameFromSlot):
 *   (a) poprzedni aktywny fotel zapamiętany PRZED prepareSessionForLoad();
 *   (b) po udanym wczytaniu (po logu '[Load] slot=') wywołanie
 *       showHotSeatVeilOnSeatChange(prev, aktywny z zapisu) z guardem !gameOver
 *       i porównaniem fotel != fotel.
 * Test czerwony na bazie 4fc11d24f (brak wywołania w ścieżce wczytania), zielony po poprawce.
 *
 * Run: node tools/hotseat-veil-load-test.cjs   (z katalogu gra/)
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MAIN = path.join(ROOT, 'src', 'main.ts');

let pass = 0;
let fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (detail ? '  -- ' + detail : '')); }
}

/** Usuwa komentarze blokowe i całe linie //, żeby kontrakt nie przechodził na kodzie zakomentowanym. */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => (/^\s*\/\//.test(line) ? '' : line))
    .join('\n');
}

const src = stripComments(fs.readFileSync(MAIN, 'utf8'));

// Wycinek ciała loadGameFromSlot: od deklaracji do następnej deklaracji funkcji na tym samym poziomie.
const startIdx = src.indexOf('async function loadGameFromSlot(');
check('loadGameFromSlot istnieje w main.ts', startIdx >= 0);
const afterStart = src.slice(startIdx + 1);
const nextFnRel = afterStart.search(/\n {4}(?:async )?function |\n {4}\/\*\*/);
const body = nextFnRel >= 0 ? src.slice(startIdx, startIdx + 1 + nextFnRel) : src.slice(startIdx);

const prepIdx = body.indexOf('prepareSessionForLoad();');
const capIdx = body.search(/const\s+prevActiveHumanOwnerId\s*=\s*humanSeats\.activeHumanOwnerId\s*;/);
check('(a) prevActiveHumanOwnerId zapamiętany przed prepareSessionForLoad()',
  capIdx >= 0 && prepIdx >= 0 && capIdx < prepIdx,
  `cap=${capIdx} prep=${prepIdx}`);

const logIdx = body.indexOf("console.log('[Load] slot='");
const veilRe = /if\s*\(\s*!gameOver\s*&&\s*prevActiveHumanOwnerId\s*!==\s*humanSeats\.activeHumanOwnerId\s*\)\s*\{\s*showHotSeatVeilOnSeatChange\(\s*prevActiveHumanOwnerId\s*,\s*humanSeats\.activeHumanOwnerId\s*\)\s*;?\s*\}/;
const veilM = body.match(veilRe);
const veilIdx = veilM ? body.indexOf(veilM[0]) : -1;
check('(b) po logu [Load] wywołanie zasłony z guardem !gameOver i porównaniem fotela',
  veilM !== null && logIdx >= 0 && veilIdx > logIdx,
  `log=${logIdx} veil=${veilIdx}`);

console.log(`\nWynik: ${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
