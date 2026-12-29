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
  check('(b) próg Zaufania: parametr progZaufaniaKoalicji = 10 (Q128=B)', () => {
    eq(M.COALITION_PARAMS.progZaufaniaKoalicji, 10, 'prog');
  });
  check('(b) kandydat: Zaufanie 5 (niskie, < 10) -> wchodzi', () => {
    eq(M.isCoalitionCandidate(OBCY({ zaufanieDoGracza: 5 })), true);
  });
  check('(b) kandydat: Zaufanie 9 (tuż poniżej progu) -> wchodzi', () => {
    eq(M.isCoalitionCandidate(OBCY({ zaufanieDoGracza: 9 })), true);
  });
  check('(b) kandydat: Zaufanie 10 (= próg) -> nie wchodzi', () => {
    eq(M.isCoalitionCandidate(OBCY({ zaufanieDoGracza: 10 })), false);
  });
  check('(b) kandydat: Zaufanie 15 -> nie wchodzi', () => {
    eq(M.isCoalitionCandidate(OBCY({ zaufanieDoGracza: 15 })), false);
  });
  check('(b) próg z parametru, nie z kodu: prog 0 -> Zaufanie 5 nie wchodzi (mutant: próg wpisany na stałe)', () => {
    eq(M.isCoalitionCandidate(OBCY({ zaufanieDoGracza: 5 }), Object.assign({}, M.COALITION_PARAMS, { progZaufaniaKoalicji: 0 })), false);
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

  check('1B: przedwojenna AI–AI koalicja przeciw człowiekowi powstaje bez formalnej wojny', () => {
    const plan = M.planCoalitionTick({
      turn: 10, state: null, difficulty: 'hard', era: 'stone', playerSila: 1000,
      candidates: [OBCY({ id: 1, sila: 405 }), OBCY({ id: 2, sila: 405 })],
    });
    eq(plan.event, 'utworzona', 'coalition event');
    eq(plan.state.uczestnicy.length, 2, 'two AI participants');
    eq(plan.wypowiedz.length, 0, 'no preemptive declaration before warning/R1');
  });
  check('1B: bez istotnego zagrożenia (suma sił nie przekracza istniejącego progu) koalicja nie powstaje', () => {
    const plan = M.planCoalitionTick({
      turn: 10, state: null, difficulty: 'hard', era: 'stone', playerSila: 1000,
      candidates: [OBCY({ id: 1, sila: 300 }), OBCY({ id: 2, sila: 300 })],
    });
    eq(plan.event, 'brak', 'no coalition');
    eq(plan.state, null, 'no stored coalition');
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

  check('(h) rozpad: pokój z graczem albo Zaufanie >= próg (10) -> uczestnik odpada', () => {
    eq(M.coalitionMemberBreaks(OBCY({ wPokojuZGraczem: true })), true, 'pokoj');
    eq(M.coalitionMemberBreaks(OBCY({ zaufanieDoGracza: 10 })), true, 'zaufanie 10');
    eq(M.coalitionMemberBreaks(OBCY({ zaufanieDoGracza: 5 })), false, 'zaufanie 5 trwa');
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
  // ===== K3: tick koalicji (zachowanie planu na turę), zapis, wiring w main.ts =====
  const PARA = [OBCY({ id: 1, sila: 405 }), OBCY({ id: 2, sila: 405 })];
  const tick = (over) => M.planCoalitionTick(Object.assign(
    { turn: 10, state: null, difficulty: 'normal', era: 'stone', playerSila: SILNY_GRACZ, candidates: PARA }, over));

  check('tick: utworzenie w turze 10 -> ostrzeżenie dopiero 3 tury przed bramką 40 (tura 37), wojna od 40', () => {
    const p = tick({});
    eq(p.event, 'utworzona', 'event');
    eq(p.state.turaWojny, 40, 'turaWojny');
    eq(p.state.turaOstrzezenia, 37, 'turaOstrzezenia');
    eq(p.ostrzez, false, 'ostrzez t10');
    eq(p.wypowiedz.length, 0, 'wypowiedz t10');
    const p37 = tick({ turn: 37, state: p.state });
    eq(p37.ostrzez, true, 'ostrzez t37');
    eq(p37.wypowiedz.length, 0, 'wypowiedz t37');
    const p38 = tick({ turn: 38, state: p37.state });
    eq(p38.ostrzez, false, 'ostrzez tylko raz');
    const p40 = tick({ turn: 40, state: p38.state });
    eq(p40.wypowiedz.join(','), '1,2', 'wypowiedz t40');
  });
  check('tick: wojna NIE wcześniej niż tura 40 (tura 39 = brak wypowiedzenia; mutant turaWojny-1 ma paść)', () => {
    const p = tick({});
    const p39 = tick({ turn: 39, state: p.state });
    eq(p39.wypowiedz.length, 0, 'wypowiedz t39');
    eq(p39.state.turaWojny, 40, 'turaWojny t39');
    eq(p.wypowiedz.length, 0, 'wypowiedz t10');
  });
  check('tick: trwająca koalicja odpada, gdy gracz przestaje być wyraźnym liderem (a)', () => {
    const st = tick({}).state;
    // AI 3 (850, poza koalicją, relacja != 0) przestaje dawać graczowi przewagę 'A'; suma uczestników 810 > 80% z 1000 zostaje
    const c = [PARA[0], PARA[1], OBCY({ id: 3, sila: 850, relacjaDoGracza: 5 })];
    eq(tick({ turn: 20, state: st, candidates: c, playerSila: 1000 }).event, 'rozpad', 'lider (a)');
  });
  check('tick: trwająca koalicja odpada, gdy suma sił uczestników spada do <= 80% siły gracza (c)', () => {
    const st = tick({}).state;
    // gracz 1000, uczestnicy 2x405 = 810 > 800 -> trwa; gracz 1100 -> 810*100 > 80*1100? 81000 > 88000 nie -> rozpad
    eq(tick({ turn: 20, state: st, playerSila: 1100 }).event, 'rozpad', 'suma (c)');
    eq(tick({ turn: 20, state: st }).event, 'brak', 'trwa przy 81%');
  });
  check('tick: utworzenie po turze 40 -> ostrzeżenie od razu, wojna po zapasie 3 tur', () => {
    const p = tick({ turn: 50 });
    eq(p.state.turaWojny, 53, 'turaWojny');
    eq(p.ostrzez, true, 'ostrzez od razu');
    eq(p.wypowiedz.length, 0, 'brak wojny w turze utworzenia');
    eq(tick({ turn: 53, state: p.state }).wypowiedz.length, 2, 'wojna t53');
  });
  check('tick: sojusz koalicyjny dla pary uczestników; uczestnicy w wojnie ze sobą nie tworzą koalicji', () => {
    const p = tick({});
    eq(JSON.stringify(p.sojusze), '[[1,2]]', 'para');
    const blocked = tick({ pairOk: () => false });
    eq(blocked.state, null, 'wojna między AI -> brak koalicji (jedna AI < min 2)');
  });
  check('tick: wypowiedzieli po sukcesie nie są ponawiani; wojna z graczem liczy się jako wypowiedziana', () => {
    let st = tick({}).state;
    st = M.coalitionMarkDeclared(st, 1);
    const p = tick({ turn: 40, state: st });
    eq(p.wypowiedz.join(','), '2', 'tylko 2');
    const wojna = tick({ turn: 40, state: st, candidates: [OBCY({ id: 1, sila: 405 }), OBCY({ id: 2, sila: 405, wWojnieZGraczem: true })] });
    eq(wojna.wypowiedz.length, 0, 'obaj już w wojnie');
  });
  check('tick: sekwencja wahań zaufania wokół progu 10 (5 -> 9 -> 10 -> 9): rozpad przy 10, ponowne utworzenie przy 9 (udokumentowane migotanie, bez histerezy)', () => {
    const duo = (z) => [OBCY({ id: 1, sila: 405, zaufanieDoGracza: z }), OBCY({ id: 2, sila: 405, zaufanieDoGracza: z })];
    const t1 = tick({ turn: 10, candidates: duo(5) });
    eq(t1.event, 'utworzona', 't10 utworzona przy 5');
    const t2 = tick({ turn: 11, state: t1.state, candidates: duo(9) });
    eq(t2.event, 'brak', 't11 trwa przy 9');
    eq(t2.state.uczestnicy.join(','), '1,2', 't11 uczestnicy');
    const t3 = tick({ turn: 12, state: t2.state, candidates: duo(10) });
    eq(t3.event, 'rozpad', 't12 rozpad przy 10');
    eq(t3.state, null, 't12 stan po rozpadzie');
    const t4 = tick({ turn: 13, state: t3.state, candidates: duo(9) });
    eq(t4.event, 'utworzona', 't13 ponownie utworzona przy 9');
    eq(t4.state.turaUtworzenia, 13, 't13 nowy licznik utworzenia');
    eq(t4.state.ostrzezono, false, 't13 ostrzeżenie wydane od nowa (flaga zresetowana)');
  });
  check('tick: rozpad przy pokoju uczestnika, przy Zaufaniu >= 10, na Łatwym i przy fladze OFF', () => {
    const st = tick({}).state;
    eq(tick({ turn: 20, state: st, candidates: [OBCY({ id: 1, sila: 405, wPokojuZGraczem: true }), PARA[1]] }).event, 'rozpad', 'pokoj');
    eq(tick({ turn: 20, state: st, candidates: [OBCY({ id: 1, sila: 405, zaufanieDoGracza: 10 }), PARA[1]] }).event, 'rozpad', 'zaufanie 10');
    eq(tick({ turn: 20, state: st, candidates: [OBCY({ id: 1, sila: 405, zaufanieDoGracza: 5 }), PARA[1]] }).event, 'brak', 'zaufanie 5 trwa (brak migotania)');
    eq(tick({ turn: 20, state: st, difficulty: 'easy' }).event, 'rozpad', 'easy');
    eq(tick({ turn: 20, state: st }).event, 'brak', 'trwa');
    M.setCoalitionEnabledForTest(false);
    const off = tick({ turn: 20, state: st }).event;
    M.setCoalitionEnabledForTest(null);
    eq(off, 'rozpad', 'flaga OFF');
  });
  check('tick: 3 uczestników, jeden robi pokój -> koalicja trwa z 2 (limit Brązu)', () => {
    const c3 = [OBCY({ id: 1, sila: 300 }), OBCY({ id: 2, sila: 300 }), OBCY({ id: 3, sila: 300 })];
    const st = tick({ era: 'bronze', candidates: c3, playerSila: 700 }).state;
    eq(st.uczestnicy.length, 3, 'start 3');
    const p = tick({ turn: 20, era: 'bronze', state: st, playerSila: 700, candidates: [c3[0], c3[1], OBCY({ id: 3, sila: 300, wPokojuZGraczem: true })] });
    eq(p.state.uczestnicy.join(','), '1,2', 'zostaje 2');
  });
  check('tick: wymagane min. 2 uczestników (jedna AI nie tworzy koalicji)', () => {
    eq(tick({ candidates: [OBCY({ id: 1, sila: 820 })] }).state, null);
    eq(M.decideCoalition({ difficulty: 'normal', era: 'stone', playerSila: SILNY_GRACZ, candidates: [OBCY({ id: 1, sila: 820 })] }).tworzy, false, 'decide');
  });
  check('zapis: round-trip stanu; stary zapis bez pola i śmieci -> brak koalicji', () => {
    const st = tick({ turn: 37, state: tick({}).state }).state;
    eq(st.ostrzezono, true, 'ostrzezono');
    M.setCoalitionState(st);
    const raw = JSON.parse(JSON.stringify(M.getCoalitionState()));
    M.resetCoalition();
    eq(M.getCoalitionState(), null, 'reset');
    M.setCoalitionState(M.importCoalitionState(raw));
    eq(JSON.stringify(M.getCoalitionState()), JSON.stringify(st), 'round-trip');
    eq(M.importCoalitionState(undefined), null, 'brak pola');
    eq(M.importCoalitionState({ uczestnicy: 'x' }), null, 'śmieci');
    M.resetCoalition();
  });
  check('wiring: main.ts woła tick po kolejce wojen, zapisuje/odtwarza i resetuje stan; save.ts niesie pole', () => {
    const main = fs.readFileSync(path.resolve(ROOT, 'src', 'main.ts'), 'utf8');
    const save = fs.readFileSync(path.resolve(ROOT, 'src', 'game', 'save.ts'), 'utf8');
    if (!/processDiploCrisisQueue\(\);\s*\}\s*\/\/[^\n]*\n\s*tickDiploCoalition\(\);/.test(main)) throw new Error('brak wywołania tickDiploCoalition po processDiploCrisisQueue');
    if (!/diploCoalition: getCoalitionState\(\)/.test(main)) throw new Error('brak zapisu stanu');
    if (!/setCoalitionState\(importCoalitionState\(saved\.diploCoalition\)\)/.test(main)) throw new Error('brak odczytu stanu');
    if (!/resetCoalition\(\);/.test(main)) throw new Error('brak resetu');
    if (!/diploCoalition:/.test(save)) throw new Error('save.ts bez pola');
    if (!/difficulty: _menuDifficulty/.test(main)) throw new Error('brak poziomu trudności');
    if (!/const aiIds = diploAiOwnersEligible\(\)\.filter\(o => isMajorAiCivForForcedPeace\(o\)\)/.test(main)) throw new Error('tick nie bierze uczestników AI przeciw ownerowi ME()');
    if (!/const me = ME\(\)/.test(main)) throw new Error('tick nie kieruje koalicji przeciw człowiekowi');
  });
  check('wiring: tickDiploCoalition podaje Zaufanie gry (rel.zaufanie) bez zaszytego progu ani zerowego Zaufania', () => {
    const main = fs.readFileSync(path.resolve(ROOT, 'src', 'main.ts'), 'utf8');
    const i = main.indexOf('function tickDiploCoalition');
    if (i < 0) throw new Error('brak tickDiploCoalition');
    const body = main.slice(i, main.indexOf('\n    }\n', i));
    if (!/zaufanieDoGracza: rel\.zaufanie \?\? 0,/.test(body)) throw new Error('kandydat nie niesie rel.zaufanie z gry');
    if (/zaufanieDoGracza:\s*0\b/.test(body)) throw new Error('zerowe Zaufanie zaszyte w wiringu');
    if (/progZaufania|zaufanie\s*(<|<=)\s*(0|10)\b/.test(body)) throw new Error('próg zaszyty w wiringu (powinien być w params)');
    if (!/planCoalitionTick\(\{/.test(body)) throw new Error('brak planCoalitionTick');
  });
}

console.log(`\nWynik: ${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
