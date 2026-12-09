'use strict';
/**
 * endturn-heal-flush-not-clear-q1-behav-test.cjs
 *
 * R-WEB-ENDTURN-HEAL-STUCK-PREBATTLE-FLUSH-NOT-CLEAR-Q1 -- test WYKONAWCZY (zarzut 1 Evaluatora:
 * pin tekstowy nie wystarcza). Wyciąga PRAWDZIWE ciało healStuckDeferredPreBattleQueueOnEndTurnAttempt
 * i flushDeferredPreBattleSafely z gra/src/main.ts, transpiluje je (esbuild) i uruchamia z
 * PRAWDZIWĄ kolejką ui/preBattle.ts (bundel esbuild + jsdom). Zegar fałszywy (Date.now).
 *
 * Scenariusze:
 *  S1 (endTurnInProgress + wiek >8 s, brak audiencji/sceny): healStuck NIE kasuje kolejki, NIE
 *     pokazuje ekranu w trakcie tury świata; po zakończeniu tury (endTurnInProgress=false) kolejne
 *     wejście pokazuje zaległą bitwę (WOJNA1) -- bitwa nie znika po cichu.
 *  S2 (battleUiResolving + wiek >8 s): healStuck nie rusza kolejki ani nie otwiera ekranu.
 *  S3 (kontrola, zwykła ścieżka, wiek >8 s, flush otwiera ekran): ekran pokazany, kolejka pusta,
 *     brak ostrzeżenia o czyszczeniu.
 *  S4 (kontrola, wiek <=8 s, bitwa w kolejce, nie otwarta): healStuck nie czyści (brak wpisu
 *     clearing), zachowuje kolejkę.
 *
 * Mutacje (każda musi czerwienić test):
 *  M1 usunięty strażnik `if (endTurnInProgress) return;`  -> S1 czerwony (kasowanie w turze)
 *  M2 usunięty strażnik `if (battleUiResolving) return;`   -> S2 czerwony
 *  M3 odwrócony warunek flushu (`if (endTurnInProgress) flush`) -> S1 czerwony (ekran w turze)
 *
 * Usage (z gra/): node tools/endturn-heal-flush-not-clear-q1-behav-test.cjs [ścieżka/main.ts]
 */
const fs = require('fs');
const path = require('path');

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { fail++; console.error('  FAIL ' + label); }
}

const GRA = path.join(__dirname, '..');
const REPO = path.join(GRA, '..');
const MAIN_PATH = process.argv[2] ? path.resolve(process.argv[2]) : path.join(GRA, 'src', 'main.ts');
const MAIN_SRC = fs.readFileSync(MAIN_PATH, 'utf8');

// ---------------------------------------------------------------------------
// Wycinanie ciał funkcji (wcięcie 4 spacje = poziom bootstrapu main.ts)
// ---------------------------------------------------------------------------
function extractFn(src, header) {
  const start = src.indexOf(header);
  if (start < 0) throw new Error('brak sygnatury: ' + header);
  const endMarker = '\n    }\n';
  const end = src.indexOf(endMarker, start);
  if (end < 0) throw new Error('brak końca funkcji: ' + header);
  return src.slice(start, end + endMarker.length - 1);
}

const HEAL_SIG = 'function healStuckDeferredPreBattleQueueOnEndTurnAttempt(): void {';
const FLUSH_SIG = 'function flushDeferredPreBattleSafely(where: string): void {';

function buildFactory(mainSrc) {
  const esbuild = require(path.join(GRA, 'node_modules', 'esbuild'));
  const body = [extractFn(mainSrc, FLUSH_SIG), extractFn(mainSrc, HEAL_SIG)].join('\n\n');
  const prog = `
function __factory(deps: any) {
  const { hasPendingAutoPreBattle, isPreBattleOpen, hidePreBattle, flushDeferredAutoPreBattle,
    clearDeferredAutoPreBattleQueue, oldestPendingAutoPreBattleAgeMs, isDiplomacyAudienceOpen,
    isArmyMergePanelOpen, isTechDiscoveryNoticeOpen, isBattleSceneOpen, isPostBattleSummaryOpen,
    console } = deps;
  let endTurnInProgress: any = false;
  let battleUiResolving: any = false;
  let aiTurnAwaitingBattle: any = false;
  let aiCmdResume: any = null;
  ${body}
  return {
    heal: healStuckDeferredPreBattleQueueOnEndTurnAttempt,
    S: {
      get endTurnInProgress() { return endTurnInProgress; }, set endTurnInProgress(v: any) { endTurnInProgress = v; },
      get battleUiResolving() { return battleUiResolving; }, set battleUiResolving(v: any) { battleUiResolving = v; },
      get aiTurnAwaitingBattle() { return aiTurnAwaitingBattle; },
      get aiCmdResume() { return aiCmdResume; },
    },
  };
}
`;
  const js = esbuild.transformSync(prog, { loader: 'ts' }).code;
  return new Function(js + '\nreturn __factory;')();
}

// ---------------------------------------------------------------------------
// Prawdziwy bundel ui/preBattle.ts + jsdom
// ---------------------------------------------------------------------------
const TMP = path.join(__dirname, '.endturn-heal-q1-stubs');
const ENTRY = path.join(__dirname, '.endturn-heal-q1-entry.ts');
const OUT = path.join(__dirname, '.endturn-heal-q1-bundle.cjs');

async function loadPreBattle() {
  const esbuild = require(path.join(GRA, 'node_modules', 'esbuild'));
  const { JSDOM } = require('jsdom');
  fs.mkdirSync(TMP, { recursive: true });
  const stub = (name, text) => { const p = path.join(TMP, name); fs.writeFileSync(p, text, 'utf8'); return p; };
  const brand = stub('brand.ts', ['terrainIconSvg','civIconSvg','brandIconSvg','unitIconSvg']
    .map(n => `export function ${n}() { return ''; }`).join('\n'));
  const leader = stub('leader.ts', "export function leaderPortraitUrl() { return null; }\nexport function leaderName() { return ''; }\n");
  const audio = stub('audio.ts', 'export function startPreBattleMusic() {}\nexport function stopPreBattleMusic() {}\n');
  const hud = stub('hud.ts', 'export function setArmyStackHudSuppressed() {}\n');
  fs.writeFileSync(ENTRY, [
    'export {',
    '  showPreBattle, hidePreBattle, isPreBattleOpen, configurePreBattle, flushDeferredAutoPreBattle,',
    '  hasPendingAutoPreBattle, oldestPendingAutoPreBattleAgeMs, clearDeferredAutoPreBattleQueue,',
    "} from '../src/ui/preBattle.ts';",
  ].join('\n'), 'utf8');
  await esbuild.build({
    entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', outfile: OUT,
    absWorkingDir: GRA, logLevel: 'silent',
    plugins: [{
      name: 'stub-heal-q1',
      setup(build) {
        build.onResolve({ filter: /icons\/brandAssets$/ }, () => ({ path: brand }));
        build.onResolve({ filter: /scienceOwlIcon$/ }, () => ({ path: brand }));
        build.onResolve({ filter: /leaderPortraits$/ }, () => ({ path: leader }));
        build.onResolve({ filter: /muzyka-antyczna$/ }, () => ({ path: audio }));
        build.onResolve({ filter: /hud$/ }, () => ({ path: hud }));
      },
    }],
  });
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>');
  global.document = dom.window.document;
  global.window = dom.window;
  global.HTMLElement = dom.window.HTMLElement;
  global.KeyboardEvent = dom.window.KeyboardEvent;
  return require(OUT);
}

// Fałszywy zegar (Date.now) -- wiek kolejki sterowany ręcznie.
const clock = { now: 1000000 };
Date.now = () => clock.now;

function resetPre(PB) {
  PB.configurePreBattle({ isOtherEndTurnModalOpen: () => false });
  PB.hidePreBattle();
  PB.clearDeferredAutoPreBattleQueue();
}

function battleInfo(label) {
  return {
    atakujacy: { nazwa: 'Barbarzyncy', ownerId: 99, units: [{ nazwa: 'Wojownik', kategoria: 'Wrecz', hp: 10, maxHp: 10, atak: 5 }] },
    obronca: { nazwa: 'Osada', ownerId: 0, units: [{ nazwa: 'Milicja', kategoria: 'Wrecz', hp: 8, maxHp: 8, atak: 2 }] },
    teren: 'Rownina', szanseAtkPct: 30, miejsce: 'Bitwa ' + label, tura: 43, canRetreat: false,
  };
}
const cb = () => ({ onAuto: () => {}, onBattlefield: () => {}, onCancel: () => {} });
const screenLabel = () => {
  const t = document.querySelector('.pb-ttl');
  const m = /Bitwa ([A-Za-z0-9]+)/.exec(t ? (t.textContent || '') : '');
  return m ? m[1] : null;
};

// Kolejka z jedną odłożoną bitwą (audiencja otwarta przy zgłoszeniu), audiencja zamknięta BEZ flusha.
function orphanQueue(PB, label, env) {
  env.audience = true;
  PB.showPreBattle(battleInfo(label), cb(), { auto: true });
  env.audience = false;
}

function makeEnv(PB, factory) {
  const logs = [];
  const env = { audience: false, scene: false, warns: logs };
  PB.configurePreBattle({ isOtherEndTurnModalOpen: () => env.audience });
  const inst = factory({
    hasPendingAutoPreBattle: PB.hasPendingAutoPreBattle,
    isPreBattleOpen: PB.isPreBattleOpen,
    hidePreBattle: PB.hidePreBattle,
    flushDeferredAutoPreBattle: PB.flushDeferredAutoPreBattle,
    clearDeferredAutoPreBattleQueue: PB.clearDeferredAutoPreBattleQueue,
    oldestPendingAutoPreBattleAgeMs: PB.oldestPendingAutoPreBattleAgeMs,
    isDiplomacyAudienceOpen: () => env.audience,
    isArmyMergePanelOpen: () => false,
    isTechDiscoveryNoticeOpen: () => false,
    isBattleSceneOpen: () => env.scene,
    isPostBattleSummaryOpen: () => false,
    console: { log: () => {}, error: () => {}, warn: (...a) => { logs.push(a.map(x => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ')); } },
  });
  env.heal = inst.heal;
  env.S = inst.S;
  return env;
}

// ---------------------------------------------------------------------------
// Scenariusze
// ---------------------------------------------------------------------------
function scenarioS1(PB, factory) {
  resetPre(PB);
  const env = makeEnv(PB, factory);
  orphanQueue(PB, 'WOJNA1', env);
  clock.now += 9000;                          // wiek > 8000 ms
  const r = {};
  env.S.endTurnInProgress = true;             // trwa tura świata
  env.heal();
  r.queuedInTurn = PB.hasPendingAutoPreBattle();
  r.screenInTurn = PB.isPreBattleOpen();
  r.clearedInTurn = env.warns.some(w => /clearing/.test(w));
  env.S.endTurnInProgress = false;            // tura się skończyła (finally flush)
  env.heal();
  r.screenAfter = screenLabel();
  return r;
}

function scenarioS2(PB, factory) {
  resetPre(PB);
  const env = makeEnv(PB, factory);
  orphanQueue(PB, 'WOJNA1', env);
  clock.now += 9000;
  env.S.battleUiResolving = true;             // bitwa rozstrzygana właśnie teraz
  env.heal();
  return {
    queued: PB.hasPendingAutoPreBattle(),
    screen: PB.isPreBattleOpen(),
    cleared: env.warns.some(w => /clearing/.test(w)),
  };
}

function scenarioS3(PB, factory) {
  resetPre(PB);
  const env = makeEnv(PB, factory);
  orphanQueue(PB, 'WOJNA1', env);
  clock.now += 9000;
  env.heal();                                  // zwykła ścieżka: flush otwiera ekran
  return {
    screen: screenLabel(),
    queued: PB.hasPendingAutoPreBattle(),
    cleared: env.warns.some(w => /clearing/.test(w)),
  };
}

function scenarioS4(PB, factory) {
  resetPre(PB);
  const env = makeEnv(PB, factory);
  orphanQueue(PB, 'WOJNA1', env);
  env.audience = true;                         // audiencja otwarta: flush no-op, wiek świeży
  clock.now += 2000;
  env.heal();
  return {
    queued: PB.hasPendingAutoPreBattle(),
    screen: PB.isPreBattleOpen(),
    cleared: env.warns.some(w => /clearing/.test(w)),
  };
}

async function main() {
  console.log('== endturn-heal-flush-not-clear-q1-behav-test (R-WEB-ENDTURN-HEAL-STUCK-PREBATTLE-FLUSH-NOT-CLEAR-Q1) ==');
  console.log('  main: ' + path.relative(REPO, MAIN_PATH));
  const factory = buildFactory(MAIN_SRC);
  const PB = await loadPreBattle();

  const s1 = scenarioS1(PB, factory);
  ok(s1.queuedInTurn === true, '[S1a] w trakcie tury świata zaległa bitwa NIE jest kasowana');
  ok(s1.screenInTurn === false, '[S1b] w trakcie tury świata ekran bitwy NIE jest pokazywany');
  ok(s1.clearedInTurn === false, '[S1c] brak ostrzeżenia o czyszczeniu w trakcie tury');
  ok(s1.screenAfter === 'WOJNA1', '[S1d] po zakończeniu tury zaległa bitwa WOJNA1 jest pokazana (nie znika po cichu)');

  const s2 = scenarioS2(PB, factory);
  ok(s2.queued === true && s2.screen === false && s2.cleared === false,
    '[S2] battleUiResolving: kolejka zachowana, brak ekranu, brak czyszczenia');

  const s3 = scenarioS3(PB, factory);
  ok(s3.screen === 'WOJNA1' && s3.queued === false && s3.cleared === false,
    '[S3] kontrola: zwykła ścieżka pokazuje WOJNA1 (flush), kolejka pusta, bez czyszczenia');

  const s4 = scenarioS4(PB, factory);
  ok(s4.queued === true && s4.cleared === false,
    '[S4] kontrola: wiek <=8 s z audiencją otwartą -- kolejka zachowana, bez czyszczenia');

  // Czyszczenie tymczasowych plików bundla.
  for (const p of [ENTRY, OUT]) { try { fs.unlinkSync(p); } catch { /* brak */ } }
  try { for (const f of fs.readdirSync(TMP)) fs.unlinkSync(path.join(TMP, f)); fs.rmdirSync(TMP); } catch { /* brak */ }

  console.log(`endturn-heal-flush-not-clear-q1-behav-test: pass=${pass} fail=${fail}`);
  if (fail > 0) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
