// R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: generator wektorow listy wydarzen tury z KODU WEBA (pin 07d2fbd72).
//
// Funkcje wykonywane z kodu weba (zrodlo tylko przez `git show <pin>:<sciezka>`, transpilacja TypeScript):
// * `expireEventsBeforeTurn` / `isEventLiveInTurn` z `gra/src/game/event-lifetime.ts` (wygasanie wpisow dziennika);
// * `trimSidePanelEventLog` z `gra/src/game/retained-side-panel-events.ts` (limit `warEventLog`, `trimWarEventLog`,
//   `gra/src/main.ts:10630`, limit 8).
// Oba moduly sa czyste (bez importow), wiec wykonanie w Node nie ciagnie DOM ani stanu gry.
//
// Kazdy przypadek to HISTORIA ZAPISOW w kolejnosci chronologicznej (`writes`, najstarszy pierwszy). Web: kazdy zapis to
// `warEventLog.unshift(...)` i zaraz potem `trimWarEventLog()`; odczyt w turze `currentTurn` to `expireEventsBeforeTurn`
// (granica tury). `webLiveIds` to wynik tej sekwencji, najnowszy pierwszy: wzorzec dla `turn_events_from_captures`.
//
// Uruchomienie (z dowolnego katalogu; pin domyslnie 07d2fbd72):
//   node rust-port/engine/tests/turn_events_gen_web_vectors.mjs [--pin <sha>]
// Wynik: JSON na stdout, pole `cases`. Tabela w turn_events_web_vectors.rs jest przepisana z tego wyjscia.

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..');
const frontend = path.join(repo, 'src-tauri', 'frontend-v2');
const require = createRequire(import.meta.url);

const pinFlag = process.argv.indexOf('--pin');
const PIN = pinFlag >= 0 ? process.argv[pinFlag + 1] : '07d2fbd72';
const tsModule = process.env.TYPESCRIPT_MODULE ?? path.join(frontend, 'node_modules', 'typescript');
const ts = require(tsModule);

function show(rel) {
  return execFileSync('git', ['-C', repo, 'show', `${PIN}:${rel}`], { maxBuffer: 1 << 28 }).toString('utf8');
}

function loadModule(rel) {
  const js = ts.transpileModule(show(rel), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', js)(mod, mod.exports);
  return mod.exports;
}

const lifetime = loadModule('gra/src/game/event-lifetime.ts');
const retained = loadModule('gra/src/game/retained-side-panel-events.ts');
const WEB_WAR_EVENT_LOG_LIMIT = 8; // web `trimWarEventLog` -> `trimSidePanelEventLog(warEventLog, 8, owners)`

const entries = (pairs) => pairs.map(([id, turn]) => ({ id, turnCreated: turn }));
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const CASES = [
  { name: 'pusta-lista', currentTurn: 5, writes: [] },
  {
    name: 'dwie-tury',
    currentTurn: 5,
    writes: entries([['era-3-2', 3], ['war-4-1-2', 4], ['capture-5-7-1-2', 5], ['elim-cs-5-2', 5]]),
  },
  {
    name: 'limit-osmiu-jednej-tury',
    currentTurn: 5,
    writes: range(10, i => [`capture-5-${i}-1-2`, 5]).map(([id, t]) => ({ id, turnCreated: t })),
  },
  {
    name: 'dwie-tury-i-limit',
    currentTurn: 5,
    writes: [
      ...range(6, i => [`war-4-${i}-2`, 4]),
      ...range(6, i => [`capture-5-${i}-1-2`, 5]),
    ].map(([id, t]) => ({ id, turnCreated: t })),
  },
  {
    name: 'wszystkie-przeterminowane',
    currentTurn: 5,
    writes: entries([['era-1-1', 1], ['war-2-1-2', 2]]),
  },
  {
    name: 'wpis-z-przyszlej-tury-zyje',
    currentTurn: 5,
    writes: entries([['war-4-1-2', 4], ['capture-6-7-1-2', 6]]),
  },
];

function webLiveIds(c) {
  // Sekwencja webu: zapis = unshift + trimWarEventLog (limit 8), potem granica tury = expireEventsBeforeTurn.
  const warEventLog = [];
  for (const entry of c.writes) {
    warEventLog.unshift({ ...entry });
    retained.trimSidePanelEventLog(warEventLog, WEB_WAR_EVENT_LOG_LIMIT, []);
  }
  lifetime.expireEventsBeforeTurn(warEventLog, c.currentTurn);
  return warEventLog.map(e => e.id);
}

const cases = CASES.map(c => ({
  name: c.name,
  currentTurn: c.currentTurn,
  writes: c.writes.map(e => [e.id, e.turnCreated]),
  webLiveIds: webLiveIds(c),
}));

process.stdout.write(`${JSON.stringify({ pin: PIN, limit: WEB_WAR_EVENT_LOG_LIMIT, cases }, null, 1)}\n`);
