'use strict';
/**
 * hotseat-handoff-veil-production-test.cjs -- bramka R-WEB-HOTSEAT-HANDOFF-VEIL-PRODUCTION-WIRING-Q1 (K-HS1=A).
 *
 * Zasłona „Kliknij aby kontynuować" (showHotSeatHandoff) musi być wołana W PRODUKCJI przy
 * każdym przejściu aktywnego fotela na INNEGO człowieka:
 *   (a) advanceSeat() -- przełączenie na następny fotel w tej samej rundzie;
 *   (b) endActiveHumanTurn() -- początek nowej rundy, gdy wraca pierwszy fotel.
 * Gra jednoosobowa: BEZ zasłony. Zasłona blokuje też skrót klawiszowy końca tury
 * (advanceSeat() przerywa, gdy zasłona jest otwarta).
 *
 * Część kontraktowa (źródło main.ts + ui/hotSeatHandoff.ts) -- bez przeglądarki.
 * Pomiar na żywo (12 przejść, zrzut ekranu) jest osobnym krokiem K6 (measure.cjs).
 *
 * Run: node tools/hotseat-handoff-veil-production-test.cjs   (z katalogu gra/)
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MAIN = path.join(ROOT, 'src', 'main.ts');
const HANDOFF = path.join(ROOT, 'src', 'ui', 'hotSeatHandoff.ts');

let pass = 0;
let fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (detail ? '  -- ' + detail : '')); }
}

/**
 * Usuwa komentarze (bloki /* *\/ i całe linie //), żeby kontrakt nie przechodził na
 * wywołaniu zakomentowanym (zarzut 2 obrony: `//` i if(false) dawały 14/0).
 */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => (/^\s*\/\//.test(line) ? '' : line))
    .join('\n');
}

const main = stripComments(fs.readFileSync(MAIN, 'utf8'));
const handoff = stripComments(fs.readFileSync(HANDOFF, 'utf8'));

/** Zwraca treść funkcji `function <name>(` do pasującego nawiasu klamrowego (po podpisie). */
function functionBody(src, name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\(');
  const m = re.exec(src);
  if (!m) return null;
  const open = src.indexOf('{', m.index);
  if (open < 0) return null;
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(open, i + 1); }
  }
  return null;
}

// 1. Helper produkcyjny istnieje i jest zabezpieczony przed grą jednoosobową.
const helperBody = functionBody(main, 'showHotSeatVeilOnSeatChange');
check('helper showHotSeatVeilOnSeatChange istnieje w main.ts', helperBody !== null);
if (helperBody) {
  check('helper: brak zasłony dla gry jednoosobowej (humanOwnerIds.length < 2 -> return)',
    /humanOwnerIds\.length\s*<\s*2/.test(helperBody));
  check('helper: brak zasłony gdy fotel się nie zmienia (fromId === toId -> return)',
    /fromId\s*===\s*toId/.test(helperBody));
  check('helper: wywołuje showHotSeatHandoff z przyciskiem zamykającym hideHotSeatHandoff',
    /showHotSeatHandoff\(\s*\{[^}]*\}\s*,\s*\(\)\s*=>\s*hideHotSeatHandoff\(\)\s*,?\s*\)/.test(helperBody));
}

// 2. advanceSeat(): zasłona po przełączeniu na następny fotel, zanim wróci.
const advBody = functionBody(main, 'advanceSeat');
check('advanceSeat znaleziony', advBody !== null);
if (advBody) {
  const idxSwitch = advBody.indexOf('switchActiveHuman(nextSeat)');
  const idxVeil = advBody.indexOf('showHotSeatVeilOnSeatChange(');
  check('advanceSeat: zasłona wołana po switchActiveHuman(nextSeat) (produkcja, K3a)',
    idxSwitch >= 0 && idxVeil > idxSwitch,
    'switch@' + idxSwitch + ' veil@' + idxVeil);
  check('advanceSeat: zasłona wołana z fotelem odchodzącym i wchodzącym (activeId, nextSeat)',
    /showHotSeatVeilOnSeatChange\(\s*activeId\s*,\s*nextSeat\s*\)/.test(advBody));
  check('advanceSeat: blokada klawisza/HUD przy otwartej zasłonie z komunikatem (isHotSeatHandoffOpen -> hint -> return)',
    /isHotSeatHandoffOpen\(\)\s*\)\s*\{[^}]*showHintMessage\([^}]*return;\s*\}/.test(advBody));
  check('advanceSeat: wywołanie zasłony nie jest pod if(false) ani &&false',
    !/if\s*\(\s*false\s*\)|&&\s*false\b|\bfalse\s*&&/.test(advBody));
  check('advanceSeat: wywołanie zasłony w gałęzi nextSeat (nie w bloku martwym)',
    /if\s*\(\s*nextSeat\s*!==\s*undefined\s*\)\s*\{[\s\S]*showHotSeatVeilOnSeatChange\(\s*activeId\s*,\s*nextSeat\s*\)[\s\S]*return;\s*\}/.test(advBody));
}

// 3. endActiveHumanTurn(): zasłona przy przejściu na pierwszy fotel nowej rundy.
const endBody = functionBody(main, 'endActiveHumanTurn');
check('endActiveHumanTurn znaleziony', endBody !== null);
if (endBody) {
  const idxSwitch = endBody.indexOf('switchActiveHuman(humanSeats.humanOwnerIds[0]!)');
  const idxVeil = endBody.indexOf('showHotSeatVeilOnSeatChange(');
  check('endActiveHumanTurn: zasłona wołana po switchActiveHuman(humanOwnerIds[0]) (K3b)',
    idxSwitch >= 0 && idxVeil > idxSwitch,
    'switch@' + idxSwitch + ' veil@' + idxVeil);
  check('endActiveHumanTurn: zasłona z fotelem odchodzącym = humanOwnerId, wchodzącym = humanOwnerIds[0]',
    /showHotSeatVeilOnSeatChange\(\s*humanOwnerId\s*,\s*humanSeats\.humanOwnerIds\[0\]!\s*\)/.test(endBody));
}

// 4. Zasłona NIE jest wołana z żadnego innego miejsca produkcyjnego poza helperem/tymi dwoma.
const callCount = (main.match(/showHotSeatVeilOnSeatChange\(/g) || []).length;
// definicja (1) + advanceSeat (1) + endActiveHumanTurn (1) = 3
// (AFTER-EVERY-LOAD Q125=A: wczytanie zapisu używa osobnego helpera showHotSeatVeilOnLoad)
check('showHotSeatVeilOnSeatChange wołana dokładnie w 2 miejscach produkcyjnych (+ definicja)',
  callCount === 3, 'wystąpień=' + callCount);
const loadCallCount = (main.match(/showHotSeatVeilOnLoad\(/g) || []).length;
check('showHotSeatVeilOnLoad: definicja + 1 wywołanie w loadGameFromSlot', loadCallCount === 2, 'wystąpień=' + loadCallCount);

// 5. Moduł zasłony nadal eksportuje to, czego używa produkcja.
check('hotSeatHandoff.ts eksportuje isHotSeatHandoffOpen',
  /export function isHotSeatHandoffOpen\(/.test(handoff));
check('main.ts importuje isHotSeatHandoffOpen',
  /import\s*\{[^}]*isHotSeatHandoffOpen[^}]*\}\s*from\s*'\.\/ui\/hotSeatHandoff'/.test(main));

console.log('');
console.log('RESULT: ' + pass + ' pass / ' + fail + ' fail');
process.exit(fail === 0 ? 0 : 1);
