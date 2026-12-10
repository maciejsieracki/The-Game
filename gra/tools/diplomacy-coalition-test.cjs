'use strict';
/**
 * diplomacy-coalition-test.cjs — R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1 (ALLY3, Q116=B).
 * Czysta logika koalicji przeciw graczowi-liderowi (src/game/diplomacy-coalition.ts).
 *
 * Nadpisanie ścieżki (testy czerwony-przed-zielony i mutanty):
 *   COAL_MODULE_TS=<plik diplomacy-coalition.ts>
 * Run: node tools/diplomacy-coalition-test.cjs
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const ENTRY = process.env.COAL_MODULE_TS
  ? path.resolve(process.env.COAL_MODULE_TS)
  : path.resolve(ROOT, 'src', 'game', 'diplomacy-coalition.ts');

let pass = 0;
let fail = 0;
function check(name, fn) {
  try { fn(); pass++; console.log(`PASS: ${name}`); }
  catch (e) { fail++; console.log(`FAIL: ${name}: ${e && e.message ? e.message.split('\n')[0] : e}`); }
}
function eq(got, want, label) {
  if (!Object.is(got, want)) throw new Error(`${label || ''} got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
}

// Hak require dla importów .ts (moduł importuje diplomacy-military-strength.ts i JSON z danych).
Module._extensions['.ts'] = function (mod, filename) {
  const src = fs.readFileSync(filename, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019, esModuleInterop: true, resolveJsonModule: true },
    fileName: filename,
  }).outputText;
  mod._compile(out, filename);
};

let M = null;
try {
  M = require(ENTRY);
} catch (e) {
  fail++;
  console.log(`FAIL: wczytanie ${ENTRY}: ${e.message.split('\n')[0]}`);
}

const OBCY = (over) => Object.assign({ sila: 40, zaufanieDoGracza: 0, relacjaDoGracza: 0, jestSojusznikiemGracza: false, wPokojuZGraczem: false }, over);
const SILNY_GRACZ = 1000;

if (M) {
  M.setCoalitionEnabledForTest(null);

  check('parametry: limity epok 2/3/4 i progSumy 80', () => {
    eq(M.coalitionParticipantLimit('stone'), 2, 'stone');
    eq(M.coalitionParticipantLimit('bronze'), 3, 'bronze');
    eq(M.coalitionParticipantLimit('iron'), 4, 'iron');
    eq(M.COALITION_PARAMS.progSumySilProc, 80, 'prog');
  });

  check('(a) lider: gracz 900 vs AI 800 (przewaga ponizej 20%) -> nie lider', () => {
    eq(M.playerIsClearLeader(900, [800]), false);
  });
  check('(a) lider: gracz 1000 vs AI 500 -> lider', () => {
    eq(M.playerIsClearLeader(1000, [500, 300]), true);
  });

  check('(b) kandydat: zerowe Zaufanie i stosunki -> wchodzi', () => {
    eq(M.isCoalitionCandidate(OBCY({})), true);
  });
  check('(b) kandydat: Zaufanie > 0 -> nie wchodzi', () => {
    eq(M.isCoalitionCandidate(OBCY({ zaufanieDoGracza: 1 })), false);
  });
  check('(b) kandydat: sojusznik gracza -> nie wchodzi', () => {
    eq(M.isCoalitionCandidate(OBCY({ jestSojusznikiemGracza: true })), false);
  });
  check('(b) kandydat: niezerowe stosunki -> nie wchodzi', () => {
    eq(M.isCoalitionCandidate(OBCY({ relacjaDoGracza: 5 })), false);
  });

  check('(c) suma 81% siły gracza -> koalicja tworzy się', () => {
    // dwie AI po 405 = 810 = 81% z 1000; gracz wyraźnie silniejszy od każdej AI (405*1.2 < 1000)
    const d = M.decideCoalition({
      difficulty: 'normal', era: 'stone', playerSila: SILNY_GRACZ,
      candidates: [OBCY({ id: 1, sila: 405 }), OBCY({ id: 2, sila: 405 })],
    });
    eq(d.tworzy, true, 'tworzy');
    eq(d.sumaSil, 810, 'suma');
  });
  check('(c) suma dokładnie 80% -> brak koalicji (warunek > 80%)', () => {
    const d = M.decideCoalition({
      difficulty: 'normal', era: 'stone', playerSila: SILNY_GRACZ,
      candidates: [OBCY({ id: 1, sila: 400 }), OBCY({ id: 2, sila: 400 })],
    });
    eq(d.tworzy, false, 'tworzy');
    eq(d.powod, 'suma_sil', 'powod');
  });

  check('(d) poziom Łatwy -> bez zmian (brak koalicji)', () => {
    const d = M.decideCoalition({
      difficulty: 'easy', era: 'stone', playerSila: SILNY_GRACZ,
      candidates: [OBCY({ id: 1, sila: 405 }), OBCY({ id: 2, sila: 405 })],
    });
    eq(d.tworzy, false, 'tworzy');
    eq(d.powod, 'poziom', 'powod');
  });

  check('(e) limit epoki: Kamień bierze najwyżej 2 uczestników', () => {
    const cands = [1, 2, 3, 4].map((id) => OBCY({ id, sila: 450 }));
    const d = M.decideCoalition({ difficulty: 'hard', era: 'stone', playerSila: SILNY_GRACZ, candidates: cands });
    eq(d.uczestnicy.length, 2, 'len');
  });
  check('(e) limit epoki: Żelazo bierze najwyżej 4 uczestników', () => {
    const cands = [1, 2, 3, 4, 5].map((id) => OBCY({ id, sila: 300 }));
    const d = M.decideCoalition({ difficulty: 'hard', era: 'iron', playerSila: SILNY_GRACZ, candidates: cands });
    eq(d.uczestnicy.length, 4, 'len');
  });

  check('(a) gracz nie jest liderem -> brak koalicji', () => {
    const d = M.decideCoalition({
      difficulty: 'normal', era: 'iron', playerSila: 500,
      candidates: [OBCY({ id: 1, sila: 450 }), OBCY({ id: 2, sila: 450 })],
    });
    eq(d.tworzy, false, 'tworzy');
    eq(d.powod, 'lider', 'powod');
  });

  check('(h) rozpad: pokój z graczem albo Zaufanie > 0 -> uczestnik odpada', () => {
    eq(M.coalitionMemberBreaks(OBCY({ wPokojuZGraczem: true })), true, 'pokoj');
    eq(M.coalitionMemberBreaks(OBCY({ zaufanieDoGracza: 3 })), true, 'zaufanie');
    eq(M.coalitionMemberBreaks(OBCY({})), false, 'trwa');
  });

  check('(g) ostrzeżenie: tury 37–39 przed bramką 40 tur', () => {
    eq(M.coalitionWarningDue(36), false, '36');
    eq(M.coalitionWarningDue(37), true, '37');
    eq(M.coalitionWarningDue(39), true, '39');
    eq(M.coalitionWarningDue(40), false, '40');
  });

  check('flaga OFF -> koalicja wyłączona', () => {
    M.setCoalitionEnabledForTest(false);
    const d = M.decideCoalition({
      difficulty: 'normal', era: 'stone', playerSila: SILNY_GRACZ,
      candidates: [OBCY({ id: 1, sila: 405 }), OBCY({ id: 2, sila: 405 })],
    });
    M.setCoalitionEnabledForTest(null);
    eq(d.tworzy, false, 'tworzy');
    eq(d.powod, 'wylaczona', 'powod');
  });
}

console.log(`\nWynik: ${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
