'use strict';
/**
 * diplo-shared-war-player-wiring-ast-test.cjs -- R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1
 * (ALLY1C, runda 3: odpowiedź na zarzut Evaluatora nr 3 — wiring main.ts był bez testu).
 *
 * Część A (AST na realnym src/main.ts, TypeScript compiler API — komentarze nie liczą się jako wywołania):
 *   C1 runAiSharedWarOffersToPlayer() jest wywoływana w pętli tury AI;
 *   C2 applyProposalOutcomeImpl: gałąź cywAction === 'wspolna_wojna' wywołuje applySharedWarAcceptedByPlayer;
 *   C3 applySharedWarAcceptedByPlayer: ponowna walidacja evaluateSharedWarAcceptance + breakTreatiesOnWar z bezKary: true;
 *   C4 runAiSharedWarOffersToPlayer: czyszczenie nieaktualnych ofert (sharedWarOfferStillActual) + zapis cooldownu;
 *   C5 resetSharedWarOfferLastTurn() co najmniej w 6 miejscach nowej gry / wczytania (obok resetSharedEnemyWarSince);
 *   C6 zapis: pole sharedWarOfferLastTurn = exportSharedWarOfferLastTurn(); wczytanie: importSharedWarOfferLastTurn(saved.…).
 * Część B: mutacje — każda celowa usterka wiringu w kopii src/main.ts MUSI czerwienić odpowiedni check.
 * Część C (wykonawcza, esbuild na realnym module): cooldown oferty przeżywa eksport/import, reset go czyści,
 *   śmieci w zapisie nie psują stanu, evaluateSharedWarOfferToPlayer respektuje cooldown.
 *
 *   node tools/diplo-shared-war-player-wiring-ast-test.cjs   # exit 0 = zielone, wszystkie mutanty wykryte
 */
const fs = require('fs');
const path = require('path');

(async () => {
const GRA_ROOT = path.resolve(__dirname, '..');
const ts = require(path.resolve(GRA_ROOT, 'node_modules', 'typescript'));
const esbuild = require(path.resolve(GRA_ROOT, 'node_modules', 'esbuild'));
const MAIN = path.resolve(GRA_ROOT, 'src', 'main.ts');
const MAIN_SRC = fs.readFileSync(MAIN, 'utf8');
const SHARED = path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy-shared-war-proposal.ts');

let failures = 0;
let passes = 0;
function check(name, cond, detail) {
  if (cond) passes++;
  else { failures++; console.log('FAIL ' + name + (detail !== undefined ? ' :: ' + JSON.stringify(detail) : '')); }
}

/* ---------- Część A: analiza AST ---------- */
function parse(src) { return ts.createSourceFile('main.ts', src, ts.ScriptTarget.Latest, true); }

function findFn(sf, name) {
  let found = null;
  (function visit(n) {
    if (ts.isFunctionDeclaration(n) && n.name && n.name.text === name) found = n;
    ts.forEachChild(n, visit);
  })(sf);
  return found;
}

function callNamesIn(node) {
  const names = [];
  (function visit(n) {
    if (ts.isCallExpression(n)) {
      if (ts.isIdentifier(n.expression)) names.push(n.expression.text);
      else if (ts.isPropertyAccessExpression(n.expression)) names.push(n.expression.name.text);
    }
    ts.forEachChild(n, visit);
  })(node);
  return names;
}

function countCalls(sf, name) {
  let c = 0;
  (function visit(n) {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === name) c++;
    ts.forEachChild(n, visit);
  })(sf);
  return c;
}

function analyzeMain(src) {
  const sf = parse(src);
  const r = {};
  // C1 — wywołanie w pętli tury (poza własną deklaracją)
  r.C1 = countCalls(sf, 'runAiSharedWarOffersToPlayer') >= 1;

  // C2 — gałąź wspolna_wojna w applyProposalOutcomeImpl
  const apo = findFn(sf, 'applyProposalOutcomeImpl');
  r.C2 = false;
  if (apo) {
    (function visit(n) {
      if (ts.isIfStatement(n) && n.expression.getText(sf).includes("'wspolna_wojna'")) {
        if (callNamesIn(n.thenStatement).includes('applySharedWarAcceptedByPlayer')) r.C2 = true;
      }
      ts.forEachChild(n, visit);
    })(apo);
  }

  // C3 — ponowna walidacja + bezKary
  const acc = findFn(sf, 'applySharedWarAcceptedByPlayer');
  r.C3 = false;
  if (acc) {
    const calls = callNamesIn(acc);
    let bezKary = false;
    (function visit(n) {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'breakTreatiesOnWar') {
        const last = n.arguments[n.arguments.length - 1];
        if (last && ts.isObjectLiteralExpression(last)) {
          for (const p of last.properties) {
            if (ts.isPropertyAssignment(p) && p.name.getText(sf) === 'bezKary' && p.initializer.kind === ts.SyntaxKind.TrueKeyword) bezKary = true;
          }
        }
      }
      ts.forEachChild(n, visit);
    })(acc);
    r.C3 = calls.includes('evaluateSharedWarAcceptance') && bezKary;
  }

  // C4 — pruning + zapis cooldownu w pętli oferty
  const offer = findFn(sf, 'runAiSharedWarOffersToPlayer');
  r.C4 = false;
  if (offer) {
    const calls = callNamesIn(offer);
    r.C4 = calls.includes('sharedWarOfferStillActual') && calls.includes('setSharedWarOfferLastTurn');
  }

  // C5 — reset cooldownu obok resetSharedEnemyWarSince (co najmniej 6 miejsc)
  r.C5 = countCalls(sf, 'resetSharedWarOfferLastTurn') >= 6 && countCalls(sf, 'resetSharedEnemyWarSince') >= 6;

  // C6 — zapis i wczytanie
  let saveField = false;
  let loadCall = false;
  (function visit(n) {
    if (ts.isPropertyAssignment(n) && n.name.getText(sf) === 'sharedWarOfferLastTurn'
        && callNamesIn(n.initializer).includes('exportSharedWarOfferLastTurn')) saveField = true;
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'importSharedWarOfferLastTurn'
        && n.arguments[0] && n.arguments[0].getText(sf) === 'saved.sharedWarOfferLastTurn') loadCall = true;
    ts.forEachChild(n, visit);
  })(sf);
  r.C6 = saveField && loadCall;
  return r;
}

const CHECKS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];

function expectAll(label, src) {
  const r = analyzeMain(src);
  for (const c of CHECKS) check('A ' + label + ' ' + c, r[c] === true, r);
  return r;
}

// Wzorzec mutacji: podmiana dokładnie jednego wystąpienia; brak trafienia = błąd testu (nie mutant).
function mutate(src, from, to, count) {
  const n = src.split(from).length - 1;
  if (count !== undefined ? n !== count : n < 1) throw new Error('kotwica mutacji nie trafia (' + n + '): ' + from);
  return src.split(from).join(to);
}

expectAll('main.ts bazowy', MAIN_SRC);

const MUTANTS = [
  { id: 'M1 wylaczone wywolanie oferty w pętli AI', check: 'C1',
    src: MAIN_SRC.replace(/\n\s*runAiSharedWarOffersToPlayer\(\);/, '\n// wylaczone') },
  { id: 'M2 zmieniona gałąź akceptacji', check: 'C2',
    src: mutate(MAIN_SRC, "if (cywAction === 'wspolna_wojna') {", "if (cywAction === 'wspolna_wojna_X') {", 1) },
  { id: 'M3 brak wywołania skutku akceptacji', check: 'C2',
    src: mutate(MAIN_SRC, '        applySharedWarAcceptedByPlayer(proposerId, responderId, payload.targetOwnerId);', '        void 0;', 1) },
  { id: 'M4 usunięta ponowna walidacja akceptacji', check: 'C3',
    src: mutate(MAIN_SRC, "|| evaluateSharedWarAcceptance(sharedWarCtxFor(a, player, x)) !== 'ok') {", "|| false) {", 1) },
  { id: 'M5 usunięty bezKary', check: 'C3',
    src: mutate(MAIN_SRC, 'breakTreatiesOnWar(player, x, true, { bezKary: true });', 'breakTreatiesOnWar(player, x, true, {});', 1) },
  { id: 'M6 brak czyszczenia nieaktualnych ofert', check: 'C4',
    src: mutate(MAIN_SRC, '!sharedWarOfferStillActual(n)) negotiationTable.splice', 'false) negotiationTable.splice', 1) },
  { id: 'M7 brak zapisu cooldownu', check: 'C4',
    src: mutate(MAIN_SRC, '          setSharedWarOfferLastTurn(a, turn);', '          void 0;', 1) },
  { id: 'M8 brak resetu cooldownu w jednym miejscu nowej gry', check: 'C5',
    src: MAIN_SRC.replace('resetSharedEnemyWarSince(); resetSharedWarOfferLastTurn();', 'resetSharedEnemyWarSince();') },
  { id: 'M9 brak zapisu cooldownu w save', check: 'C6',
    src: mutate(MAIN_SRC, '        sharedWarOfferLastTurn: exportSharedWarOfferLastTurn(),', '', 1) },
  { id: 'M10 brak wczytania cooldownu', check: 'C6',
    src: mutate(MAIN_SRC, '      importSharedWarOfferLastTurn(saved.sharedWarOfferLastTurn);', '      void 0;', 1) },
];

let detected = 0;
for (const m of MUTANTS) {
  const r = analyzeMain(m.src);
  if (r[m.check] === false) detected++;
  else { failures++; console.log('FAIL mutant nie wykryty: ' + m.id + ' (' + m.check + ')'); }
}
check('wszystkie mutanty wiringu wykryte', detected === MUTANTS.length, { detected, total: MUTANTS.length });
console.log('mutacje wiringu wykryte: ' + detected + '/' + MUTANTS.length);

/* ---------- Część C: wykonawczy test modułu (realny moduł przez esbuild) ---------- */
async function loadShared() {
  const out = await esbuild.build({
    entryPoints: [SHARED], bundle: true, write: false, format: 'cjs', platform: 'node',
    loader: { '.json': 'json' }, logLevel: 'silent',
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}

const S = await loadShared();
S.resetSharedWarOfferLastTurn();
check('C reset: brak wpisu po resecie', S.getSharedWarOfferLastTurn(3) === undefined);
S.setSharedWarOfferLastTurn(3, 17);
S.setSharedWarOfferLastTurn(5, 22);
check('C set/get: wpis zapisany', S.getSharedWarOfferLastTurn(3) === 17 && S.getSharedWarOfferLastTurn(5) === 22);
const saved = JSON.parse(JSON.stringify(S.exportSharedWarOfferLastTurn()));
S.resetSharedWarOfferLastTurn();
S.importSharedWarOfferLastTurn(saved);
check('C save->load: cooldown przeżywa wczytanie', S.getSharedWarOfferLastTurn(3) === 17 && S.getSharedWarOfferLastTurn(5) === 22);
S.importSharedWarOfferLastTurn({ '3': 'x', 'abc': 4, '7': 9, '8': Number.NaN });
check('C import: śmieci odrzucone, poprawny wpis zachowany', S.getSharedWarOfferLastTurn(3) === undefined && S.getSharedWarOfferLastTurn(7) === 9 && S.getSharedWarOfferLastTurn(8) === undefined);
S.importSharedWarOfferLastTurn(undefined);
check('C import: brak pola (stary zapis) = pusty stan', S.getSharedWarOfferLastTurn(7) === undefined);
S.setSharedWarOfferLastTurn(2, 29);
S.resetSharedWarOfferLastTurn();
check('C reset po nowej grze: stary wpis nie zostaje', S.getSharedWarOfferLastTurn(2) === undefined);

console.log('PASS=' + passes + ' FAIL=' + failures);
process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
