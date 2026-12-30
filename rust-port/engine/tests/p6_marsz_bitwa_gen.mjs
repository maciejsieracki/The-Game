// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: generator of the K3 vectors (automatic resolution of a field battle).
//
// The vectors come from RUNNING the web code of the pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, not from hand:
//   - `resolveAutoBattleByPower` (gra/src/game/auto-battle-power.ts, used by `doMapAutoResolve` in main.ts),
//   - `applyPostBattleMap` (gra/src/game/post-battle-map.ts:431-467) for the geometry after the resolution.
//
// Usage (outside the repo; the pinned gra/src directory and a directory with esbuild installed):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <pin-dir>
//   node tests/p6_marsz_bitwa_gen.mjs <pin-dir>/gra/src <esbuild dir> \
//     > tests/p6_marsz_bitwa_vectors/k3.json
//
// The output file carries a checksum of this generator; `tests/suites/generate.py --check` verifies it is current.
// The geometry scenarios are the state at the opening of the battle (after the march): the anchor and its stack
// mate stand on x=1, the target on x=2. The `k3_geometry_*` tests in `tests/p6_marsz_bitwa.rs` reach the same state
// by the march (the stack mate starts on x=0 and moves with the anchor). A one-row corridor, y=0; no hex outside
// the corridor is passable.

import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const [webSrc, esbuildDir] = process.argv.slice(2);
if (!webSrc || !esbuildDir) throw new Error('podaj katalog gra/src z pinu i katalog z esbuild');

const require = createRequire(path.join(esbuildDir, 'package.json'));
const { buildSync } = require('esbuild');

const outDir = mkdtempSync(path.join(tmpdir(), 'p6-marsz-k3-'));
try {
  const entry = path.join(outDir, 'entry.ts');
  writeFileSync(
    entry,
    [
      `export { resolveAutoBattleByPower } from ${JSON.stringify(path.join(webSrc, 'game', 'auto-battle-power.ts'))};`,
      `export { applyPostBattleMap } from ${JSON.stringify(path.join(webSrc, 'game', 'post-battle-map.ts'))};`,
      `export { sumRosterFieldM } from ${JSON.stringify(path.join(webSrc, 'game', 'auto-battle-power.ts'))};`,
      `export { applyDifficultyCombatToUnitDef, difficultyCombatMultiplier } from ${JSON.stringify(path.join(webSrc, 'game', 'ai-difficulty-bonus.ts'))};`,
    ].join('\n'),
  );
  const bundle = path.join(outDir, 'k3-web.mjs');
  buildSync({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: bundle,
    logLevel: 'error',
  });
  const web = await import(pathToFileURL(bundle).href);

  // Deterministic scenario generator (mulberry32, seed = the position date 20261224).
  let seed = 20261224 >>> 0;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // --- Section 1: strength resolution (web resolveAutoBattleByPower) ---------------------------
  const resolveCases = [];
  const addResolve = (name, mAtk, mDef, rngValues) => {
    const calls = [];
    let i = 0;
    const rng = () => {
      const v = rngValues[i % rngValues.length];
      i += 1;
      calls.push(v);
      return v;
    };
    const res = web.resolveAutoBattleByPower({ mAtk, mDef, rng });
    resolveCases.push({
      name,
      mAtk,
      mDef,
      rng: rngValues,
      winner: res.winner,
      lossAtkPct: res.lossAtkPct,
      lossDefPct: res.lossDefPct,
      upset:
        res.winner !== 'tie' &&
        res.winner !== 'none' &&
        res.winner !== (mAtk > mDef ? 'attacker' : 'defender'),
      rngCalls: calls.length,
    });
  };
  addResolve('attacker_advantage_no_draw', 20, 10, [0.9]);
  addResolve('defender_advantage_no_draw', 10, 30, [0.9]);
  addResolve('tie_M', 10, 10.05, [0.9]);
  addResolve('tie_M_equal', 10, 10, [0.9]);
  addResolve('no_strength_both_zero', 0, 0, [0.9]);
  addResolve('defender_no_strength_attacker_wins', 5, 0, [0.9]);
  addResolve('attacker_no_strength_defender_wins', 0, 5, [0.9]);
  addResolve('low_R_no_upset', 10, 10.5, [0.5]);
  addResolve('low_R_upset_to_attacker', 10, 10.5, [0.1]);
  addResolve('low_R_upset_to_defender', 10.5, 10, [0.1]);
  for (let k = 0; k < 60; k += 1) {
    const mAtk = Math.round(rand() * 600) / 10;
    const mDef = Math.round(rand() * 600) / 10;
    const rngValues = [rand(), rand(), rand()];
    addResolve(`random_${String(k).padStart(2, '0')}`, mAtk, mDef, rngValues);
  }

  // --- Section 2: geometry after the resolution (web applyPostBattleMap, zero losses) ------------
  // Hex = (q, r); corridor: r = 0, q from 0 to WIDTH-1. The anchor (attacker) stands on q=1, the target (defender) on q=2.
  const WIDTH = 6;
  const BATTLE = { q: 2, r: 0 };
  const geometryLayouts = {
    attacker_wins: {
      winner: 'atakujacy',
      units: [
        { id: '900', ownerId: 1, q: 1, r: 0, ruchLeft: 0 },
        { id: '901', ownerId: 1, q: 1, r: 0, ruchLeft: 0 },
        { id: '950', ownerId: 2, q: 2, r: 0, ruchLeft: 2 },
      ],
      atkAnchor: '900',
      atkRoster: ['900', '901'],
      defRoster: ['950'],
    },
    defender_wins: {
      winner: 'obronca',
      units: [
        { id: '900', ownerId: 1, q: 1, r: 0, ruchLeft: 0 },
        { id: '950', ownerId: 2, q: 2, r: 0, ruchLeft: 2 },
        { id: '951', ownerId: 2, q: 2, r: 0, ruchLeft: 2 },
      ],
      atkAnchor: '900',
      atkRoster: ['900'],
      defRoster: ['950', '951'],
    },
    tie: {
      winner: 'remis',
      units: [
        { id: '900', ownerId: 1, q: 1, r: 0, ruchLeft: 0 },
        { id: '950', ownerId: 2, q: 2, r: 0, ruchLeft: 2 },
      ],
      atkAnchor: '900',
      atkRoster: ['900'],
      defRoster: ['950'],
    },
  };
  const geometry = [];
  for (const [name, layout] of Object.entries(geometryLayouts)) {
    const units = layout.units.map((u) => ({
      id: u.id,
      ownerId: u.ownerId,
      q: u.q,
      r: u.r,
      ruchLeft: u.ruchLeft,
      typeId: 'Wojownik',
      category: 'wojownik',
      battlesSurvived: 0,
    }));
    const byId = new Map(units.map((u) => [u.id, u]));
    const atkRoster = layout.atkRoster.map((id) => byId.get(id));
    const defRoster = layout.defRoster.map((id) => byId.get(id));
    const atkStart = new Map(atkRoster.map((u) => [u.id, { q: u.q, r: u.r }]));
    const isPassableHex = (q, r) => r === 0 && q >= 0 && q < WIDTH;
    const isUnitAt = (q, r, exceptId) =>
      units.some((u) => u.q === q && u.r === r && u.id !== exceptId);
    web.applyPostBattleMap({
      units,
      map: { width: WIDTH, height: 1 },
      cities: [],
      battleQ: BATTLE.q,
      battleR: BATTLE.r,
      atkAnchor: byId.get(layout.atkAnchor),
      atkRoster,
      defRoster,
      atkStart,
      winner: layout.winner,
      lossAtkPct: 0,
      lossDefPct: 0,
      getDef: () => ({ meleeAttack: 1, meleeDefence: 1 }),
      maxHpOf: () => 10,
      isPassableHex,
      isUnitAt,
      cityOnBattleHex: null,
    });
    geometry.push({
      name,
      winner: layout.winner,
      width: WIDTH,
      battle: BATTLE,
      units: layout.units,
      atkAnchor: layout.atkAnchor,
      atkRoster: layout.atkRoster,
      defRoster: layout.defRoster,
      expected: units.map((u) => ({ id: u.id, q: u.q, r: u.r, ruchLeft: u.ruchLeft })),
    });
  }

  // --- Section 3: difficulty multiplier (web applyDifficultyCombatToUnitDef + sumRosterFieldM) ------
  // One defending Warrior from the pinned units.json record, scaled by the multiplier 1 + bonusWalka of
  // ai-params.json (easy -0.05, normal 0, hard +0.05). M = web sumRosterFieldM of the single unit.
  const dataDir = path.join(webSrc, '..', 'data');
  const unitsData = JSON.parse(readFileSync(path.join(dataDir, 'units.json'), 'utf8'));
  const aiParams = JSON.parse(readFileSync(path.join(dataDir, 'ai-params.json'), 'utf8'));
  const warrior = unitsData.find((u) => u['Jednostka'] === 'Wojownik'); // i18n-allow: key of the game-data record in units.json (Polish by design)
  if (!warrior) throw new Error('units.json: no Wojownik record');
  const bonus = (level) => aiParams[`trudnosc_poziom${level}_bonus_walka`].wartosc;
  const difficulty = {};
  for (const [name, level] of [['easy', 1], ['normal', 2], ['hard', 3]]) {
    const mult = web.difficultyCombatMultiplier(bonus(level));
    const scaled = web.applyDifficultyCombatToUnitDef(warrior, mult);
    difficulty[name] = {
      level,
      mult,
      m: web.sumRosterFieldM([{ typeId: 'Wojownik', def: scaled }]),
    };
  }

  const generatorSource = readFileSync(fileURLToPath(new URL(import.meta.url)));
  const doc = {
    pin: PIN,
    generator: 'rust-port/engine/tests/p6_marsz_bitwa_gen.mjs',
    generatorSha256: createHash('sha256').update(generatorSource).digest('hex'),
    resolve: resolveCases,
    geometry,
    difficulty,
  };
  process.stdout.write(`${JSON.stringify(doc, null, 2)}\n`);
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
