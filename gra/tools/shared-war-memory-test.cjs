'use strict';
/**
 * shared-war-memory-test.cjs — R-WEB-DIPLO-AI-SHARED-WAR-MEMORY-Q1 (Q115=B).
 * Pamięć wspólnej wojny ("towarzysze broni"): premia Zaufania po zakończonej wspólnej wojnie,
 * zanik wykładniczy, próg długiej wojny, zapis/wczytanie pola, haki w silniku.
 *
 * Warstwy:
 *  A. parametry z gra/data/shared-war-memory-params.json;
 *  B. czysta funkcja premii (start, połowa zaniku, maks., zero po czasie, bez ujemnych tur);
 *  C. zapis pary po zakończeniu wojny (próg długiej wojny, kolejność pary, brak pary a=b);
 *  D. tura zaniku: różnice bez kumulacji, sumaryczny zanik do 0, usunięcie wpisu;
 *  E. clamp Zaufania 0–100;
 *  F. eksport/import (round-trip, stare zapisy bez pola = pusty stan, śmieci odfiltrowane);
 *  G. magazyn modułowy (note/tick/get/reset);
 *  H. okablowanie: diplomacy-shared-war-proposal.ts (haczyk końca epizodu), main.ts (hak, zanik,
 *     zapis/odczyt, reset przy nowej grze), save.ts (pole opcjonalne).
 *
 * Nadpisanie ścieżek (testy czerwony→zielony i mutacje):
 *   MEM_TS=<shared-war-memory.ts>  MEM_MAIN_TS=<main.ts>  MEM_SAVE_TS=<save.ts>  MEM_PROP_TS=<diplomacy-shared-war-proposal.ts>
 * Run: node tools/shared-war-memory-test.cjs
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const ENTRY = process.env.MEM_TS ? path.resolve(process.env.MEM_TS) : path.resolve(ROOT, 'src', 'game', 'shared-war-memory.ts');
const MAIN_TS = process.env.MEM_MAIN_TS ? path.resolve(process.env.MEM_MAIN_TS) : path.resolve(ROOT, 'src', 'main.ts');
const SAVE_TS = process.env.MEM_SAVE_TS ? path.resolve(process.env.MEM_SAVE_TS) : path.resolve(ROOT, 'src', 'game', 'save.ts');
const PROP_TS = process.env.MEM_PROP_TS ? path.resolve(process.env.MEM_PROP_TS) : path.resolve(ROOT, 'src', 'game', 'diplomacy-shared-war-proposal.ts');
const PARAMS_JSON = path.resolve(ROOT, 'data', 'shared-war-memory-params.json');

let pass = 0;
let fail = 0;
function eq(name, got, want) {
  const ok = Object.is(got, want) || JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
}
function check(name, fn) {
  try { fn(); pass++; console.log(`PASS: ${name}`); }
  catch (e) { fail++; console.log(`FAIL: ${name}: ${e && e.message ? e.message.split('\n')[0] : e}`); }
}
function assertTrue(name, cond) { if (!cond) throw new Error(name); }

function loadTs(file) {
  const src = fs.readFileSync(file, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019, esModuleInterop: true, resolveJsonModule: true },
    fileName: file,
  }).outputText;
  const mod = new Module(file, module);
  mod.filename = file;
  mod.paths = Module._nodeModulePaths(path.dirname(file));
  mod._compile(out, file);
  return mod.exports;
}

// ---- A. parametry ----
const rawParams = JSON.parse(fs.readFileSync(PARAMS_JSON, 'utf8'));
let M = null;
try { M = loadTs(ENTRY); } catch (e) {
  console.log(`FAIL: wczytanie ${ENTRY}: ${e.message.split('\n')[0]}`);
  fail++;
}

check('A: parametry w JSON (premia/polokres/maks/próg)', () => {
  assertTrue('pola', ['premia', 'polokresZaniku', 'maks', 'progDlugiejWojny'].every(k => typeof rawParams[k] === 'number'));
  assertTrue('polokres rzędu 100+', rawParams.polokresZaniku >= 100);
});

if (M) {
  const P = M.SHARED_WAR_MEMORY_PARAMS;
  check('A: moduł czyta JSON', () => {
    eq('premia', P.premia, rawParams.premia);
    eq('polokres', P.polokresZaniku, rawParams.polokresZaniku);
    eq('maks', P.maks, rawParams.maks);
    eq('prog', P.progDlugiejWojny, rawParams.progDlugiejWojny);
  });

  // ---- B. premia ----
  check('B: premia w chwili zakończenia = premia', () => eq('t0', M.sharedWarMemoryBonus(0), Math.min(P.maks, P.premia)));
  check('B: po półokresie premia spada o połowę', () => {
    eq('half', M.sharedWarMemoryBonus(P.polokresZaniku), Math.round(Math.min(P.maks, P.premia) / 2));
  });
  check('B: monotonicznie malejąca', () => {
    let prev = Infinity;
    for (let t = 0; t <= 2000; t += 7) {
      const v = M.sharedWarMemoryBonus(t);
      assertTrue(`t=${t} rośnie (${v}>${prev})`, v <= prev);
      prev = v;
    }
  });
  check('B: maks. ogranicza premię', () => {
    eq('cap', M.sharedWarMemoryBonus(0, { premia: 50, polokresZaniku: 100, maks: 15, progDlugiejWojny: 1 }), 15);
  });
  check('B: ujemne/NaN tury = 0', () => {
    eq('neg', M.sharedWarMemoryBonus(-3), 0);
    eq('nan', M.sharedWarMemoryBonus(NaN), 0);
  });
  check('B: po długim czasie premia = 0 (zanik zupełny)', () => eq('long', M.sharedWarMemoryBonus(100000), 0));

  // ---- C. zapis ----
  check('C: krótka wojna (< próg) nie zostawia śladu', () => {
    const st = M.recordSharedWarMemory({}, 1, 2, 50, P.progDlugiejWojny - 1);
    eq('short', Object.keys(st).length, 0);
  });
  check('C: długa wojna zapisuje parę (klucz lo-hi, applied 0)', () => {
    const st = M.recordSharedWarMemory({}, 5, 2, 50, P.progDlugiejWojny);
    eq('key', Object.keys(st), ['2-5']);
    eq('entry', st['2-5'], { endTurn: 50, applied: 0 });
  });
  check('C: para a=b nie zapisuje', () => eq('self', Object.keys(M.recordSharedWarMemory({}, 3, 3, 50, 99)).length, 0));
  check('C: ponowny koniec nadpisuje turą najnowszą', () => {
    const s1 = M.recordSharedWarMemory({}, 1, 2, 50, 20);
    const s2 = M.recordSharedWarMemory(s1, 1, 2, 90, 20);
    eq('endTurn', s2['1-2'].endTurn, 90);
  });

  check('C: ponowny koniec zachowuje już naliczoną premię (applied)', () => {
    let st = M.recordSharedWarMemory({}, 1, 2, 0, 20);
    st = M.tickSharedWarMemory(st, 0).state;
    const before = st['1-2'].applied;
    eq('przed>0', before > 0, true);
    st = M.recordSharedWarMemory(st, 1, 2, 10, 20);
    eq('applied zachowane', st['1-2'].applied, before);
    eq('endTurn nowy', st['1-2'].endTurn, 10);
  });
  check('C: dwie wojny pary w pełnym zaniku wracają do bazy Zaufania (bez zawyżenia)', () => {
    const base = 40;
    let trust = base;
    const apply = (r) => {
      for (const d of r.deltas) if (d.a === 1 && d.b === 2) trust = M.applySharedWarMemoryTrust(trust, d.delta);
      return r.state;
    };
    let st = M.recordSharedWarMemory({}, 1, 2, 0, 20);
    for (let t = 0; t <= 5; t++) st = apply(M.tickSharedWarMemory(st, t));
    st = M.recordSharedWarMemory(st, 1, 2, 5, 20);
    for (let t = 6; t <= 6000; t++) st = apply(M.tickSharedWarMemory(st, t));
    eq('zaufanie po zaniku = baza', trust, base);
    eq('wpis usuniety', Object.keys(st).length, 0);
  });
  check('C: suma naliczeń pary nigdy nie przekracza min(maks, premia) przy kilku wojnach', () => {
    const cap = Math.min(P.maks, P.premia);
    let st = {};
    let applied = 0;
    const ends = [0, 3, 7, 40];
    let ei = 0;
    for (let t = 0; t <= 800; t++) {
      while (ei < ends.length && ends[ei] === t) { st = M.recordSharedWarMemory(st, 1, 2, t, 20); ei++; }
      const r = M.tickSharedWarMemory(st, t);
      for (const d of r.deltas) applied += d.delta;
      st = r.state;
      assertTrue(`t=${t} suma ${applied} > cap ${cap}`, applied <= cap);
    }
    eq('net po zaniku', applied, 0);
  });

  // ---- D. zanik ----
  check('D: pierwsza tura po zapisie nalicza pełną premię', () => {
    const st = M.recordSharedWarMemory({}, 1, 2, 100, 20);
    const r = M.tickSharedWarMemory(st, 100);
    eq('delta', r.deltas, [{ a: 1, b: 2, delta: Math.round(Math.min(P.maks, P.premia)) }]);
    eq('applied', r.state['1-2'].applied, Math.round(Math.min(P.maks, P.premia)));
  });
  check('D: kolejna tura nalicza tylko różnicę (bez kumulacji)', () => {
    const st = M.recordSharedWarMemory({}, 1, 2, 100, 20);
    const r1 = M.tickSharedWarMemory(st, 100);
    const r2 = M.tickSharedWarMemory(r1.state, 101);
    const d2 = r2.deltas.length ? r2.deltas[0].delta : 0;
    assertTrue('delta ujemna lub zero w zaniku', d2 <= 0);
    eq('suma-applied', r2.state['1-2'].applied, M.sharedWarMemoryBonus(1));
  });
  check('D: suma różnic = aktualna premia (brak dryfu)', () => {
    let st = M.recordSharedWarMemory({}, 1, 2, 0, 20);
    let sum = 0;
    for (let t = 0; t <= 600; t++) {
      const r = M.tickSharedWarMemory(st, t);
      for (const d of r.deltas) if (d.a === 1 && d.b === 2) sum += d.delta;
      st = r.state;
      eq(`sum@${t}`, sum, st['1-2'] ? st['1-2'].applied : 0);
    }
  });
  check('D: po zaniku wpis znika, a cofnięcie równa się naliczonemu', () => {
    let st = M.recordSharedWarMemory({}, 1, 2, 0, 20);
    let sum = 0;
    for (let t = 0; t <= 5000; t++) {
      const r = M.tickSharedWarMemory(st, t);
      for (const d of r.deltas) sum += d.delta;
      st = r.state;
    }
    eq('gone', Object.keys(st).length, 0);
    eq('net-zero', sum, 0);
  });

  // ---- E. clamp ----
  check('E: Zaufanie clamp do 100', () => eq('hi', M.applySharedWarMemoryTrust(95, 20), 100));
  check('E: Zaufanie clamp do 0', () => eq('lo', M.applySharedWarMemoryTrust(5, -20), 0));
  check('E: zwykła zmiana bez clampu', () => eq('mid', M.applySharedWarMemoryTrust(40, 7), 47));

  // ---- F. zapis/wczytanie ----
  check('F: round-trip eksport/import', () => {
    const st = M.recordSharedWarMemory({}, 4, 9, 77, 30);
    eq('rt', M.importSharedWarMemory(JSON.parse(JSON.stringify(M.exportSharedWarMemory(st)))), st);
  });
  check('F: stary zapis bez pola = pusty stan', () => {
    eq('undef', M.importSharedWarMemory(undefined), {});
    eq('null', M.importSharedWarMemory(null), {});
    eq('array', M.importSharedWarMemory([1, 2]), {});
  });
  check('F: śmieci w zapisie są odfiltrowane', () => {
    const got = M.importSharedWarMemory({ '1-2': { endTurn: 3, applied: 4 }, 'xx': { endTurn: 1, applied: 1 }, '3-4': { endTurn: 'a', applied: 1 } });
    eq('filter', got, { '1-2': { endTurn: 3, applied: 4 } });
  });

  // ---- G. magazyn modułowy ----
  check('G: magazyn note/tick/get/reset', () => {
    M.resetSharedWarMemory();
    eq('empty', M.getSharedWarMemoryState(), {});
    eq('note-short', M.noteSharedWarEnded(1, 2, 10, 1), false);
    eq('note-long', M.noteSharedWarEnded(2, 1, 10, P.progDlugiejWojny), true);
    eq('keys', Object.keys(M.getSharedWarMemoryState()), ['1-2']);
    const d = M.tickSharedWarMemoryStore(10);
    eq('tick-delta', d, [{ a: 1, b: 2, delta: Math.round(Math.min(P.maks, P.premia)) }]);
    M.setSharedWarMemoryState({ '5-6': { endTurn: 1, applied: 2 } });
    eq('set', M.getSharedWarMemoryState(), { '5-6': { endTurn: 1, applied: 2 } });
    M.resetSharedWarMemory();
    eq('reset', M.getSharedWarMemoryState(), {});
  });
}

// ---- H. okablowanie ----
const read = (f) => fs.readFileSync(f, 'utf8');
check('H: haczyk końca epizodu w diplomacy-shared-war-proposal.ts', () => {
  const src = read(PROP_TS);
  assertTrue('hook set', /export function setSharedWarEpisodeEndedHook/.test(src));
  assertTrue('prune woła hak dla zakończonych', /_episodeEndedHook\(key\)/.test(src));
  assertTrue('start tury z klucza', /export function sharedWarEpisodeStartTurn/.test(src));
});
check('H: main.ts rejestruje hak końca wojny (zapis pamięci)', () => {
  const src = read(MAIN_TS);
  assertTrue('setSharedWarEpisodeEndedHook', /setSharedWarEpisodeEndedHook\(\(key\) =>/.test(src));
  assertTrue('noteSharedWarEnded(a, b, turn, turn - start)', /noteSharedWarEnded\(a, b, turn, turn - start\)/.test(src));
  assertTrue('bez barbarzyńców i miast-państw', /isBarbarian\(a\) \|\| isBarbarian\(b\) \|\| isCityStateOwner\(a\) \|\| isCityStateOwner\(b\)/.test(src));
});
check('H: main.ts stosuje zanik premii co turę', () => {
  const src = read(MAIN_TS);
  assertTrue('tick', /for \(const d of tickSharedWarMemoryStore\(turn\)\)/.test(src));
  assertTrue('zastosowanie clamp', /applySharedWarMemoryTrust\(memRel\.zaufanie, d\.delta\)/.test(src));
});
check('H: main.ts zapisuje i wczytuje pole sharedWarMemory', () => {
  const src = read(MAIN_TS);
  assertTrue('export', /sharedWarMemory: getSharedWarMemoryState\(\)/.test(src));
  assertTrue('import', /setSharedWarMemoryState\(importSharedWarMemory\(saved\.sharedWarMemory\)\)/.test(src));
});
check('H: main.ts czyści pamięć przy nowej grze/wczytaniu (6 miejsc)', () => {
  const n = (read(MAIN_TS).match(/resetSharedWarMemory\(\);/g) || []).length;
  assertTrue(`liczba resetów = ${n}`, n >= 6);
});
check('H: save.ts ma opcjonalne pole i parse z fallbackiem undefined', () => {
  const src = read(SAVE_TS);
  assertTrue('typ', /sharedWarMemory\?: Record<string, \{ endTurn: number; applied: number \}>/.test(src));
  assertTrue('parse', /sharedWarMemory: \(obj2\.sharedWarMemory/.test(src));
});

console.log(`\nWYNIK: ${pass} PASS / ${fail} FAIL`);
process.exitCode = fail === 0 ? 0 : 1;
