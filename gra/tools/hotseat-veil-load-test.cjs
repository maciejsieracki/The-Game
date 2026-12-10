'use strict';
/**
 * hotseat-veil-load-test.cjs -- bramka R-WEB-HOTSEAT-HANDOFF-VEIL-LIVE-AND-LOAD-Q1 (K3).
 *
 * Po KAŻDYM WCZYTANIU zapisu w trybie hot-seat (R-WEB-HOTSEAT-HANDOFF-VEIL-AFTER-EVERY-LOAD-Q1,
 * Q125=A, także bez zmiany fotela i z menu głównego) aktywny fotel dostaje zasłonę
 * „Kliknij aby kontynuować” (showHotSeatVeilOnLoad), zanim zobaczy planszę. Kontrakt strukturalny (main.ts, loadGameFromSlot), sprawdzany na AST
 * TypeScript (komentarze i kod martwy poza ścieżką wykonania nie liczą się):
 *   (a) brak warunku zmiany fotela (zmienna prevActiveHumanOwnerId nieobecna); prepareSessionForLoad() obecne;
 *   (b) w bloku try, który loguje '[Load] slot=', po logu stoi na poziomie bloku (nie
 *       zagnieżdżony w żadnym if/funkcji) warunek `!gameOver` z JEDYNYM wywołaniem
 *       showHotSeatVeilOnLoad(humanSeats.activeHumanOwnerId), bez else;
 *   (c) przed tym warunkiem w bloku try nie ma return/throw (wczesne wyjście omijałoby zasłonę).
 *
 * Samotest mutacyjny: ten sam checker uruchomiony na 9 mutantach źródła musi je wykryć
 * (MA wczesny return, MB owinięcie w martwy if, MF przeniesienie do niewywoływanej funkcji,
 * M1 usunięte wywołanie, M2 if(false), M3 bez !gameOver, M4 else,
 * M5 przywrócenie zapamiętania prev fotela). Każdy mutant musi realnie zmienić tekst.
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

const COND = '!gameOver';
const THEN_RE = /^\{?showHotSeatVeilOnLoad\(humanSeats\.activeHumanOwnerId\);?\}?$/;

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
  // (a) K-Q125=A: warunek zmiany fotela usunięty -- zasłona po każdym wczytaniu; brak zmiennej prev.
  if (capIdx >= 0) fails.push('(a) zostało zapamiętanie prevActiveHumanOwnerId (warunek zmiany fotela)');
  if (prepIdx < 0) fails.push('(a) brak prepareSessionForLoad() na poziomie funkcji');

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
  const CALL = 'if (!gameOver) showHotSeatVeilOnLoad(humanSeats.activeHumanOwnerId);';
  const veilBlock = /if \(!gameOver\) showHotSeatVeilOnLoad\(humanSeats\.activeHumanOwnerId\);/;
  return {
    MA: rep(/(\n\s*)if \(!gameOver\) showHotSeatVeilOnLoad/, '$1if (slotId) return;$1if (!gameOver) showHotSeatVeilOnLoad'),
    MB: rep(veilBlock, 'if (Date.now() < 0) { ' + CALL + ' }'),
    MF: (s) => s.replace(veilBlock, '') + '\nfunction __deadVeil(): void { ' + CALL + ' }\n',
    M1: rep(veilBlock, 'void 0;'),
    M2: rep(veilBlock, 'if (false) showHotSeatVeilOnLoad(humanSeats.activeHumanOwnerId);'),
    M3: rep(/if \(!gameOver\) showHotSeatVeilOnLoad/, 'if (true) showHotSeatVeilOnLoad'),
    M4: rep(veilBlock, CALL + ' else void 0;'),
    M5: rep(/prepareSessionForLoad\(\);\n(\s*)hideSaveLoadDialog\(\);/, 'prepareSessionForLoad();\n$1const prevActiveHumanOwnerId = humanSeats.activeHumanOwnerId;\n$1hideSaveLoadDialog();'),
  };
}

/**
 * (d) Treść funkcji showHotSeatVeilOnLoad: pierwsza instrukcja to jednoosobowe wyjście
 * `if (humanSeats.humanOwnerIds.length < 2) return;` oraz etykieta fromLine 'Wczytano zapis'.
 * Bez tego sprawdzenia mutacje warunku i etykiety przechodziłyby niewykryte (luka z zarzutu Evaluatora).
 */
function checkVeilBody(text) {
  const sf = ts.createSourceFile('main.ts', text, ts.ScriptTarget.Latest, true);
  let fn = null;
  const find = (n) => {
    if (fn) return;
    if (ts.isFunctionDeclaration(n) && n.name && n.name.text === 'showHotSeatVeilOnLoad' && n.body) { fn = n; return; }
    ts.forEachChild(n, find);
  };
  find(sf);
  if (!fn) return ['(d) showHotSeatVeilOnLoad nie znaleziony'];
  const fails = [];
  const first = fn.body.statements[0];
  const guardCond = first && ts.isIfStatement(first) ? first.expression.getText(sf).replace(/\s+/g, '') : '';
  const guardThen = first && ts.isIfStatement(first) ? first.thenStatement.getText(sf).replace(/\s+/g, '') : '';
  if (guardCond !== 'humanSeats.humanOwnerIds.length<2' || !/^\{?return;?\}?$/.test(guardThen) || first.elseStatement) {
    fails.push('(d) brak jednoosobowego wczesnego wyjścia humanOwnerIds.length < 2 jako pierwszej instrukcji');
  }
  if (!/fromLine:\s*'Wczytano zapis'/.test(fn.getText(sf))) fails.push("(d) brak etykiety fromLine 'Wczytano zapis'");
  return fails;
}

const src = fs.readFileSync(MAIN, 'utf8');

const realFails = checkVeilContract(src);
check('kontrakt (a)(b)(c) spełniony w src/main.ts', realFails.length === 0, realFails.join('; '));
const bodyFails = checkVeilBody(src);
check('kontrakt (d) treści showHotSeatVeilOnLoad spełniony', bodyFails.length === 0, bodyFails.join('; '));

// Mutanty treści funkcji (d): każdy musi zmienić tekst i być wykryty przez checkVeilBody.
const bodyMutants = {
  MD1: (s) => s.replace(/(function showHotSeatVeilOnLoad\([^)]*\): void \{\s*if \(humanSeats\.humanOwnerIds\.length < )2(\) return;)/, '$199$2'),
  MD2: (s) => s.replace(/(function showHotSeatVeilOnLoad[\s\S]*?fromLine: )'Wczytano zapis'/, "$1'X'"),
};
for (const [name, mutate] of Object.entries(bodyMutants)) {
  const mutated = mutate(src);
  if (mutated === src) { check(`mutant ${name}: mutacja zastosowana`, false, 'tekst nie zmieniony'); continue; }
  const f = checkVeilBody(mutated);
  check(`mutant ${name} wykryty (d)`, f.length > 0, f.length ? '' : 'PRZEŻYŁ checker');
}

for (const [name, mutate] of Object.entries(mutants(src))) {
  const mutated = mutate(src);
  if (mutated === src) { check(`mutant ${name}: mutacja zastosowana`, false, 'tekst nie zmieniony'); continue; }
  const f = checkVeilContract(mutated).concat(checkVeilBody(mutated));
  check(`mutant ${name} wykryty`, f.length > 0, f.length ? '' : 'PRZEŻYŁ checker');
}

console.log(`\nWynik: ${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
