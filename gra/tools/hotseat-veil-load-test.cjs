'use strict';
/**
 * hotseat-veil-load-test.cjs -- bramka R-WEB-HOTSEAT-HANDOFF-VEIL-LIVE-AND-LOAD-Q1 (K3).
 *
 * Po WCZYTANIU zapisu w trybie hot-seat aktywny fotel z zapisu musi dostać zasłonę
 * „Kliknij aby kontynuować” (showHotSeatVeilOnSeatChange), zanim zobaczy planszę
 * poprzednika. Kontrakt strukturalny (main.ts, loadGameFromSlot), sprawdzany na AST
 * TypeScript (komentarze i kod martwy poza ścieżką wykonania nie liczą się):
 *   (a) prevActiveHumanOwnerId zapamiętany na poziomie funkcji PRZED prepareSessionForLoad();
 *   (b) w bloku try, który loguje '[Load] slot=', po logu stoi na poziomie bloku (nie
 *       zagnieżdżony w żadnym if/funkcji) warunek `!gameOver && prev !== aktywny` z JEDYNYM
 *       wywołaniem showHotSeatVeilOnSeatChange(prev, aktywny), bez else;
 *   (c) przed tym warunkiem w bloku try nie ma return/throw (wczesne wyjście omijałoby zasłonę).
 *
 * Samotest mutacyjny: ten sam checker uruchomiony na 9 mutantach źródła musi je wykryć
 * (MA wczesny return, MB owinięcie w martwy if, MF przeniesienie do niewywoływanej funkcji,
 * M1 usunięte wywołanie, M2 if(false), M3 bez !gameOver, M4 bez porównania fotela,
 * M5 zapamiętanie po prepareSessionForLoad). Każdy mutant musi realnie zmienić tekst.
 *
 * ZASTRZEŻENIE: to kontrakt strukturalny, NIE wykonanie w przeglądarce. Zachowanie zasłony
 * po wczytaniu w runtime (zapis w połowie rundy) wymaga osobnego przebiegu live (NIE ZMIERZONO).
 *
 * Wymaga pakietu typescript (devDependency gra/; awaryjnie globalny npm). Run (z katalogu gra/):
 *   node tools/hotseat-veil-load-test.cjs
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MAIN = path.join(ROOT, 'src', 'main.ts');

let ts;
try {
  ts = require('typescript');
} catch (_e) {
  const globalRoot = execSync('npm root -g').toString().trim();
  ts = require(path.join(globalRoot, 'typescript'));
}

let pass = 0;
let fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (detail ? '  -- ' + detail : '')); }
}

const COND = '!gameOver&&prevActiveHumanOwnerId!==humanSeats.activeHumanOwnerId';
const THEN_RE = /^\{showHotSeatVeilOnSeatChange\(prevActiveHumanOwnerId,humanSeats\.activeHumanOwnerId\);?\}$/;

/** Zwraca listę naruszeń kontraktu dla podanego tekstu main.ts (pusta = kontrakt spełniony). */
function checkVeilContract(text) {
  const fails = [];
  const sf = ts.createSourceFile('main.ts', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const norm = (n) => n.getText(sf).replace(/\s+/g, '');

  let fn = null;
  const find = (n) => {
    if (fn) return;
    if (ts.isFunctionDeclaration(n) && n.name && n.name.text === 'loadGameFromSlot' && n.body) { fn = n; return; }
    ts.forEachChild(n, find);
  };
  find(sf);
  if (!fn) return ['loadGameFromSlot nie znaleziony'];

  const stmts = fn.body.statements;
  const capIdx = stmts.findIndex((s) => ts.isVariableStatement(s) && s.declarationList.declarations.some(
    (d) => d.name.getText(sf) === 'prevActiveHumanOwnerId' && d.initializer && norm(d.initializer) === 'humanSeats.activeHumanOwnerId'));
  const prepIdx = stmts.findIndex((s) => ts.isExpressionStatement(s) && norm(s.expression) === 'prepareSessionForLoad()');
  if (capIdx < 0) fails.push('(a) brak zapamiętania prevActiveHumanOwnerId na poziomie funkcji');
  else if (prepIdx < 0 || capIdx > prepIdx) fails.push('(a) zapamiętanie po prepareSessionForLoad()');

  const isLog = (s) => ts.isExpressionStatement(s) && norm(s.expression).startsWith("console.log('[Load]slot='");
  const tryStmt = stmts.find((s) => ts.isTryStatement(s) && s.tryBlock.statements.some(isLog));
  if (!tryStmt) { fails.push('(b) brak bloku try z logiem [Load] na poziomie funkcji'); return fails; }
  const tb = tryStmt.tryBlock.statements;
  const logIdx = tb.findIndex(isLog);
  const veilIdx = tb.findIndex((s) => ts.isIfStatement(s) && norm(s.expression) === COND
    && THEN_RE.test(norm(s.thenStatement)) && !s.elseStatement);
  if (veilIdx < 0) {
    fails.push('(b) brak na poziomie bloku try po logu [Load] warunku z JEDYNYM wywołaniem zasłony (bez else)');
    return fails;
  }
  if (veilIdx < logIdx) fails.push('(b) zasłona przed logiem [Load]');

  // Dozwolone wczesne wyjścia = tylko gałęzie porażki wczytania (brak zapisu, błąd
  // walidacji, nieudana regeneracja mapy). Każde inne return/throw przed zasłoną
  // omija ją na ścieżce sukcesu, więc jest naruszeniem (c).
  const FAILURE_GUARDS = ['!saved', 'fatal.length>0', '!ok'];
  const isAllowedExit = (exit, top) => {
    for (let p = exit.parent; p; p = p.parent) {
      if (ts.isIfStatement(p) && FAILURE_GUARDS.some((g) => norm(p.expression).includes(g))) return true;
      if (p === top) break;
    }
    return false;
  };
  for (let i = 0; i < veilIdx; i++) {
    let bad = false;
    const walk = (n) => {
      if (bad) return;
      if (ts.isFunctionLike(n)) return;
      if ((ts.isReturnStatement(n) || ts.isThrowStatement(n)) && !isAllowedExit(n, tb[i])) { bad = true; return; }
      ts.forEachChild(n, walk);
    };
    walk(tb[i]);
    if (bad) { fails.push(`(c) return/throw poza gałęziami porażki wczytania przed zasłoną (instrukcja ${i} bloku try)`); break; }
  }
  return fails;
}

/** Mutanty źródła; każdy musi zmienić tekst (inaczej samotest jest bezwartościowy). */
function mutants(src) {
  const rep = (re, to) => (s) => s.replace(re, to);
  const veilBlock = /if \(!gameOver && prevActiveHumanOwnerId !== humanSeats\.activeHumanOwnerId\) \{\n\s*showHotSeatVeilOnSeatChange\(prevActiveHumanOwnerId, humanSeats\.activeHumanOwnerId\);\n\s*\}/;
  return {
    MA: rep(/(\n\s*)if \(!gameOver && prevActiveHumanOwnerId !==/, '$1if (slotId) return;$1if (!gameOver && prevActiveHumanOwnerId !=='),
    MB: rep(/if \(!gameOver && prevActiveHumanOwnerId !== humanSeats\.activeHumanOwnerId\) \{/, 'if (Date.now() < 0) { if (!gameOver && prevActiveHumanOwnerId !== humanSeats.activeHumanOwnerId) {'),
    MF: (s) => s.replace(veilBlock, '') + '\nfunction __deadVeil(prevActiveHumanOwnerId: number): void { if (!gameOver && prevActiveHumanOwnerId !== humanSeats.activeHumanOwnerId) { showHotSeatVeilOnSeatChange(prevActiveHumanOwnerId, humanSeats.activeHumanOwnerId); } }\n',
    M1: rep(/showHotSeatVeilOnSeatChange\(prevActiveHumanOwnerId, humanSeats\.activeHumanOwnerId\);\n\s*\}/, 'void 0;\n        }'),
    M2: rep(/if \(!gameOver && prevActiveHumanOwnerId/, 'if (false && prevActiveHumanOwnerId'),
    M3: rep(/if \(!gameOver && prevActiveHumanOwnerId/, 'if (prevActiveHumanOwnerId'),
    M4: rep(/ && prevActiveHumanOwnerId !== humanSeats\.activeHumanOwnerId\) \{\n\s*showHotSeatVeilOnSeatChange/, ') {\n          showHotSeatVeilOnSeatChange'),
    M5: rep(/const prevActiveHumanOwnerId = humanSeats\.activeHumanOwnerId;\n(\s*)prepareSessionForLoad\(\);/, 'prepareSessionForLoad();\n$1const prevActiveHumanOwnerId = humanSeats.activeHumanOwnerId;'),
  };
}

const src = fs.readFileSync(MAIN, 'utf8');

const realFails = checkVeilContract(src);
check('kontrakt (a)(b)(c) spełniony w src/main.ts', realFails.length === 0, realFails.join('; '));

for (const [name, mutate] of Object.entries(mutants(src))) {
  const mutated = mutate(src);
  if (mutated === src) { check(`mutant ${name}: mutacja zastosowana`, false, 'tekst nie zmieniony'); continue; }
  const f = checkVeilContract(mutated);
  check(`mutant ${name} wykryty`, f.length > 0, f.length ? '' : 'PRZEŻYŁ checker');
}

console.log(`\nWynik: ${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
