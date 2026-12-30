// R-CLAUDE-D4-KLASTRY-GALEZIE-TEST-20261225 - vectors for every branch that chooses the centre of the
// player's cluster, from the RUNNING web (pin below). Consumer: ../p6_d4_cluster_center_branches.rs.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild
//   export ESBUILD=<TOOL>/node_modules/esbuild
//   node gen_cluster_center_branches.mjs <DIR>/gra/src --write <out.json>     (the vector file)
//   node gen_cluster_center_branches.mjs <DIR>/gra/src --fuzz <from> <to>     (branches of synthetic maps)
//   node gen_cluster_center_branches.mjs <DIR>/gra/src --real <size> <type> <land %> <seed> <0|1 city states>
//
// The web runs twice. The plain bundle has only extra `export`s at the end of `clusters.ts`. The traced
// bundle has markers (`__hit`) and a draw counter put in at unique text anchors of the same file. Both
// results must be identical, so the markers cannot change what is recorded.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const [, , srcArg, mode, ...rest] = process.argv;
if (!srcArg || !mode) {
  console.error('usage: see the header');
  process.exit(2);
}
const srcDir = path.resolve(srcArg);

// ---- bundles --------------------------------------------------------------------------------------

const EXPORTS = '\nexport { enforceLocalLandDominance, assignVoronoiRegions };\n';
const PICK = 'pickPlayerClusterCenter(map, landCache, ladowePlayer, mapCenter, rand, seaDist, minSeaDist)';
const site = (name) => `__site('${name}', map, landCache, () => ${PICK})`;

/** [function the anchor is in, anchor text, replacement]; the anchor must be unique in the function. */
const MARKERS = [
  ['pickPlayerClusterCenter', 'if (picked) return picked;',
    "if (picked) { __hit(strict.length === 1 ? 'pick.strict.single' : 'pick.strict.tie'); return picked; }"],
  ['pickPlayerClusterCenter', 'return fallback[0]?.h ?? null;',
    `__hit(fallback.length > 0 ? 'pick.fallback.hex' : 'pick.fallback.none');
     {
       const sea = (h) => !seaDist || passesMinSeaDistGate(seaDist, h.q, h.r, minSeaDist);
       if (ladowe.some(sea)) __hit('pick.fallback.massGateRejects');
       if (ladowe.some(h => passesPlayerStartMassGate(map, h.q, h.r, landCache))) __hit('pick.fallback.seaGateRejects');
     }
     return fallback[0]?.h ?? null;`],
  ['placeClusterCentersAcrossLandmasses', PICK, site('place')],
  // Without a hex for the player the first centre of another type takes index 0; `n` = phase that placed it.
  ['placeClusterCentersAcrossLandmasses', '  // Faza 1:',
    `let __seen = Boolean(playerCenter);
     const __first0 = (n: string) => { if (!__seen && centers.length > 0) { __seen = true; __hit('place.otherFirst.' + n); } };
     // Faza 1:`],
  ['placeClusterCentersAcrossLandmasses', '  // Faza 2:', "__first0('1');\n  // Faza 2:"],
  ['placeClusterCentersAcrossLandmasses', '  // Faza 3:', "__first0('2');\n  // Faza 3:"],
  ['placeClusterCentersAcrossLandmasses', '  // Faza 5b', "__first0('5');\n  // Faza 5b"],
  ['placeClusterCentersAcrossLandmasses', 'return centers.slice(0, nNeeded);',
    "__first0('5b'); if (centers.length === 0) __hit('place.noCenter'); return centers.slice(0, nNeeded);"],
  ['computeClusters', 'if (!cap) break;\n    centrumy.push(cap);',
    "if (centrumy.length === 0) __hit(cap ? 'topUp.playerHex' : 'topUp.playerNone'); if (!cap) break;\n    centrumy.push(cap);"],
  ['placeClusterCentersAcrossLandmasses', 'centers.push(...balanced);',
    "if (balanced[0].q !== __first.q || balanced[0].r !== __first.r) __hit('place.balanceMovesPlayer'); centers.push(...balanced);"],
  ['placeClusterCentersAcrossLandmasses', 'const balanced = ', 'const __first = { ...centers[0]! }; const balanced = '],
  ['placeClusterCentersAcrossLandmasses', 'centers.push(...quarterFixed);',
    "if (quarterFixed[0].q !== __first4.q || quarterFixed[0].r !== __first4.r) __hit('place.quarterMovesPlayer'); centers.push(...quarterFixed);"],
  ['placeClusterCentersAcrossLandmasses', 'const quarterFixed = ', 'const __first4 = { ...centers[0]! }; const quarterFixed = '],
  ['enforceLocalLandDominance', `newCenter = ${PICK}`, `newCenter = ${site('dominance')}`],
  ['enforceLocalLandDominance', `const forced = ${PICK}`, `const forced = ${site('dominanceForced')}`],
  ['buildClusterCitiesWithLandGate', 'let nextCenter = altCenter;',
    "let nextCenter = altCenter; if (isPlayerLayout) __hit(altCenter ? 'layout.retryRegion' : 'layout.retryMass');"],
  ['buildClusterCitiesWithLandGate', 'if (!nextCenter) return null;',
    "if (!nextCenter) { if (isPlayerLayout) __hit('layout.noOtherCenter'); return null; }"],
  ['buildClusterCitiesWithLandGate', 'activeCentrum = nextCenter;\n  }',
    "activeCentrum = nextCenter;\n  } if (isPlayerLayout) __hit('layout.fiveAttemptsFail');"],
  ['computeClusters', 'const rand = mulberry32(seed);', 'const rand = __count(mulberry32(seed));'],
  ['computeClusters', 'playerCentrumFinal = playerLayoutResult.centrum;',
    `playerCentrumFinal = playerLayoutResult.centrum;
     __hit(playerLayoutResult.cities.length > 0 ? 'player.layout' : 'player.layoutWithoutCities');
     if (playerCentrumFinal !== playerCentrum) __hit('player.layoutOtherCenter');`],
  ['computeClusters', `const forced = ${PICK}`, `const forced = ${site('compute')}`],
  ['computeClusters', 'if (!resolved) return;', "__hit(resolved ? 'player.resolveHex' : 'player.resolveNone'); if (!resolved) return;"],
  ['computeClusters', 'if (fixed) {', "__hit(fixed ? 'player.seaFixHex' : 'player.seaFixNone'); if (fixed) {"],
  ['computeClusters', '&& !passesMinCapitalSeparationGate(playerCapitalPos, placedCapitals, minCapitalSep)\n  ) {',
    "&& !passesMinCapitalSeparationGate(playerCapitalPos, placedCapitals, minCapitalSep)\n  ) { __hit('player.sepGate');"],
  ['computeClusters', 'if (playerRepack.stateCities.length > 0) {',
    `if (playerRepack.stateCities.length > 0 && playerLayout.cities.length === 0) __hit('player.repackAddsCapital');
     if (playerRepack.stateCities.length > 0) {`],
  ['enforceQuarterSpreadOnKlastry', 'k.centrum = newCap;',
    `k.centrum = newCap; if (relocateKi === 0) __hit('klastry.quarterMovesPlayer');
     const __oldSlots = JSON.stringify(k.pendingStateSlots ?? []);`],
  // Only a change of the slots counts: without city states the list is empty before and after.
  ['enforceQuarterSpreadOnKlastry', 'seed, mapCenter,\n      );',
    `seed, mapCenter,\n      );
      if (JSON.stringify(k.pendingStateSlots) !== __oldSlots) __hit('klastry.quarterMovesPlayerStates');`],
  ['enforceHardCapitalSeparationOnKlastry', 'const fixKi = caps[fixIdx]!.ki;',
    "const fixKi = caps[fixIdx]!.ki; if (fixKi === 0) __hit('klastry.hardSepMovesPlayer');"],
];
const TRACE = `
const __trace = () => (globalThis as any).__trace;
function __hit(id: string): void { const h = __trace().hits; h[id] = (h[id] ?? 0) + 1; }
function __count(rand: () => number): () => number { return () => { __trace().draws++; return rand(); }; }
function __site(name: string, map: any, cache: any, run: () => any): any {
  const before = __trace().draws;
  const hex = run();
  __hit(name + (hex ? '.hex' : '.none'));
  if (hex) {
    const size = massSizeAtHex(hex.q, hex.r, cache);
    const scaled = Math.max(PLAYER_START_MASS_MIN_ABSOLUTE, Math.floor((cache.masses[0]?.length ?? 0) * 0.08));
    if (size < scaled) __hit(name + '.massBelowScaledMinimum');
    if (map.hexes[hex.q + ',' + hex.r].terenBazowy === 'polarny') __hit(name + '.polar');
  }
  __trace().sites.push([name, before, __trace().draws, hex ? [hex.q, hex.r] : null]);
  return hex;
}
`;
function traced(source) {
  let text = source;
  for (const [fn, anchor, replacement] of MARKERS) {
    const start = text.search(new RegExp(`^(export )?function ${fn}\\(`, 'm'));
    const end = text.indexOf('\n}\n', start);
    if (start < 0 || end < 0) throw new Error(`no function ${fn}`);
    const body = text.slice(start, end);
    const parts = body.split(anchor);
    if (parts.length !== 2) throw new Error(`${fn}: anchor found ${parts.length - 1}x: ${anchor}`);
    text = text.slice(0, start) + parts.join(replacement) + text.slice(end);
  }
  return text + TRACE;
}

const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD ?? 'esbuild', 'lib', 'main.js')).href);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4cb-'));
async function load(name, edit) {
  const outfile = path.join(tmp, `${name}.mjs`);
  await esbuild.build({
    stdin: {
      contents: `export * from './map/clusters';
        export { mulberry32, buildSeaDistanceField } from './map/gen-helpers';
        export { generujSwiat, rozmiarFromMenuLabel } from './map/generator';
        export { DEFAULT_WORLD_DENSITY, defaultCivTypesFromMapLabel, defaultMiastaPanstwaFromMapLabel } from './map/newGameMapDefaults';`,
      resolveDir: srcDir, loader: 'ts',
    },
    bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error',
    define: { 'import.meta.env': '{}' },
    plugins: [{
      name: 'clusters',
      setup(build) {
        build.onLoad({ filter: /[\\/]map[\\/]clusters\.ts$/ }, (args) => ({
          contents: edit(fs.readFileSync(args.path, 'utf8').replace(/\r\n/g, '\n')) + EXPORTS, loader: 'ts',
        }));
      },
    }],
  });
  return import(pathToFileURL(outfile).href);
}
const plain = await load('plain', (s) => s);
const trace = await load('trace', traced);
fs.rmSync(tmp, { recursive: true, force: true });
console.warn = () => {};
console.info = () => {};

const civs = JSON.parse(fs.readFileSync(path.join(srcDir, '..', 'data', 'civs.json'), 'utf8'));

// ---- maps -----------------------------------------------------------------------------------------

const CODES = {
  m: 'morze', p: 'plytkie_morze', l: 'laka', r: 'rownina', w: 'wzgorza', g: 'gory', u: 'pustynia', o: 'polarny',
};
const CODE_OF = Object.fromEntries(Object.entries(CODES).map(([k, v]) => [v, k]));

/** Row-major hexes, the insertion order of `generateMap`. */
function gameMap(w, h, codes) {
  if (codes.length !== w * h) throw new Error('map size');
  const hexes = {};
  codes.forEach((c, k) => {
    const q = k % w;
    const r = Math.floor(k / w);
    hexes[`${q},${r}`] = { coords: { q, r }, terenBazowy: CODES[c], rzeka: { obecna: false, krawedzie: [] } };
  });
  return { szerokoscQ: w, wysokoscR: h, hexes };
}
/** Run lengths: `12m3l` = 12 sea hexes, then 3 grassland hexes. */
const pack = (codes) => codes.join('').replace(/(.)\1*/g, (run) => `${run.length}${run[0]}`);
const dist = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;

/** Map drawn from discs `[terrain code, q, r, radius]` on sea; later shapes cover earlier ones. */
function drawn(w, h, shapes, base = 'm') {
  const codes = new Array(w * h).fill(base);
  for (const [code, cq, cr, radius] of shapes) {
    for (let k = 0; k < w * h; k++) if (dist((k % w) - cq, Math.floor(k / w) - cr) <= radius) codes[k] = code;
  }
  return codes;
}

/** Synthetic random map for the search of branches. */
function fuzzCase(n) {
  const rnd = plain.mulberry32((n * 2654435761) >>> 0);
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const [w, h] = [[24, 20], [40, 30], [60, 40], [80, 80], [90, 84]][int(0, 4)];
  const shapes = [];
  if (n >= 100000) {
    const size = [[24, 20], [80, 80]][n % 2];
    for (let i = int(1, 3); i > 0; i--) shapes.push(['lo'[int(0, 1)], int(6, 17), int(6, 13), int(2, 6)]);
    for (let i = int(1, 5); i > 0; i--) {
      const [q, r, d] = [int(3, 20), int(3, 16), int(0, 2)];
      for (let k = -14; k <= 14; k++) shapes.push(['g', q + (d === 1 ? 0 : k), r + [0, k, -k][d], 0]);
    }
    return {
      w: size[0], h: size[1], codes: drawn(size[0], size[1], shapes, 'mg'[int(0, 1)]),
      opts: { seed: int(1, 99999), aktywneTypy: int(1, 7), rywaleNaKlaster: int(0, 1) },
    };
  }
  const land = int(1, 9);
  for (let i = 0; i < land; i++) {
    const code = 'lrwuoo'[int(0, 5)];
    shapes.push([code, int(0, w - 1), int(0, h - 1), int(1, Math.min(w, h) / (w < 80 ? 5 : 3))]);
  }
  for (let i = int(0, 12); i > 0; i--) shapes.push(['gmgpo'[int(0, 4)], int(0, w - 1), int(0, h - 1), int(0, 5)]);
  const codes = drawn(w, h, shapes, int(0, 5) === 0 ? 'g' : 'm');
  return {
    w, h, codes,
    opts: { seed: int(1, 99999), aktywneTypy: int(1, 7), rywaleNaKlaster: int(0, 2) * int(0, 2) },
  };
}

function realCase(size, typ, land, seed, states) {
  const game = plain.generujSwiat(Number(seed), plain.rozmiarFromMenuLabel(size), typ, {
    worldDensity: { ...plain.DEFAULT_WORLD_DENSITY }, mapSizeMenuLabel: size, landFraction: Number(land) / 100,
    difficulty: 'normal', civTypesCount: plain.defaultCivTypesFromMapLabel(size),
    cityStatesCount: states === '1' ? plain.defaultMiastaPanstwaFromMapLabel(size) : 0, villageRewardsEnabled: true,
  });
  const w = game.szerokoscQ;
  const codes = new Array(w * game.wysokoscR);
  for (const x of Object.values(game.hexes)) codes[x.coords.r * w + x.coords.q] = CODE_OF[x.terenBazowy];
  return {
    w, h: game.wysokoscR, codes,
    opts: {
      seed: Number(seed), aktywneTypy: plain.defaultCivTypesFromMapLabel(size),
      rywaleNaKlaster: states === '1' ? plain.defaultMiastaPanstwaFromMapLabel(size) : 0,
    },
  };
}

// ---- runs -----------------------------------------------------------------------------------------

const pair = (h) => (h ? [h.q, h.r] : null);

/** `computeClusters` with the arguments of `buildClusterSpawnPlan` (`cluster-spawn.ts:222-230`). */
function compute(map, opts) {
  const args = { ...opts, playerTyp: 'rzymianie', startEpochId: 'kamien', civRoster: civs.cywilizacje };
  const run = (web) => {
    try {
      const p = web.computeClusters(map, args);
      return p.klastry.map((k) => [
        k.typIndex, k.typ, pair(k.centrum), k.miasta.map((m) => [m.q, m.r, m.isCapital]),
        (k.pendingStateSlots ?? []).map(pair), pair(k.growthSlot),
      ]);
    } catch (e) {
      return { error: String(e.message) };
    }
  };
  const clusters = run(plain);
  globalThis.__trace = { hits: {}, draws: 0, sites: [] };
  const again = run(trace);
  if (JSON.stringify(again) !== JSON.stringify(clusters)) throw new Error('markers changed the result');
  const { hits, draws, sites } = globalThis.__trace;
  return { clusters, hits, draws, sites };
}

/** One direct call of the function under test, with the draw counter around `mulberry32(seed)`. */
function direct(name, base, call) {
  const c = fuzzCase(base);
  const map = gameMap(c.w, c.h, c.codes);
  const land = Object.values(map.hexes)
    .filter((h) => !['morze', 'plytkie_morze', 'gory'].includes(h.terenBazowy)).map((h) => ({ ...h.coords }));
  const run = (web) => {
    globalThis.__trace = { hits: {}, draws: 0, sites: [] };
    const rng = web.mulberry32(7);
    let draws = 0;
    const rand = () => { draws++; return rng(); };
    const out = call(web, { map, land, cache: web.createMassLandCache(land), rand, sea: web.buildSeaDistanceField(map.hexes) });
    return { ...out, draws };
  };
  const out = run(plain);
  if (JSON.stringify(run(trace)) !== JSON.stringify(out)) throw new Error('markers changed the result');
  return { name, w: c.w, h: c.h, terrain: pack(c.codes), seed: 7, ...out, branches: Object.keys(globalThis.__trace.hits).sort() };
}
/** `pickPlayerClusterCenter` with the optional sea arguments left out or given, on a list of masses. */
const pickCase = (name, base, minSea) => direct(name, base, (web, x) => ({
  minSea,
  hex: pair(web.pickPlayerClusterCenter(x.map, x.cache.masses, x.land, { q: 10, r: 9.5 }, x.rand,
    ...(minSea === null ? [] : [x.sea, minSea]))),
}));
/** `enforceLocalLandDominance` with the player's centre on a coastal hex that fails the player gate. */
const dominanceCase = (name, base, minSea) => direct(name, base, (web, x) => {
  const centers = [x.land[0], x.land[20], x.land[x.land.length - 1]].map((h) => ({ q: h.q, r: h.r }));
  const input = centers.map(pair);
  const regions = web.assignVoronoiRegions(x.land, centers);
  const out = web.enforceLocalLandDominance(x.map, centers, regions, ['a', 'b', 'c'], x.land, x.cache, x.rand, 4,
    { q: 10, r: 9.5 }, x.sea, minSea, x.land);
  return { minSea, input, centers: out.centrumy.map(pair), keys: out.aktywneKlucze, regions: out.regiony.map((r) => r.length) };
});

/** Two polar discs with depth >= 7 from sea on a coastal polar mass, a separate start mass in the
 * mountains, one grassland hex: the balance step moves the player's centre to the coast. */
function otherCenter() {
  const shapes = [['o', 10, 40, 4], ['o', 34, 40, 3], ['o', 45, 40, 3], ['o', 34, 56, 4], ['m', 34, 62, 3], ['l', 60, 40, 0]];
  for (let q = 37; q <= 42; q++) shapes.push(['o', q, 40, 0]);
  for (let r = 43; r <= 52; r++) shapes.push(['o', 34, r, 0]);
  return { w: 80, h: 80, codes: drawn(80, 80, shapes, 'g'), opts: { seed: 1, aktywneTypy: 2, rywaleNaKlaster: 0 } };
}

const CASES = [
  // synthetic maps, found by --fuzz (the number is the case of `fuzzCase`)
  ['strict-tie', () => fuzzCase(0)],
  ['strict-single', () => fuzzCase(100466)],
  ['no-center-mass-gate', () => fuzzCase(6)],
  ['no-center-sea-gate', () => fuzzCase(100003)],
  ['no-center-both-gates', () => fuzzCase(56)],
  ['no-center-states-add-capital', () => fuzzCase(240)],
  ['no-center-other-first-phase-2', () => fuzzCase(3123)],
  ['no-center-other-first-phase-5', () => fuzzCase(942)],
  ['layout-without-cities', () => fuzzCase(77)],
  ['layout-other-center', otherCenter],
  ['balance-moves-center', () => fuzzCase(97)],
  ['quarters-move-center', () => fuzzCase(199)],
  ['quarters-move-center-states', () => fuzzCase(250)],
  ['quarters-move-capital', () => fuzzCase(212)],
  ['quarters-move-capital-states', () => fuzzCase(50175)],
  ['quarters-move-capital-two-states', () => fuzzCase(50162)],
  ['forced-polar', () => fuzzCase(33)],
  ['forced-plain', () => fuzzCase(103510)],
  ['forced-small-mass', () => fuzzCase(284)],
  ['forced-region-retries', () => fuzzCase(100151)],
  ['forced-region-retries-plain', () => fuzzCase(1493)],
  ['resolved-capital', () => fuzzCase(582)],
  ['resolved-capital-states', () => fuzzCase(851)],
  // maps of a new game, from `generujSwiat` of the pin (the second one takes minutes)
  ['game-malenki-ziemia-30-seed1', () => realCase('Malenki', 'ziemia', 30, 1, '0')],
  ['game-standardowy-wyspy-20-seed1-states', () => realCase('Standardowy', 'wyspy', 20, 1, '1')],
];

if (mode === '--fuzz') {
  for (let n = Number(rest[0]); n < Number(rest[1]); n++) {
    const c = fuzzCase(n);
    const r = compute(gameMap(c.w, c.h, c.codes), c.opts);
    console.log(JSON.stringify({ n, w: c.w, h: c.h, ...c.opts, err: r.clusters.error, draws: r.draws, hits: Object.keys(r.hits) }));
  }
} else if (mode === '--real') {
  const c = realCase(...rest);
  const r = compute(gameMap(c.w, c.h, c.codes), c.opts);
  console.log(JSON.stringify({ real: rest.join('-'), err: r.clusters.error, draws: r.draws, sites: r.sites, hits: Object.keys(r.hits) }));
} else if (mode === '--write') {
  const cases = CASES.map(([name, make]) => {
    const start = Date.now();
    const c = make();
    console.log(`${name}: ${Date.now() - start} ms`);
    const r = compute(gameMap(c.w, c.h, c.codes), c.opts);
    if (r.clusters.error) throw new Error(`${name}: ${r.clusters.error}`);
    return {
      name, w: c.w, h: c.h, terrain: pack(c.codes), seed: c.opts.seed, types: c.opts.aktywneTypy,
      states: c.opts.rywaleNaKlaster, branches: Object.keys(r.hits).sort(), draws: r.draws, sites: r.sites, clusters: r.clusters,
    };
  });
  const picks = [
    pickCase('without-sea-field', 0, null), pickCase('sea-gate-off', 0, 0), pickCase('sea-gate-3', 0, 3),
    pickCase('sea-gate-99', 0, 99), pickCase('single-without-sea-field', 100466, null),
  ];
  const dominance = [
    dominanceCase('center-replaced', 0, 0), dominanceCase('center-replaced-sea-gate', 0, 2),
    dominanceCase('center-kept', 0, 99),
  ];
  const lines = (list) => `[\n${list.map((x) => JSON.stringify(x)).join(',\n')}\n]`;
  fs.writeFileSync(rest[0], `{"pin":"${PIN}","compute":${lines(cases)},\n"pick":${lines(picks)},\n"dominance":${lines(dominance)}}\n`);
  console.log(`ok: ${cases.length} + ${picks.length} + ${dominance.length} -> ${rest[0]}`);
}
