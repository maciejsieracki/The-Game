// R-CLAUDE-D6-BADANIA-GRACZA-20261224 (D6 item 75): vector generator driven by the RUNNING web code (pin 07d2fbd72).
// Run unchanged: gra/src/game/playerState.ts (researchStep, plan commands, getResearchState),
// gra/src/game/research.ts (grantTechEpokWczesniejszych, gates), difficulty-cost.ts, tech-tempo.ts.
// Only extracted piece: the function `reorderPlayerResearchQueue` from gra/src/main.ts (anchored by its text,
// transpiled with esbuild and executed with injected dependencies); main.ts cannot be imported (DOM).
// Each vector step records the web result after the action: ok (bool) and the state (pool, current tech, target,
// queue, researched set, plan, getResearchState view, available techs). The Rust replay runs the same actions
// and compares.
// Fractional numbers (pool, progress) are written as String(x); Rust compares them after parsing to f64.
//
// Usage (web = `git archive 07d2fbd72 gra/src gra/data` into a temporary directory OUTSIDE the repo):
//   git -C <repo> show 07d2fbd72:gra/src/main.ts > <work>/main.pin.ts
//   node --experimental-transform-types rust-port/engine/tests/p6_badania_gracza_vectors/generator.mjs \
//     --web <work>/web --main <work>/main.pin.ts --esbuild <work>/esb/node_modules/esbuild \
//     --rust-tech rust-port/engine/data/tech.json \
//     --out rust-port/engine/tests/p6_badania_gracza_vectors/vectors.json
import { createRequire, register } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

register(new URL('./loader-hooks.mjs', import.meta.url));

function arg(name) {
  const i = process.argv.indexOf(name);
  if (i < 0 || process.argv[i + 1] === undefined) throw new Error(`missing argument ${name}`);
  return process.argv[i + 1];
}
const webRoot = resolve(arg('--web'));
const mainPath = resolve(arg('--main'));
const esbuild = createRequire(import.meta.url)(resolve(arg('--esbuild')));
const rustTechPath = resolve(arg('--rust-tech'));
const outFile = resolve(arg('--out'));
const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';

const game = (file) => import(pathToFileURL(join(webRoot, 'gra/src/game', file)).href);
const ps = await game('playerState.ts');
const research = await game('research.ts');
const dc = await game('difficulty-cost.ts');

// i18n-allow: web game data files and their keys (tech.json, buildings.json), not new prose
const techFile = JSON.parse(readFileSync(join(webRoot, 'gra/data/tech.json'), 'utf8'));
const rustTechFile = JSON.parse(readFileSync(rustTechPath, 'utf8'));
// The Rust engine data has an extra `id` field (unused by the web) and other texts in some rows (building unlocked,
// notes). The research pace is driven by: name, epoch, level, cost, prerequisites, gates and the money flag.
// These fields must match; descriptive differences are listed in the output (techTableDiffs), not hidden.
// i18n-allow: web tech.json field names (game data keys)
const RESEARCH_FIELDS = ['Technologia', 'Epoka', 'Poziom', 'Koszt nauki', 'Wymaga (prereq)', 'wymagany budynek',
  'wymagane ulepszenie', 'awansDoEpoki'];
// i18n-allow: web tech.json key (game data)
const webRows = techFile.technologie;
const rustRows = rustTechFile.technologie;
// i18n-allow: web tech.json key (game data)
if (webRows.length !== rustRows.length) throw new Error('technology count differs: web != Rust');
const techTableDiffs = { idField: 0, odblokowujeBudynek: 0, uwagi: 0, research: 0 };
webRows.forEach((w, i) => {
  const r = rustRows[i];
  if (r.id !== undefined) techTableDiffs.idField += 1;
  // i18n-allow: web tech.json key (game data)
  if ((w['Odblokowuje budynek'] ?? null) !== (r['Odblokowuje budynek'] ?? null)) techTableDiffs.odblokowujeBudynek += 1;
  if ((w.Uwagi ?? null) !== (r.Uwagi ?? null)) techTableDiffs.uwagi += 1;
  for (const f of RESEARCH_FIELDS) {
    if (JSON.stringify(w[f] ?? null) !== JSON.stringify(r[f] ?? null)) {
      throw new Error(`research field ${f} differs for ${w.Technologia}: web=${w[f]} rust=${r[f]}`);
    }
  }
  if (ps.isMoneyTech(w) !== ps.isMoneyTech(r)) throw new Error(`money flag differs: ${w.Technologia}`);
});
const buildings = JSON.parse(readFileSync(join(webRoot, 'gra/data/buildings.json'), 'utf8'));
const TECHS = webRows;

// Extracted piece of main.ts: the plan rebuild command (main.ts:8660), body unchanged.
const mainSrc = readFileSync(mainPath, 'utf8');
const markerStart = '    function reorderPlayerResearchQueue(fromIdx: number, toIdx: number): void {';
const a = mainSrc.indexOf(markerStart);
if (a < 0) throw new Error('reorderPlayerResearchQueue marker not found in the pin');
const b = mainSrc.indexOf('\n    }\n', a);
if (b < 0) throw new Error('end of reorderPlayerResearchQueue not found');
const reorderChunk = mainSrc.slice(a, b + '\n    }'.length);
const reorderJs = esbuild.transformSync(reorderChunk, { loader: 'ts', target: 'node22' }).code;
const makeReorder = new Function(
  'getResearchPlanSnapshot', 'enqueueResearchTarget', 'dequeueResearchTarget',
  'refreshResearchUiSurfaces', 'data', 'player', 'console',
  `${reorderJs}\nreturn reorderPlayerResearchQueue;`,
);

// Empire gate: empty (new game, no buildings or improvements). The same in Rust (no cities).
const EMPTY_GATE = () => ({ empireBuiltIds: new Set(), buildings, empireImprovementKeys: new Set() });

// i18n-allow: web tempo keys (game data)
const TEMPO_BY_SPEED = { szybka: 'szybka', standardowa: 'standardowa', dluga: 'dluga' };

const techId = (t) => (t.Technologia ?? '').trim();
const defOf = (id) => TECHS.find((t) => techId(t) === id);

// ---------------------------------------------------------------------------
// Scenario context: every action is executed on the web code at once, and its result is recorded.
// ---------------------------------------------------------------------------
function makeCtx({ epoch, speed, difficulty }) {
  const gate = EMPTY_GATE();
  const state = ps.createPlayerState();
  state.tempoGry = TEMPO_BY_SPEED[speed];
  state.zbadane = research.grantTechEpokWczesniejszych(TECHS, epoch);
  const console_ = { log() {}, warn() {} };
  const refresh = () => {};
  const reorderFn = makeReorder(
    ps.getResearchPlanSnapshot, ps.enqueueResearchTarget, ps.dequeueResearchTarget,
    refresh, { tech: TECHS }, state, console_,
  );
  const ops = [];

  const availableIds = () => ps.availableTechs(TECHS, state.zbadane, gate).map(techId);
  const costOf = (id) => {
    const def = defOf(id);
    return dc.scaledResearchCost(ps.techCost(def), state.tempoGry, 0, difficulty, def.Epoka);
  };
  const view = () => {
    const info = ps.getResearchState(state, TECHS, 0, difficulty);
    return {
      targetId: info.targetId,
      kosztCelu: info.kosztCelu,
      postepFraction: String(info.postepFraction),
      turnsLeft: info.turnsLeft,
      available: availableIds(),
    };
  };
  const snap = () => ({
    pool: String(state.nauka),
    current: state.badana,
    target: state.playerResearchTargetId,
    queue: [...state.researchQueue],
    researched: [...state.zbadane].sort(),
    plan: ps.getResearchPlanSnapshot(state),
    view: view(),
  });
  const record = (entry, ok) => {
    if ('id' in entry && entry.id === undefined) throw new Error(`scenario: no id for ${entry.op} (id selection found no tech)`);
    ops.push({ ...entry, ok, state: snap() });
    return ok;
  };

  const ctx = {
    state,
    ops,
    // Id lookup from the web state (stored in the vector as a fixed id).
    available: (i) => availableIds()[i],
    researched: (i) => [...state.zbadane].sort()[i],
    unknown: () => 'NoSuchTech',
    target: () => state.playerResearchTargetId,
    // First unknown and not yet researched tech outside `exclude` (to fill the plan, no prerequisites required).
    anyFree: (exclude) => TECHS.map(techId).find(
      (id) => id !== '' && !state.zbadane.has(id) && !exclude.includes(id),
    ),
    // Prerequisites still unmet even after researching `extra` (independent of further research).
    noPrereqAfter: (extra) => {
      const after = new Set([...state.zbadane, ...extra]);
      return TECHS.map(techId).find(
        (id) => id !== '' && !after.has(id) && !ps.prereqsMet(defOf(id), after),
      );
    },
    // Tech with a building/improvement requirement (empire gate empty), so the gate rejects it.
    gated: () => TECHS.map(techId).find((id) => {
      const def = defOf(id);
      return id !== '' && !state.zbadane.has(id) && ps.prereqsMet(def, state.zbadane)
        && ps.epochGateMet(def, TECHS, state.zbadane) && ps.epochTierGateMet(def, TECHS, state.zbadane)
        && !research.researchGatesMet(def, gate);
    }),
    costOf,
    set: (id) => record({ op: 'set', id }, ps.setPlayerResearchTarget(state, id, TECHS, gate)),
    enqueue: (id) => record({ op: 'enqueue', id }, ps.enqueueResearchTarget(state, id, TECHS)),
    dequeue: (id) => record({ op: 'dequeue', id }, ps.dequeueResearchTarget(state, id)),
    reorder: (from, to) => {
      const len = ps.getResearchPlanSnapshot(state).length;
      const valid = [from, to].every((i) => Number.isInteger(i) && i >= 0 && i < len);
      reorderFn(from, to); // web: out-of-range index is a silent no-op
      return record({ op: 'reorder', from, to }, valid);
    },
    pool: (value) => {
      state.nauka = value;
      return record({ op: 'pool', value: String(value) }, true);
    },
    turn: () => {
      const gateNow = gate;
      const step = ps.researchStep(state, TECHS, gateNow, difficulty);
      return record({ op: 'turn', completed: step.completed.map((c) => c.id) }, true);
    },
  };
  return ctx;
}

// ---------------------------------------------------------------------------
// Scenarios (each builds a sequence of actions; ids are picked from the current web state)
// ---------------------------------------------------------------------------
const SCENARIOS = [];
function scenario(name, opts, run) {
  // i18n-allow: web epoch key (game data)
  SCENARIOS.push({ name, opts: { epoch: 'kamien', speed: 'standardowa', difficulty: 'normal', ...opts }, run });
}

scenario('plan-full-refusals-and-reorder', {}, (c) => {
  c.set(c.unknown());                 // K4: unknown technology
  c.set(c.noPrereqAfter([]));         // K4: unmet prerequisites
  const a = c.available(0);
  c.set(a);                           // target
  c.enqueue(a);                       // duplicate of the target
  c.enqueue(c.available(1));
  c.enqueue(c.available(2));
  c.enqueue(c.available(3));          // full plan: target + 3 queued = RESEARCH_QUEUE_MAX
  c.enqueue(c.anyFree([a, c.available(1), c.available(2), c.available(3)])); // K4: full plan
  c.dequeue(c.unknown());             // K4: not in the plan
  c.reorder(0, 0);                    // equal indices: no change
  c.reorder(2, 0);                    // order change
  c.reorder(9, 0);                    // K4: index out of range
  c.reorder(0, 4);                    // K4: target index out of range
  c.turn();                           // no science: nothing researched, target kept
  c.dequeue(c.available(1));          // remove from the queue (middle of the FIFO)
  c.dequeue(c.target());              // remove the active target: the first queue item is promoted
});

scenario('researched-refusal-and-turn-with-exact-cost', {}, (c) => {
  const a = c.available(0);
  c.set(a);
  c.pool(c.costOf(a) + 0.5);
  c.turn();                           // researches the target, 0.5 left over
  c.set(a);                           // K4: already researched
  c.enqueue(a);                       // K4: already researched
  c.turn();                           // pool 0.5 < cost of the next tech: no completions
});

scenario('finish-skips-unmet-queue-item', {}, (c) => {
  const a = c.available(0);
  c.set(a);
  const x = c.noPrereqAfter([a]);      // queue item whose prerequisite will not be met after the target is researched
  c.enqueue(x);
  const b = c.available(1);
  c.enqueue(b);
  c.pool(c.costOf(a));
  c.turn();                           // A researched; X skipped on promotion; target = B
});

scenario('several-techs-in-one-step', {}, (c) => {
  const a = c.available(0);
  const b = c.available(1);
  c.set(a);
  c.enqueue(b);
  c.pool(c.costOf(a) + c.costOf(b) + 0.5);
  c.turn();                           // A and B in one turn, 0.5 left over
});

scenario('no-target-first-available', {}, (c) => {
  const first = c.available(0);
  c.pool(c.costOf(first) + 0.5);
  c.turn();                           // no target: current = first available, researched in the turn
});

scenario('reorder-several-items', {}, (c) => {
  c.set(c.available(0));
  c.enqueue(c.available(1));
  c.enqueue(c.available(2));
  c.enqueue(c.available(3));
  c.reorder(3, 1);
  c.reorder(1, 0);
  c.reorder(0, 3);
});

scenario('building-gate-target-unavailable-in-turn', { epoch: 'zelazo' }, (c) => {
  const gated = c.gated();            // prerequisites and epochs met, building missing (barracks): the gate rejects it
  c.set(gated);                       // K4: building gate
  c.enqueue(gated);                   // loose queue validation: the entry becomes the target despite the gate
  c.pool(c.costOf(c.available(0)) + 0.5);
  c.turn();                           // target unavailable: current = first available; completion clears the target (web)
});

scenario('start-bronze-researched-at-start', { epoch: 'braz' }, (c) => {
  const granted = c.researched(0);
  c.set(granted);                     // K4: researched at the start
  c.set(c.available(0));
  c.pool(c.costOf(c.available(0)));
  c.turn();
});

scenario('start-iron-researched-at-start', { epoch: 'zelazo' }, (c) => {
  c.set(c.researched(1));             // K4: researched at the start (bronze epoch)
  c.enqueue(c.available(0));
  c.turn();
});

// Game pace x difficulty: cost boundary (pool = cost -> researched, pool = cost - 1 -> not researched).
// i18n-allow: web pace and difficulty keys (game data)
for (const speed of ['szybka', 'standardowa', 'dluga']) {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    scenario(`pace-${speed}-difficulty-${difficulty}`, { speed, difficulty }, (c) => {
      const a = c.available(0);
      const b = c.available(1);
      c.set(a);
      c.enqueue(b);
      c.pool(c.costOf(a));
      c.turn();                       // A exactly paid for
      c.pool(c.costOf(b) - 1);
      c.turn();                       // B short by 1
      c.pool(1);
      c.turn();                       // B researched
    });
  }
}

// ---------------------------------------------------------------------------
// Execution
// ---------------------------------------------------------------------------
const cases = SCENARIOS.map((s) => {
  const ctx = makeCtx(s.opts);
  const initial = {
    researched: [...ctx.state.zbadane].sort(),
    speed: s.opts.speed,
    difficulty: s.opts.difficulty,
  };
  s.run(ctx);
  return { name: s.name, epoch: s.opts.epoch, speed: s.opts.speed, difficulty: s.opts.difficulty, initial, ops: ctx.ops };
});

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify({
  pin: PIN,
  node: process.version,
  source: 'gra/src/game/playerState.ts, research.ts, difficulty-cost.ts, tech-tempo.ts (run unchanged); '
    + 'gra/src/main.ts:8660-8679 reorderPlayerResearchQueue (extracted piece, executed in node)',
  techTableDiffs,
  techTableNote: 'research fields (RESEARCH_FIELDS) and the money flag match the Rust engine data; descriptive differences are in techTableDiffs',
  queueMax: ps.RESEARCH_QUEUE_MAX,
  cases,
}, null, 1) + '\n');
console.log('cases', cases.length, 'ops', cases.reduce((n, c) => n + c.ops.length, 0), 'out', fileURLToPath(pathToFileURL(outFile)));
