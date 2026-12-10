'use strict';
/**
 * diplo-shared-war-ui-live-fixes-test.cjs -- R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1 (ALLYUI r4).
 * Trzy usterki UI znalezione dopiero w zrzutach na żywo (Chromium), niewidoczne dla testów logiki:
 *   F1 karta oferty „wspólna wojna" AI→gracz miała etykietę „Traktat handlowy" (brak wpisu w mapie akcji → fallback '5');
 *   F2 przycisk Przyjmij był zablokowany („Nieznana akcja dyplomatyczna") — podgląd oferty szedł do evaluateProposal;
 *   F3 komunikat „Wspólna wojna: wypowiedziałeś…" był natychmiast zasłaniany podpowiedzią o partnerze tej samej wojny.
 * AST (TypeScript compiler API) na realnym main.ts + mutacje (każda celowa usterka MUSI czerwienić check).
 *   node tools/diplo-shared-war-ui-live-fixes-test.cjs   # z gra/; exit 0 = zielone
 */
const fs = require('fs');
const path = require('path');
const ts = require(path.resolve(__dirname, '..', 'node_modules', 'typescript'));
const MAIN_SRC = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'main.ts'), 'utf8');

function parse(src) { return ts.createSourceFile('main.ts', src, ts.ScriptTarget.Latest, true); }
function findFn(sf, name) {
  let f = null;
  (function v(n) { if (ts.isFunctionDeclaration(n) && n.name && n.name.text === name) f = n; ts.forEachChild(n, v); })(sf);
  return f;
}
/** Zbiera wywołania funkcji (nazwa -> liczba argumentów) w poddrzewie; komentarze nie liczą się. */
function calls(node) {
  const out = [];
  (function v(n) {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) out.push({ name: n.expression.text, args: n.arguments.map((a) => a.getText()) });
    ts.forEachChild(n, v);
  })(node);
  return out;
}
/** Czy w poddrzewie jest string-literal zawierający fragment. */
function hasString(node, frag) {
  let ok = false;
  (function v(n) {
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && n.text.includes(frag)) ok = true;
    ts.forEachChild(n, v);
  })(node);
  return ok;
}

function evaluate(src) {
  const sf = parse(src);
  const r = {};
  // F1: buildPendingNegotiationRows ustawia etykietę dla wspolna_wojna (gałąź if entry.actionId === 'wspolna_wojna')
  const rows = findFn(sf, 'buildPendingNegotiationRows');
  r.F1 = !!rows && /entry\.actionId === 'wspolna_wojna'[\s\S]{0,400}actionLabel = 'Wspólna wojna przeciw '/.test(rows.getText());
  // F2: previewNegotiationEntryImpl dla incoming wspolna_wojna używa sharedWarOfferStillActual PRZED evaluateProposal
  const prev = findFn(sf, 'previewNegotiationEntryImpl');
  if (prev) {
    const txt = prev.getText();
    const iSw = txt.search(/entry\.actionId === 'wspolna_wojna'/);
    const iSt = txt.indexOf('sharedWarOfferStillActual(entry)');
    const iEv = txt.indexOf('evaluateProposal(');
    r.F2 = iSw >= 0 && iSt > iSw && iEv > iSt && /incoming && entry\.actionId === 'wspolna_wojna'/.test(txt);
  } else r.F2 = false;
  // F3: applySharedWarAcceptedByPlayer wywołuje maybeShowSharedEnemyHint(player, x, a) (pomija partnera a)
  const acc = findFn(sf, 'applySharedWarAcceptedByPlayer');
  r.F3 = !!acc && calls(acc).some((c) => c.name === 'maybeShowSharedEnemyHint' && c.args.length === 3 && c.args[2] === 'a');
  // F3b: sama funkcja podpowiedzi pomija exceptY
  const hint = findFn(sf, 'maybeShowSharedEnemyHint');
  r.F3b = !!hint && /y === exceptY/.test(hint.getText());
  // F3c: zwykłe wypowiedzenie (playerDeclareWarOnOwner) nadal woła podpowiedź BEZ wyjątku (2 argumenty)
  const dw = findFn(sf, 'playerDeclareWarOnOwner');
  r.F3c = !!dw && calls(dw).some((c) => c.name === 'maybeShowSharedEnemyHint' && c.args.length === 2);
  return r;
}

let fail = 0; let pass = 0;
function check(n, c) { if (c) pass++; else { fail++; console.log('FAIL ' + n); } }

const base = evaluate(MAIN_SRC);
for (const k of ['F1', 'F2', 'F3', 'F3b', 'F3c']) check('baza ' + k, base[k] === true);

const mutants = [
  ['M1 etykieta karty usunięta (fallback „Traktat handlowy”)', (s) => s.replace("actionLabel = 'Wspólna wojna przeciw '", "actionLabel = 'Traktat handlowy ' "), 'F1'],
  ['M2 podgląd oferty bez gałęzi wspolna_wojna', (s) => s.replace("if (incoming && entry.actionId === 'wspolna_wojna') {", "if (false && entry.actionId === 'wspolna_wojna') {"), 'F2'],
  ['M3 podgląd oferty bez sharedWarOfferStillActual', (s) => s.replace('return sharedWarOfferStillActual(entry)', 'return true'), 'F2'],
  ['M4 akceptacja woła podpowiedź bez wyjątku partnera', (s) => s.replace('maybeShowSharedEnemyHint(player, x, a);', 'maybeShowSharedEnemyHint(player, x);'), 'F3'],
  ['M5 podpowiedź ignoruje exceptY', (s) => s.replace('y === exceptY || ', ''), 'F3b'],
  ['M6 zwykłe wypowiedzenie traci podpowiedź', (s) => s.replace('maybeShowSharedEnemyHint(ME(), ownerId);', '/* usunięte */'), 'F3c'],
];
for (const [name, mut, key] of mutants) {
  const src = mut(MAIN_SRC);
  check('mutant zmienia plik: ' + name, src !== MAIN_SRC);
  check('mutant wykryty: ' + name, evaluate(src)[key] === false);
}
console.log(`diplo-shared-war-ui-live-fixes-test: ${pass} OK, ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
