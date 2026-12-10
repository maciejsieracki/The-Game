'use strict';
/**
 * diplo-shared-war-player-request-wiring-test.cjs -- R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1
 * (ALLYUI, runda 4: odpowiedź na zarzuty Evaluatora nr 2, 3, 4 — wiring KROKU 2 (gracz→AI) i KROKU 3
 * (wiersz „Wspólny wróg" + podpowiedź) nie miał testów wykonawczych ani ≥6 mutacji).
 *
 * Część A (AST na realnych plikach, TypeScript compiler API — komentarze nie liczą się jako wywołania):
 *   W1 main.ts: konfiguracja audiencji dostaje sharedWarTargets = sharedWarRequestTargetsFor(...);
 *   W2 main.ts: konfiguracja audiencji dostaje onSharedWarRequest = handlePlayerSharedWarRequest;
 *   W3 handlePlayerSharedWarRequest: ocena evaluateSharedWarAcceptance + ponowna walidacja uprawnień
 *      playerMayDeclareWarOn + skutek applySharedWarAcceptedByPlayer (ta sama ścieżka co KROK 1);
 *   W4 sharedWarRequestTargetsFor: filtruje po wojnie A↔X i uprawnieniu gracza (playerMayDeclareWarOn);
 *   W5 getRelationBreakdown: pole wspolnyWrogUlgaProguZaufania liczone z sharedEnemyReliefForPair;
 *   W6 playerDeclareWarOnOwner ORAZ applySharedWarAcceptedByPlayer wołają maybeShowSharedEnemyHint;
 *   W7 zapis: pole sharedEnemyHintShown = exportSharedEnemyHintShown(); wczytanie: importSharedEnemyHintShown(saved.…);
 *   W8 diplomacyAudience.ts: klik przycisku wywołuje cfg.onSharedWarRequest(cfg.ownerId, x).
 * Część B: mutacje — każda celowa usterka wiringu w kopii pliku MUSI czerwienić odpowiedni check (≥ 9 mutantów).
 * Część C (wykonawcza, esbuild na realnych modułach):
 *   C1 buildRelationBreakdown: wiersz „Wspólny wróg" tylko gdy ulga > 0, po stronie pozytywnej, bez wpływu na inne wiersze;
 *   C2 podpowiedź: klucz, mark/was, reset (resetSharedEnemyWarSince), eksport/import z odrzuceniem śmieci;
 *   C3 zapis→wczytanie: exportSharedEnemyHintShown → importSharedEnemyHintShown daje ten sam zbiór;
 *   C4 ulga: sharedEnemyReliefBetween daje ulgę tylko dla trwającej wspólnej wojny (para gracz↔AI z X).
 *
 *   node tools/diplo-shared-war-player-request-wiring-test.cjs   # exit 0 = zielone, wszystkie mutanty wykryte
 */
const fs = require('fs');
const path = require('path');

(async () => {
const GRA_ROOT = path.resolve(__dirname, '..');
const ts = require(path.resolve(GRA_ROOT, 'node_modules', 'typescript'));
const esbuild = require(path.resolve(GRA_ROOT, 'node_modules', 'esbuild'));
const MAIN = path.resolve(GRA_ROOT, 'src', 'main.ts');
const AUD = path.resolve(GRA_ROOT, 'src', 'ui', 'diplomacyAudience.ts');
const MAIN_SRC = fs.readFileSync(MAIN, 'utf8');
const AUD_SRC = fs.readFileSync(AUD, 'utf8');
const FACTORS = path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy-factors.ts');
const RELIEF = path.resolve(GRA_ROOT, 'src', 'game', 'diplomacy-shared-enemy-relief.ts');

let failures = 0;
let passes = 0;
function check(name, cond, detail) {
  if (cond) passes++;
  else { failures++; console.log('FAIL ' + name + (detail !== undefined ? ' :: ' + JSON.stringify(detail) : '')); }
}

/* ---------- Część A: analiza AST ---------- */
function parse(name, src) { return ts.createSourceFile(name, src, ts.ScriptTarget.Latest, true); }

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

// Wartość właściwości obiektu o danej nazwie (pierwsze wystąpienie w całym pliku).
function propInitializer(sf, sf2name) {
  let init = null;
  (function visit(n) {
    if (ts.isPropertyAssignment(n) && n.name.getText(sf) === sf2name && !init) init = n.initializer;
    ts.forEachChild(n, visit);
  })(sf);
  return init;
}

function analyze(mainSrc, audSrc) {
  const sfM = parse('main.ts', mainSrc);
  const sfA = parse('diplomacyAudience.ts', audSrc);
  const r = {};

  // W1 — sharedWarTargets wpięte w konfigurację audiencji
  const w1 = propInitializer(sfM, 'sharedWarTargets');
  r.W1 = !!w1 && ts.isCallExpression(w1) && ts.isIdentifier(w1.expression) && w1.expression.text === 'sharedWarRequestTargetsFor';

  // W2 — onSharedWarRequest wpięte w konfigurację audiencji
  const w2 = propInitializer(sfM, 'onSharedWarRequest');
  r.W2 = !!w2 && callNamesIn(w2).includes('handlePlayerSharedWarRequest');

  // W3 — handlePlayerSharedWarRequest: ocena, uprawnienie gracza, skutek KROKU 1
  const hp = findFn(sfM, 'handlePlayerSharedWarRequest');
  r.W3 = false;
  if (hp) {
    const calls = callNamesIn(hp);
    r.W3 = calls.includes('evaluateSharedWarAcceptance') && calls.includes('playerMayDeclareWarOn')
      && calls.includes('applySharedWarAcceptedByPlayer');
  }

  // W4 — sharedWarRequestTargetsFor: wojna A↔X + uprawnienie gracza
  const tg = findFn(sfM, 'sharedWarRequestTargetsFor');
  r.W4 = false;
  if (tg) {
    const calls = callNamesIn(tg);
    let statusWar = false;
    (function visit(n) {
      if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsEqualsToken) {
        // getDiploRelation(a, x).status !== 'wojna' → pomijamy, gdy A nie walczy z X
        if (n.right.getText(sfM) === "'wojna'" && n.left.getText(sfM).includes('.status')) statusWar = true;
      }
      ts.forEachChild(n, visit);
    })(tg);
    r.W4 = calls.includes('playerMayDeclareWarOn') && statusWar;
  }

  // W5 — ulga wspólnego wroga w rozbiciu relacji
  const w5 = propInitializer(sfM, 'wspolnyWrogUlgaProguZaufania');
  r.W5 = !!w5 && callNamesIn(w5).includes('sharedEnemyReliefForPair');

  // W6 — podpowiedź w obu punktach wejścia w wojnę
  const dw = findFn(sfM, 'playerDeclareWarOnOwner');
  const acc = findFn(sfM, 'applySharedWarAcceptedByPlayer');
  r.W6 = !!dw && callNamesIn(dw).includes('maybeShowSharedEnemyHint')
    && !!acc && callNamesIn(acc).includes('maybeShowSharedEnemyHint');

  // W7 — zapis i wczytanie podpowiedzi
  let saveField = false;
  let loadCall = false;
  (function visit(n) {
    if (ts.isPropertyAssignment(n) && n.name.getText(sfM) === 'sharedEnemyHintShown'
        && callNamesIn(n.initializer).includes('exportSharedEnemyHintShown')) saveField = true;
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'importSharedEnemyHintShown'
        && n.arguments[0] && n.arguments[0].getText(sfM) === 'saved.sharedEnemyHintShown') loadCall = true;
    ts.forEachChild(n, visit);
  })(sfM);
  r.W7 = saveField && loadCall;

  // W8 — klik przycisku w audiencji wywołuje SILNIK
  let click = false;
  (function visit(n) {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)
        && n.expression.name.text === 'onSharedWarRequest' && n.arguments.length === 2) click = true;
    ts.forEachChild(n, visit);
  })(sfA);
  r.W8 = click;
  return r;
}

const CHECKS = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'];
const base = analyze(MAIN_SRC, AUD_SRC);
for (const c of CHECKS) check('A bazowy ' + c, base[c] === true, base);

// Wzorzec mutacji: podmiana dokładnie jednego wystąpienia; brak trafienia = błąd testu (nie mutant).
function mutate(src, from, to) {
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error('kotwica mutacji nie trafia jednoznacznie (' + n + '): ' + from);
  return src.split(from).join(to);
}

const MUTANTS = [
  { id: 'M1 brak sharedWarTargets w audiencji', check: 'W1',
    main: mutate(MAIN_SRC, 'sharedWarTargets: sharedWarRequestTargetsFor(ownerId),', 'sharedWarTargets: [],'), aud: AUD_SRC },
  { id: 'M2 brak onSharedWarRequest w audiencji', check: 'W2',
    main: mutate(MAIN_SRC, 'onSharedWarRequest: (oid: number, x: number) => handlePlayerSharedWarRequest(oid, x),', 'onSharedWarRequest: undefined,'), aud: AUD_SRC },
  { id: 'M3 pominięta ocena akceptacji (ok na sztywno)', check: 'W3',
    main: mutate(MAIN_SRC, 'const reason = evaluateSharedWarAcceptance(sharedWarCtxFor(a, ME(), x));', "const reason = 'ok';"), aud: AUD_SRC },
  { id: 'M4 brak skutku akceptacji w handlePlayerSharedWarRequest', check: 'W3',
    main: mutate(MAIN_SRC, '      applySharedWarAcceptedByPlayer(a, ME(), x);', '      void 0;'), aud: AUD_SRC },
  { id: 'M5 brak ulgi w rozbiciu relacji', check: 'W5',
    main: mutate(MAIN_SRC, 'wspolnyWrogUlgaProguZaufania: sharedEnemyReliefForPair(a, b, turn).zaufanie,', 'wspolnyWrogUlgaProguZaufania: 0,'), aud: AUD_SRC },
  { id: 'M6 brak podpowiedzi przy wypowiedzeniu wojny', check: 'W6',
    main: mutate(MAIN_SRC, '      maybeShowSharedEnemyHint(ME(), ownerId);', ''), aud: AUD_SRC },
  { id: 'M7 brak podpowiedzi przy akceptacji wspólnej wojny', check: 'W6',
    main: mutate(MAIN_SRC, '      maybeShowSharedEnemyHint(player, x, a);', ''), aud: AUD_SRC },
  { id: 'M8 brak zapisu podpowiedzi w save', check: 'W7',
    main: mutate(MAIN_SRC, '        sharedEnemyHintShown: exportSharedEnemyHintShown(),', ''), aud: AUD_SRC },
  { id: 'M9 brak wczytania podpowiedzi', check: 'W7',
    main: mutate(MAIN_SRC, 'importSharedEnemyHintShown(saved.sharedEnemyHintShown);', 'void 0;'), aud: AUD_SRC },
  { id: 'M10 klik przycisku nie wywołuje silnika', check: 'W8',
    main: MAIN_SRC, aud: mutate(AUD_SRC, 'cfg.onSharedWarRequest(cfg.ownerId, x);', 'void x;') },
  { id: 'M11 lista celów bez uprawnienia gracza', check: 'W4',
    main: mutate(MAIN_SRC, '        if (!playerMayDeclareWarOn(x)) continue;\n        out.push({ id: x, label: ownerDiploLabel(x) });', '        out.push({ id: x, label: ownerDiploLabel(x) });'), aud: AUD_SRC },
];

let detected = 0;
for (const m of MUTANTS) {
  const r = analyze(m.main, m.aud);
  if (r[m.check] === false) detected++;
  else { failures++; console.log('FAIL mutant nie wykryty: ' + m.id + ' (' + m.check + ')'); }
}
check('wszystkie mutanty wiringu wykryte', detected === MUTANTS.length, { detected, total: MUTANTS.length });
console.log('mutacje wiringu wykryte: ' + detected + '/' + MUTANTS.length);

/* ---------- Część C: wykonawcza (realne moduły przez esbuild) ---------- */
async function load(entry) {
  const out = await esbuild.build({
    entryPoints: [entry], bundle: true, write: false, format: 'cjs', platform: 'node',
    loader: { '.json': 'json' }, logLevel: 'silent',
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}

const F = await load(FACTORS);
const R = await load(RELIEF);
const PARAMS = { handel_zaufanie_perTura: 1, sojusz_zaufanie_perTura: 2, nap_zaufanie_perTura: 1, pokoj_zaufanie_perTura: 1,
  wspolnaReligia_zaufanie_perTura: 0, odmiennaReligia_zaufanie_perTura: 0, ekspansjaGranica_zaufanie_perTura: -1,
  rywalizacjaTenSamTyp_zaufanie: -2, miastoPanstwoSameCiv_zaufanie: 5, roznicaKulturowa_zaufanie: -1 };
const WSPOLNY = 'Wspólny wróg (niższy próg sojuszu)';

// C1 — wiersz „Wspólny wróg"
const bdOn = F.buildRelationBreakdown([], { atWar: false, wspolnyWrogUlgaProguZaufania: 12 }, PARAMS);
const rowOn = bdOn.pozytywne.find((r) => r.label === WSPOLNY);
check('C1 wiersz obecny gdy ulga > 0', !!rowOn && rowOn.value === 12, bdOn);
const bdZero = F.buildRelationBreakdown([], { atWar: false, wspolnyWrogUlgaProguZaufania: 0 }, PARAMS);
check('C1 brak wiersza gdy ulga 0', !bdZero.pozytywne.some((r) => r.label === WSPOLNY) && !bdZero.negatywne.some((r) => r.label === WSPOLNY), bdZero);
const bdUndef = F.buildRelationBreakdown([], { atWar: false }, PARAMS);
check('C1 brak wiersza gdy pole nieobecne', !bdUndef.pozytywne.some((r) => r.label === WSPOLNY), bdUndef);
const bdAll = F.buildRelationBreakdown([], { atWar: false, aktywnyHandel: true, wspolnyWrogUlgaProguZaufania: 12 }, PARAMS);
check('C1 wiersz nie zmienia innych wierszy (handel zostaje obok wspólnego wroga)',
  bdAll.pozytywne.some((r) => r.label === 'Aktywny handel') && bdAll.pozytywne.some((r) => r.label === WSPOLNY)
  && bdAll.pozytywne.length === bdUndef.pozytywne.length + 2, bdAll);
check('C1 wiersz nie duplikuje „Wspólna wojna"', bdOn.pozytywne.filter((r) => r.label.startsWith('Wspólny wróg')).length === 1, bdOn);

// C2 — podpowiedź: klucz, mark/was, reset, eksport/import z odrzuceniem śmieci
R.resetSharedEnemyWarSince();
const key = R.sharedEnemyHintKey(0, 2, 3);
check('C2 klucz podpowiedzi', key === '0-2-x3', key);
check('C2 brak podpowiedzi po resecie', R.wasSharedEnemyHintShown(key) === false);
R.markSharedEnemyHintShown(key);
check('C2 mark → was', R.wasSharedEnemyHintShown(key) === true);
R.resetSharedEnemyWarSince();
check('C2 reset czyści podpowiedzi', R.wasSharedEnemyHintShown(key) === false);

// C3 — zapis→wczytanie
R.markSharedEnemyHintShown('0-2-x3');
R.markSharedEnemyHintShown('0-4-x1');
const saved = JSON.parse(JSON.stringify(R.exportSharedEnemyHintShown()));
R.resetSharedEnemyWarSince();
R.importSharedEnemyHintShown(saved);
check('C3 zapis→wczytanie zachowuje podpowiedzi', R.wasSharedEnemyHintShown('0-2-x3') && R.wasSharedEnemyHintShown('0-4-x1'));
R.resetSharedEnemyWarSince();
R.importSharedEnemyHintShown(['0-2-x3', 'śmieć', 42, null, 'x-y']);
check('C3 śmieci w zapisie odrzucone', R.wasSharedEnemyHintShown('0-2-x3') && R.exportSharedEnemyHintShown().length === 1, R.exportSharedEnemyHintShown());
R.resetSharedEnemyWarSince();
R.importSharedEnemyHintShown(undefined);
check('C3 stary zapis bez pola = pusty zbiór', R.exportSharedEnemyHintShown().length === 0);

// C4 — ulga tylko dla trwającej wspólnej wojny pary gracz↔AI z X
R.resetSharedEnemyWarSince();
const wojna = new Set(['0-3', '2-3', '0-2']);
const atWar = (o, t) => wojna.has(Math.min(o, t) + '-' + Math.max(o, t));
R.tickSharedEnemyWar([0, 2, 3], atWar, () => true, 10);
const ulgaT20 = R.sharedEnemyReliefBetween(0, 2, 20, atWar);
check('C4 ulga po 10 turach wspólnej wojny > 0', ulgaT20.zaufanie > 0, ulgaT20);
const bezWojny = new Set(['0-3']);
const atWar2 = (o, t) => bezWojny.has(Math.min(o, t) + '-' + Math.max(o, t));
const ulgaBrak = R.sharedEnemyReliefBetween(0, 2, 20, atWar2);
check('C4 brak wspólnej wojny = zerowa ulga', ulgaBrak.zaufanie === 0 && ulgaBrak.relacja === 0, ulgaBrak);

console.log('wynik: ' + passes + ' zielonych, ' + failures + ' czerwonych');
process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
