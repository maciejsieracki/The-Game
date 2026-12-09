'use strict';
/**
 * alliance-war-join-loop-test.cjs -- ALLY1B r3 (odpowiedź na zarzuty FC nr 1, 2, 4, 6).
 * WYKONAWCZY test (esbuild na REALNYCH modułach, bez DOM i bez main.ts):
 *   - gra/src/game/alliance-war-join-loop.ts      (pętla dołączania sojuszników, wyciągnięta z main.ts)
 *   - gra/src/game/alliance-war-obligation.ts     (shouldHonorAllianceWarObligation, N4 + flaga pełnego)
 *   - gra/src/game/war-rules-multiwar.ts          (evaluateInterCivWarGate: R1 tura 40, R2 Kamień)
 *   - gra/src/game/diplomacy-treaties.ts          (allianceObligationsForWarDeclaration)
 *   - gra/src/game/war-declaration-credibility-plan.ts (plan kar Wiarygodności, bez kary dla sojuszu pełnego)
 *
 * (A) MACIERZ: sojusz pełny/obronny x sojusznik słaby/silny x wojny sojusznika 0/1 x Kamień/Brąz
 *     x tura 30/50 x cel już w wojnie z sojusznikiem tak/nie = 64 komórki; oczekiwany wynik każdej
 *     komórki liczony niezależnie od kodu (reguły z dispatchu i z ai-params/war-rules-params).
 * (B) Scenariusze: sekwencja dołączeń (późniejsze obowiązki widzą nowe wojny), kolejka gracza,
 *     odmowa z hintem, limit wojen (refuse), brak efektów przy R1/R2, flaga pełnego OFF.
 * (C) Plan kar: pełny brak kary przy bezKary (N2, odwet, N1 ustawione), obronny i zwykły bez zmian.
 * (D) MUTANTY: w pamięci zmutowane kopie pętli i planu muszą czerwienić test (każda wykryta).
 *
 * Run from gra/:  node tools/alliance-war-join-loop-test.cjs   (exit 0 = wszystko zielone, mutanty wykryte)
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src', 'game');
const TMP = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'join-loop-test-'));

function bundleEntry(name, body) {
  const entry = path.join(SRC_DIR, `.__jl_entry_${name}.ts`);
  const out = path.join(TMP, `${name}.cjs`);
  fs.writeFileSync(entry, body, 'utf8');
  try {
    esbuild.buildSync({
      entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile: out,
      absWorkingDir: ROOT, logLevel: 'silent',
    });
  } finally {
    try { fs.unlinkSync(entry); } catch (_) { /* sprzątanie */ }
  }
  return require(out);
}

// Moduł realny (bez mutacji) — wszystkie eksporty potrzebne do testu.
const REAL = bundleEntry('real', `
export { runAllianceWarJoinLoop } from './alliance-war-join-loop';
export { shouldHonorAllianceWarObligation } from './alliance-war-obligation';
export { evaluateInterCivWarGate, isWarTreatyBlocked, WAR_RULES_PARAMS, WAR_ERA_STONE, WAR_ERA_BRONZE } from './war-rules-multiwar';
export { allianceObligationsForWarDeclaration, allianceObligations } from './diplomacy-treaties';
export { planDeclarationCredibility } from './war-declaration-credibility-plan';
`);

// Mutanty pętli — podmiana tekstu źródła w pamięci (każda musi dać inny wynik w (A)/(B)).
const LOOP_SRC = fs.readFileSync(path.join(SRC_DIR, 'alliance-war-join-loop.ts'), 'utf8');
const PLAN_SRC = fs.readFileSync(path.join(SRC_DIR, 'war-declaration-credibility-plan.ts'), 'utf8');

let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; }
  else { failed++; console.error('  FAIL:', msg); }
}

// ---------- świat testowy ----------
const ATT = 1, VIC = 2, ALLY = 3, OTHER = 9;
// Scenariusz 'attacked': sojusznik OFIARY (VIC) musi wypowiedzieć wojnę AGRESOROWI (ATT).
// To jedyna ścieżka, na której sojusz obronny generuje obowiązek (allianceObligations: declared_war
// dotyczy wyłącznie sojuszu pełnego — patrz B5).
const MUST_TARGET = ATT;

function makeWorld(cfg) {
  const wars = new Set();
  const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  if (cfg.allyWars > 0) wars.add(key(ALLY, OTHER)); // dodatkowe wojny sojusznika
  if (cfg.targetAlreadyAtWar) wars.add(key(ALLY, MUST_TARGET));
  return {
    wars,
    joins: [], refusals: [], pending: [], hints: 0,
    isAtWar(a, b) { return wars.has(key(a, b)); },
    warCount(o) { let n = 0; for (const w of wars) { const [x, y] = w.split('-').map(Number); if (x === o || y === o) n++; } return n; },
    key,
  };
}

function activeDeal(kind) {
  // Sojusz ATT<->ALLY: kind 'pelny' => sojusz_pelny, 'obronny' => sojusz_defensywny.
  return {
    id: 'd1', rodzaj: kind === 'pelny' ? 'sojusz_pelny' : 'sojusz_defensywny',
    strony: [VIC, ALLY], wygasaTura: null,
  };
}

/**
 * Uruchamia realną pętlę na świecie `world`. `mod` = moduł pętli (realny lub zmutowany).
 * honors/blocked/warLimit liczone realnymi funkcjami z REAL (nie z kopii w teście).
 */
function runScenario(mod, world, cfg, opts = {}) {
  const obligations = REAL.allianceObligations([activeDeal(cfg.kind)], { type: 'attacked', victimOwnerId: VIC, aggressorOwnerId: ATT });
  const turn = cfg.turn;
  const eraOf = (o) => (o === ALLY ? cfg.allyEra : REAL.WAR_ERA_BRONZE);
  const deps = {
    isPlayer: () => false,
    isAtWar: (a, b) => world.isAtWar(a, b),
    blockedByWarRules: (allyId, targetId) => REAL.evaluateInterCivWarGate({
      turn,
      attackerEra: eraOf(allyId),
      attackerWarCount: world.warCount(allyId),
      targetIsPlayer: false,
      targetEra: REAL.WAR_ERA_BRONZE,
      targetWarCount: 0,
    }) !== 'ok',
    warLimitRefuses: opts.warLimitRefuses ? () => true : () => false,
    honors: (allyId, targetId, ob) => REAL.shouldHonorAllianceWarObligation({
      allyId, mustDeclareWarOn: targetId, attackerId: ATT, victimId: VIC,
      militaryRatio: cfg.sila,
      activeWarCount: world.warCount(allyId),
      peacefulArchetype: false,
      sojuszPelny: ob.sojuszPelny === true,
      pelnyAutomatyczny: opts.pelnyAutomatyczny !== false,
    }),
    onRefused: (allyId, targetId) => { world.refusals.push([allyId, targetId]); world.hints++; },
    onPlayerPending: (allyId) => { world.pending.push(allyId); },
    onJoin: (allyId, targetId, ob) => {
      world.joins.push([allyId, targetId, ob.sojuszPelny === true]);
      world.wars.add(world.key(allyId, targetId));
      world.hints++;
    },
  };
  return mod.runAllianceWarJoinLoop(obligations, [ATT, VIC], deps);
}

// Oczekiwany wynik komórki — NIEZALEŻNIE od kodu pętli, wg reguł z dispatchu:
//  - już w wojnie z celem -> 'juz_w_wojnie' (brak efektów)
//  - R2 Kamień: sojusznik z >= maxConcurrentWarsStone (1) wojnami już nie wchodzi
//  - R1: przed turą 40 nikt (AI) nie dołącza
//  - sojusz pełny (flaga ON) -> zawsze wchodzi
//  - sojusz obronny: wchodzi tylko przy zerowej liczbie wojen i silnym sojuszniku (N4, próg 0,55)
function expectedOutcome(cfg) {
  if (cfg.targetAlreadyAtWar) return 'juz_w_wojnie';
  if (cfg.allyEra === REAL.WAR_ERA_STONE && cfg.allyWars >= 1) return 'odmowa_r1r2';
  if (cfg.turn < 40) return 'odmowa_r1r2';
  if (cfg.kind === 'pelny') return 'dolacza';
  if (cfg.allyWars === 0 && cfg.sila >= 0.55) return 'dolacza';
  return 'odmowa_obowiazku';
}

function observedOutcome(cfg, world, joinedRet) {
  if (cfg.targetAlreadyAtWar) {
    return world.joins.length === 0 && world.refusals.length === 0 && joinedRet.includes(ALLY) ? 'juz_w_wojnie' : 'BLAD';
  }
  if (world.joins.length === 1 && world.joins[0][0] === ALLY) return 'dolacza';
  if (world.refusals.length === 1 && world.refusals[0][0] === ALLY) return 'odmowa_obowiazku';
  return 'odmowa_r1r2';
}

const CELLS = [];
for (const kind of ['pelny', 'obronny'])
for (const sila of [0.2, 2])
for (const allyWars of [0, 1])
for (const allyEra of [REAL.WAR_ERA_STONE, REAL.WAR_ERA_BRONZE])
for (const turn of [30, 50])
for (const targetAlreadyAtWar of [false, true])
  CELLS.push({ kind, sila, allyWars, allyEra, turn, targetAlreadyAtWar });

function runMatrix(mod) {
  let bad = 0;
  const detail = [];
  for (const cfg of CELLS) {
    const world = makeWorld(cfg);
    const joined = runScenario(mod, world, cfg);
    const got = observedOutcome(cfg, world, joined);
    const want = expectedOutcome(cfg);
    if (got !== want) { bad++; if (detail.length < 3) detail.push(JSON.stringify({ cfg, got, want })); }
  }
  return { bad, detail };
}

// ---------- (A) macierz ----------
console.log('\n--- (A) macierz 64 komórek: sojusz pełny/obronny x siła x wojny sojusznika x epoka x tura x cel ---');
{
  const r = runMatrix(REAL);
  assert(r.bad === 0, `macierz: ${CELLS.length} komórek, niezgodnych=${r.bad} ${r.detail.join(' | ')}`);
  console.log(`  komórek=${CELLS.length} niezgodnych=${r.bad}`);
  const counts = {};
  for (const cfg of CELLS) counts[expectedOutcome(cfg)] = (counts[expectedOutcome(cfg)] || 0) + 1;
  console.log('  rozkład oczekiwany:', JSON.stringify(counts));
}
// Flaga pełnego OFF: pełny zachowuje się jak obronny (N4) — sprawdzamy tylko słabego.
{
  const cfg = { kind: 'pelny', sila: 0.2, allyWars: 0, allyEra: REAL.WAR_ERA_BRONZE, turn: 50, targetAlreadyAtWar: false };
  const world = makeWorld(cfg);
  runScenario(REAL, world, cfg, { pelnyAutomatyczny: false });
  assert(world.joins.length === 0 && world.refusals.length === 1, 'flaga pełnego OFF: słaby sojusz pełny odmawia (N4)');
}

// ---------- (B) scenariusze ----------
console.log('\n--- (B) scenariusze pętli ---');
{
  // B1: sekwencja — po dołączeniu sojusznika 3 jego wojna widoczna dla kolejnego obowiązku (isAtWar).
  const cfg = { kind: 'pelny', sila: 2, allyWars: 0, allyEra: REAL.WAR_ERA_BRONZE, turn: 50, targetAlreadyAtWar: false };
  const world = makeWorld(cfg);
  const fakeOb = [
    { mustDeclareWarOn: VIC, obligatedAllies: [ALLY, ALLY], sojuszPelny: true },
  ];
  const deps = {
    isPlayer: () => false,
    isAtWar: (a, b) => world.isAtWar(a, b),
    blockedByWarRules: () => false,
    warLimitRefuses: () => false,
    honors: () => true,
    onRefused: () => { world.refusals.push(1); },
    onPlayerPending: () => { world.pending.push(1); },
    onJoin: (a, t) => { world.joins.push([a, t]); world.wars.add(world.key(a, t)); },
  };
  const j = REAL.runAllianceWarJoinLoop(fakeOb, [ATT, VIC], deps);
  assert(world.joins.length === 1, `B1: sojusznik wymieniony dwa razy dołącza tylko raz (joins=${world.joins.length})`);
  assert(j.includes(ALLY), 'B1: sojusznik w liście joined');
}
{
  // B2: sojusznik gracz (isPlayer) -> kolejka, bez onJoin.
  const world = makeWorld({ allyWars: 0 });
  const deps = {
    isPlayer: (id) => id === ALLY,
    isAtWar: () => false, blockedByWarRules: () => false, warLimitRefuses: () => false,
    honors: () => true,
    onRefused: () => { world.refusals.push(1); },
    onPlayerPending: (id) => { world.pending.push(id); },
    onJoin: () => { world.joins.push(1); },
  };
  REAL.runAllianceWarJoinLoop([{ mustDeclareWarOn: VIC, obligatedAllies: [ALLY], sojuszPelny: true }], [ATT, VIC], deps);
  assert(world.pending.length === 1 && world.joins.length === 0, 'B2: gracz trafia do kolejki, nie do onJoin');
}
{
  // B3: limit wojen odmawia -> brak onJoin i brak onRefused (limit nie jest odmową obowiązku).
  const cfg = { kind: 'pelny', sila: 2, allyWars: 0, allyEra: REAL.WAR_ERA_BRONZE, turn: 50, targetAlreadyAtWar: false };
  const world = makeWorld(cfg);
  runScenario(REAL, world, cfg, { warLimitRefuses: true });
  assert(world.joins.length === 0 && world.refusals.length === 0, 'B3: limit wojen -> ani dołączenie, ani odmowa obowiązku');
}
{
  // B4: pusta lista obowiązków -> brak efektów.
  const world = makeWorld({ allyWars: 0 });
  const j = REAL.runAllianceWarJoinLoop([], [ATT, VIC], { isPlayer: () => false, isAtWar: () => false, blockedByWarRules: () => false, warLimitRefuses: () => false, honors: () => true, onRefused: () => {}, onPlayerPending: () => {}, onJoin: () => {} });
  assert(j.length === 2, 'B4: pusta lista -> tylko startowe uczestniczki');
}

{
  // B5: ścieżka declared_war (sojusznik AGRESORA wypowiada wojnę celowi): obowiązek tylko dla sojuszu pełnego.
  const pelny = [{ id: 'p1', rodzaj: 'sojusz_pelny', strony: [ATT, ALLY], wygasaTura: null }];
  const obronny = [{ id: 'o1', rodzaj: 'sojusz_defensywny', strony: [ATT, ALLY], wygasaTura: null }];
  const obPelny = REAL.allianceObligations(pelny, { type: 'declared_war', declarerOwnerId: ATT, targetOwnerId: VIC });
  const obObronny = REAL.allianceObligations(obronny, { type: 'declared_war', declarerOwnerId: ATT, targetOwnerId: VIC });
  assert(obPelny.length === 1 && obPelny[0].sojuszPelny === true && obPelny[0].mustDeclareWarOn === VIC, 'B5: declared_war + sojusz pełny -> obowiązek z sojuszPelny=true');
  assert(obObronny.length === 0, 'B5: declared_war + sojusz obronny -> brak obowiązku (zachowanie bazowe)');
}

// ---------- (C) plan kar Wiarygodności ----------
console.log('\n--- (C) plan kar przy wejściu do wojny ---');
{
  const base = { retaliation: false, skipN2AllianceDefense: false, bezKary: false, hasAlliance: false, hasNap: false, truceBreach: false };
  const p1 = REAL.planDeclarationCredibility({ ...base, bezKary: true, hasAlliance: true, hasNap: true, truceBreach: true });
  assert(p1.n2Event === null && p1.truceBreachEvent === false, 'C1: sojusz pełny bez kary: brak N2 i brak zdarzenia rozejmu');
  assert(p1.markOffense === false, 'C1: sojusz pełny bez kary: brak ostatniePrzewinienieWobecNas (nie otwiera odwetu)');
  assert(p1.n1Zastosowany === true, 'C1: sojusz pełny bez kary: N1 oznaczone jako zastosowane (brak kary za pierwszy atak)');
  assert(p1.truceBreachResult === true, 'C1: zwracany truceBreach zachowany (zachowanie dotychczasowe)');
  const p2 = REAL.planDeclarationCredibility({ ...base, hasAlliance: true, hasNap: true });
  assert(p2.n2Event === 'zlamanie_paktu_sojusz' && p2.markOffense === true && p2.n1Zastosowany === false, 'C2: zwykłe wypowiedzenie z sojuszem: N2 sojusz + przewinienie + N1 niezastosowane');
  const p3 = REAL.planDeclarationCredibility({ ...base, hasNap: true });
  assert(p3.n2Event === 'zlamanie_paktu_nap', 'C3: zwykłe wypowiedzenie z NAP: N2 NAP');
  const p4 = REAL.planDeclarationCredibility({ ...base, skipN2AllianceDefense: true, hasAlliance: true });
  assert(p4.n2Event === null && p4.markOffense === true, 'C4: obowiązek obronny: brak N2, przewinienie zapisane (dotychczas)');
  const p5 = REAL.planDeclarationCredibility({ ...base, retaliation: true, hasAlliance: true, truceBreach: true });
  assert(p5.n2Event === null && p5.truceBreachEvent === false && p5.markOffense === false, 'C5: odwet: brak N2 i brak przewinienia (dotychczas)');
  const p6 = REAL.planDeclarationCredibility({ ...base, truceBreach: true });
  assert(p6.truceBreachEvent === true, 'C6: wypowiedzenie w oknie rozejmu: zdarzenie N2 NAP');
}

// ---------- (E) wojna epoki a sojusz — ZACHOWANIE OBECNE (decyzja 2026-11-22), nie wymóg z dispatchu ----------
console.log('\n--- (E) wojna epoki a sojusz (stan obecny w kodzie) ---');
{
  // E1: wojna epoki (eraWar) NIE jest blokowana przez sojusz (isWarTreatyBlocked -> false) — zgodnie z
  // R-WOJNA-EPOKA-SOJUSZ-NIE-BLOKUJE-Q1. Dispatch ALLY1B wymagał wykluczenia sojuszników z puli wojny
  // epoki: to KONFLIKT z decyzją właściciela; rozstrzyga właściciel (DECISION_REQUIRED w raporcie).
  assert(REAL.isWarTreatyBlocked({ eraWar: true, hasNap: false, peaceLocked: false, hasAlliance: true }) === true,
    'E1: wojna epoki + sojusz z celem JEST blokowana (Q119=A, R-EPOKA-SOJUSZ-CHRONI-CEL-Q1)');
  // E2: wojna zwykła — sojusz też nie blokuje (blokują NAP i blokada pokoju).
  assert(REAL.isWarTreatyBlocked({ eraWar: false, hasNap: false, peaceLocked: false, hasAlliance: true }) === false,
    'E2: wojna zwykła + sojusz bez NAP: nie blokowana (stan obecny)');
  assert(REAL.isWarTreatyBlocked({ eraWar: false, hasNap: true, peaceLocked: false, hasAlliance: false }) === true,
    'E3: wojna zwykła + NAP: blokowana (stan obecny)');
}

// ---------- (D) mutanty ----------
console.log('\n--- (D) mutanty pętli i planu (każdy musi zostać wykryty) ---');

function bundleFromPath(file) {
  const out = path.join(TMP, `mut-${Math.random().toString(36).slice(2)}.cjs`);
  esbuild.buildSync({ entryPoints: [file], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent' });
  return require(out);
}

/** Zestaw sprawdzeń pętli: macierz (A) + scenariusze (B). true = zestaw wykrył błąd. */
function loopSuiteFails(mod) {
  try {
    if (runMatrix(mod).bad > 0) return true;
    const w1 = makeWorld({ allyWars: 0 });
    const fake = [{ mustDeclareWarOn: VIC, obligatedAllies: [ALLY, ALLY], sojuszPelny: true }];
    const j = mod.runAllianceWarJoinLoop(fake, [ATT, VIC], {
      // isAtWar stały (false): wykrywa brak zapisu `joined` po dołączeniu (M6) — drugi obowiązek dla tego
      // samego sojusznika nie może dołączyć ponownie, a wynik musi zawierać sojusznika.
      isPlayer: () => false, isAtWar: () => false, blockedByWarRules: () => false,
      warLimitRefuses: () => false, honors: () => true, onRefused: () => { w1.refusals.push(1); },
      onPlayerPending: () => { w1.pending.push(1); },
      onJoin: (a, t) => { w1.joins.push([a, t]); w1.wars.add(w1.key(a, t)); },
    });
    if (w1.joins.length !== 1 || !j.includes(ALLY)) return true;
    const w2 = makeWorld({ allyWars: 0 });
    mod.runAllianceWarJoinLoop([{ mustDeclareWarOn: VIC, obligatedAllies: [ALLY], sojuszPelny: true }], [ATT, VIC], {
      isPlayer: (id) => id === ALLY, isAtWar: () => false, blockedByWarRules: () => false, warLimitRefuses: () => false,
      honors: () => true, onRefused: () => { w2.refusals.push(1); }, onPlayerPending: (id) => { w2.pending.push(id); },
      onJoin: () => { w2.joins.push(1); },
    });
    if (w2.pending.length !== 1 || w2.joins.length !== 0) return true;
    const w3 = makeWorld({ allyWars: 0 });
    const cfg3 = { kind: 'pelny', sila: 2, allyWars: 0, allyEra: REAL.WAR_ERA_BRONZE, turn: 50, targetAlreadyAtWar: false };
    runScenario(mod, w3, cfg3, { warLimitRefuses: true });
    if (w3.joins.length !== 0 || w3.refusals.length !== 0) return true;
    return false;
  } catch (e) {
    return true; // zepsuty moduł = wykryty
  }
}

/** Zestaw sprawdzeń planu (C). true = wykrył błąd. */
function planSuiteFails(mod) {
  try {
    const base = { retaliation: false, skipN2AllianceDefense: false, bezKary: false, hasAlliance: false, hasNap: false, truceBreach: false };
    const p1 = mod.planDeclarationCredibility({ ...base, bezKary: true, hasAlliance: true, hasNap: true, truceBreach: true });
    if (p1.n2Event !== null || p1.truceBreachEvent || p1.markOffense !== false || p1.n1Zastosowany !== true) return true;
    const p2 = mod.planDeclarationCredibility({ ...base, hasAlliance: true, hasNap: true });
    if (p2.n2Event !== 'zlamanie_paktu_sojusz' || p2.markOffense !== true || p2.n1Zastosowany !== false) return true;
    const p5 = mod.planDeclarationCredibility({ ...base, retaliation: true, hasAlliance: true, truceBreach: true });
    if (p5.n2Event !== null || p5.truceBreachEvent || p5.markOffense !== false) return true;
    const p6 = mod.planDeclarationCredibility({ ...base, truceBreach: true });
    if (!p6.truceBreachEvent) return true;
    return false;
  } catch (e) {
    return true;
  }
}

const LOOP_MUTANTS = [
  ['M1 bez gałęzi już-w-wojnie', '      if (deps.isAtWar(allyId, ob.mustDeclareWarOn)) {\n        joined.push(allyId);\n        continue;\n      }', ''],
  ['M2 bez bramki R1/R2', '      if (deps.blockedByWarRules(allyId, ob.mustDeclareWarOn)) continue;', ''],
  ['M3 bez limitu wojen', '      if (deps.warLimitRefuses(allyId, ob.mustDeclareWarOn)) continue;', ''],
  ['M4 obowiązek ignorowany (honors pominięte)', '      if (!deps.honors(allyId, ob.mustDeclareWarOn, ob)) {', '      if (false) {'],
  ['M5 gracz dołączany zamiast kolejki', '      if (deps.isPlayer(allyId)) {\n        deps.onPlayerPending(allyId, ob);\n        continue;\n      }', ''],
  ['M6 brak zapisu dołączonego (joined)', '      joined.push(allyId);\n    }\n  }\n  return joined;', '    }\n  }\n  return joined;'],
  ['M7 odmowa bez onRefused', '        deps.onRefused(allyId, ob.mustDeclareWarOn, ob);', ''],
];
for (const [name, from, to] of LOOP_MUTANTS) {
  if (!LOOP_SRC.includes(from)) { assert(false, `mutant ${name}: fragment nie znaleziony`); continue; }
  const file = path.join(TMP, `loop-${Math.random().toString(36).slice(2)}.ts`);
  fs.writeFileSync(file, LOOP_SRC.replace(from, to), 'utf8');
  const detected = loopSuiteFails(bundleFromPath(file));
  assert(detected, `mutant ${name} wykryty`);
  console.log(`  ${detected ? 'WYKRYTY' : 'PRZEGAPIONY'}  ${name}`);
}

const PLAN_MUTANTS = [
  ['P1 bezKary ignorowane', 'if (inp.bezKary) {', 'if (false) {'],
  ['P2 przewinienie zawsze zapisane', 'markOffense: !inp.retaliation,', 'markOffense: true,'],
  ['P3 N1 nie oznaczone przy bezKary', '      n1Zastosowany: true,\n      truceBreachResult', '      n1Zastosowany: false,\n      truceBreachResult'],
  ['P4 N2 zawsze pominięte', '  if (!skipN2) {', '  if (false) {'],
];
for (const [name, from, to] of PLAN_MUTANTS) {
  if (!PLAN_SRC.includes(from)) { assert(false, `mutant ${name}: fragment nie znaleziony`); continue; }
  const file = path.join(TMP, `plan-${Math.random().toString(36).slice(2)}.ts`);
  fs.writeFileSync(file, PLAN_SRC.replace(from, to), 'utf8');
  const detected = planSuiteFails(bundleFromPath(file));
  assert(detected, `mutant ${name} wykryty`);
  console.log(`  ${detected ? 'WYKRYTY' : 'PRZEGAPIONY'}  ${name}`);
}

console.log(`\n========================================\nalliance-war-join-loop-test: ${passed} passed, ${failed} failed`);
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) { /* sprzątanie */ }
process.exit(failed > 0 ? 1 : 0);
