'use strict';
/**
 * diplo-shared-war-cap-test.cjs — R-WEB-DIPLO-AI-SHARED-WAR-CAP-ONE-EXTRA-Q1 (Q124=C).
 * Komputer z jedną wspólną wojną ('wspolna') nie dołącza do drugiej; flaga limitu OFF = parytet.
 *
 * Trzy warstwy:
 *  A. czysta funkcja sharedWarCapAllows + stała sufitu (diplomacy-war-limit.ts);
 *  B. okablowanie w main.ts: declareSharedWarOnX liczy aktywne wojny 'wspolna' i odmawia PRZED
 *     zerwaniem traktatów, licznik odmowy sw_declare=sufit_wspolnej jest wpięty w pomiar;
 *  C. zapis/wczytanie (save.ts, serializer rzeczywisty) zachowuje typ 'wspolna' pary.
 *
 * Nadpisanie ścieżek (do testów czerwony-przed-zielony i mutacji):
 *   CAP_LIMIT_TS=<plik diplomacy-war-limit.ts>  CAP_MAIN_TS=<plik main.ts>
 * Run: node tools/diplo-shared-war-cap-test.cjs
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const ENTRY = process.env.CAP_LIMIT_TS
  ? path.resolve(process.env.CAP_LIMIT_TS)
  : path.resolve(ROOT, 'src', 'game', 'diplomacy-war-limit.ts');
const MAIN_TS = process.env.CAP_MAIN_TS
  ? path.resolve(process.env.CAP_MAIN_TS)
  : path.resolve(ROOT, 'src', 'main.ts');

let pass = 0;
let fail = 0;
function eq(name, got, want) {
  const ok = Object.is(got, want);
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
}
function check(name, fn) {
  try { fn(); pass++; console.log(`PASS: ${name}`); }
  catch (e) { fail++; console.log(`FAIL: ${name}: ${e && e.message ? e.message.split('\n')[0] : e}`); }
}
function assertTrue(name, cond) {
  if (!cond) throw new Error(name);
}

// ---- A. czysta funkcja ----
let M = null;
try {
  const src = fs.readFileSync(ENTRY, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019, esModuleInterop: true },
    fileName: ENTRY,
  }).outputText;
  const mod = new Module(ENTRY, module);
  mod.filename = ENTRY;
  mod.paths = Module._nodeModulePaths(path.dirname(ENTRY));
  mod._compile(out, ENTRY);
  M = mod.exports;
} catch (e) {
  console.log(`FAIL: wczytanie ${ENTRY}: ${e.message.split('\n')[0]}`);
  fail++;
}

const ON = { limitWojenAktywny: true, maxWojenEpoki: 1, maxWojenNaturalnych: 1 };
const OFF = { limitWojenAktywny: false, maxWojenEpoki: 1, maxWojenNaturalnych: 1 };

if (M) {
  M.setWarLimitEnabledForTest(null);
  check('A: stała sufitu = 1', () => eq('cap constant = 1', M.MAX_WOJEN_WSPOLNYCH_NA_KOMPUTER, 1));
  check('A: zero wspolnych -> dolacza', () => eq('zero', M.sharedWarCapAllows(0, ON), true));
  check('A: jedna wspolna -> nie dolacza do drugiej', () => eq('jedna', M.sharedWarCapAllows(1, ON), false));
  check('A: dwie wspolne -> nie dolacza', () => eq('dwie', M.sharedWarCapAllows(2, ON), false));
  check('A: flaga OFF zero/jedna/dwie = parytet', () => {
    eq('off0', M.sharedWarCapAllows(0, OFF), true);
    eq('off1', M.sharedWarCapAllows(1, OFF), true);
    eq('off2', M.sharedWarCapAllows(2, OFF), true);
  });
  check('A: wspolna nadal poza limitem naturalnych', () =>
    eq('wspolna poza limitem', M.warLimitAllows('wspolna', ['naturalna'], ['naturalna'], ON), true));
  M.setWarLimitEnabledForTest(null);
}

// ---- B. okablowanie w main.ts (dopasowanie tekstowe; ograniczenie: nie wykonuje silnika) ----
let mainSrc = '';
try {
  mainSrc = fs.readFileSync(MAIN_TS, 'utf8');
} catch (e) {
  console.log(`FAIL: odczyt ${MAIN_TS}: ${e.message}`);
  fail++;
}
function declareBody() {
  const start = mainSrc.indexOf('function declareSharedWarOnX(');
  assertTrue('declareSharedWarOnX istnieje', start >= 0);
  const end = mainSrc.indexOf('\n    }\n', start);
  return mainSrc.slice(start, end + 7);
}
if (mainSrc) {
  check('B1: declareSharedWarOnX liczy wojny komputera B typu wspolna (status wojna)', () => {
    assertTrue('pętla po allPowerOwnerIds', /for \(const o of allPowerOwnerIds\(\)\)/.test(declareBody()));
    assertTrue('status wojna', /getDiploRelation\(b, o\)\.status !== 'wojna'/.test(declareBody()));
    assertTrue('typ wspolna', /getWarTypFromMeta\(getDiploPairMeta\(b, o\)\) === 'wspolna'/.test(declareBody()));
  });
  check('B2: sufit sprawdzany PRZED zerwaniem traktatów i wypowiedzeniem', () => {
    const body = declareBody();
    const guard = body.indexOf('sharedWarCapAllows(bSharedWars)');
    const breaks = body.indexOf('breakTreatiesOnWar(b, x');
    assertTrue('guard obecny', guard >= 0);
    assertTrue('guard przed breakTreatiesOnWar', breaks > guard);
    assertTrue('odmowa zwraca false', /if \(!sharedWarCapAllows\(bSharedWars\)\) \{[\s\S]*?return false;\s*\}/.test(body));
  });
  check('B3: odmowa sufitu zlicza licznik sw_declare=sufit_wspolnej (sharedWarCapRefusalsLacznie)', () => {
    const body = declareBody();
    assertTrue('inkrementacja przed return false', /sharedWarCapRefusalsLacznie\+\+;\s*return false;/.test(body));
    assertTrue('deklaracja licznika', /let sharedWarCapRefusalsLacznie = 0;/.test(mainSrc));
    assertTrue('wystawiony w pomiarze', /odmowySufituWspolnej: sharedWarCapRefusalsLacznie/.test(mainSrc));
  });
  check('B4: odmowa B pomija parę (runAiAiSharedWarProposals: continue przy false)', () => {
    assertTrue('if (!declareSharedWarOnX(b, x)) continue;', /if \(!declareSharedWarOnX\(b, x\)\) continue;/.test(mainSrc));
  });
  check('B5: zawarta wojna zapisuje typ wspolna przy zerwaniu', () => {
    assertTrue('withWarTyp(...,\'wspolna\')',
      /setDiploPairMeta\(b, x, withWarTyp\(getDiploPairMeta\(b, x\), 'wspolna'\)\)/.test(declareBody()));
  });
}

// ---- C. zapis/wczytanie typu 'wspolna' (serializer rzeczywisty z save.ts) ----
const GRA = ROOT;
let esbuild = null;
try { esbuild = require(path.resolve(GRA, 'node_modules', 'esbuild')); } catch (e) { esbuild = null; }
if (esbuild) {
  const BUNDLE = path.resolve(__dirname, '.diplo-shared-war-cap-save-bundle.cjs');
  try {
    esbuild.buildSync({
      entryPoints: [path.join(GRA, 'src/game/save.ts')], bundle: true, platform: 'node', format: 'cjs',
      outfile: BUNDLE, absWorkingDir: GRA, logLevel: 'silent',
    });
    const { serializeGame, deserializeGame } = require(BUNDLE);
    const makeSave = meta => ({ wersja: 3, tura: 30, seed: 9, units: [], cities: [], exploredByHuman: [], gracze: [], humanOwnerIds: [0], activeHumanOwnerId: 0, meta });
    check('C1: zapis/wczytanie zachowuje typWojny=wspolna dla pary w stanie wojny', () => {
      const pairKey = '2_5';
      const meta = { diplomacyPairMeta: [[pairKey, { typWojny: 'wspolna', trustPnGainedThisTurn: 0 }]] };
      const back = deserializeGame(serializeGame(makeSave(meta)));
      const entry = back.meta.diplomacyPairMeta.find(([k]) => k === pairKey);
      assertTrue('wpis pary obecny', !!entry);
      eq('typ po wczytaniu', entry[1].typWojny, 'wspolna');
    });
    check('C2: naturalna i epoki nie są przekształcane w wspolna przy wczytaniu', () => {
      const meta = { diplomacyPairMeta: [['0_1', { typWojny: 'naturalna' }], ['0_2', { typWojny: 'epoki' }]] };
      const back = deserializeGame(serializeGame(makeSave(meta)));
      eq('naturalna', back.meta.diplomacyPairMeta[0][1].typWojny, 'naturalna');
      eq('epoki', back.meta.diplomacyPairMeta[1][1].typWojny, 'epoki');
    });
  } catch (e) {
    console.log(`FAIL: C (zapis): ${e.message.split('\n')[0]}`);
    fail++;
  }
} else if (!esbuild) {
  console.log('SKIP: C (brak esbuild w gra/node_modules)');
}

if (M) M.setWarLimitEnabledForTest(null);
console.log(`diplo-shared-war-cap-test: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
