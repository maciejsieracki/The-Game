'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const graRoot = path.resolve(__dirname, '..');
const helperPath = path.join(graRoot, 'src/game/ai-difficulty-bonus.ts');
const mainPath = path.join(graRoot, 'src/main.ts');
const esbuild = require(path.join(graRoot, 'node_modules/esbuild'));
const tempRoot = process.env.TMPDIR || os.tmpdir();
const tmp = fs.mkdtempSync(path.join(tempRoot, 'bonus-pending-regression.'));
const helperDir = path.dirname(helperPath);
function assertMainInvocation(source) {
  assert.match(source,
    /grantDifficultyStartBonusesForMajorCapital\(sc\.ownerId, c, toSpawn\.slice\(toSpawn\.indexOf\(sc\) \+ 1\)\);/,
    'main passes only the not-yet-processed queue tail');
  assert.match(source,
    /futureSpawnCities: Array<\{ q: number; r: number; ownerId: number; name: string \}> = \[\]/,
    'main queue-tail argument is typed separately from City[]');
}

function bundleHelper(source, name) {
  const outfile = path.join(tmp, `${name}.cjs`);
  esbuild.buildSync({
    stdin: { contents: `${source}\nexport { hexDistance, MIN_CITY_DISTANCE, MIN_CITY_DISTANCE_START_CITY_STATE };\n`, loader: 'ts', resolveDir: helperDir, sourcefile: 'ai-difficulty-bonus.ts' },
    outfile, bundle: true, platform: 'node', format: 'cjs', target: 'node24',
    logLevel: 'silent',
  });
  return require(outfile);
}

try {
  const mainSource = fs.readFileSync(mainPath, 'utf8');
  const helperSource = fs.readFileSync(helperPath, 'utf8');
  assert.match(helperSource, /futureOccupiedPositions: Array<\{ q: number; r: number; isCityState: boolean \}> = \[\]/,
    'patched bonus helper API is present');
  const guard = '    const futureCollision = futureOccupiedPositions.some(pos => {\n      const minDist = pos.isCityState ? MIN_CITY_DISTANCE_START_CITY_STATE : MIN_CITY_DISTANCE;\n      return hexDistance(c.q, c.r, pos.q, pos.r) < minDist;\n    });\n    if (futureCollision) continue;\n';
  assert.equal(helperSource.split(guard).length - 1, 1, 'patched pending-slot distance guard is present once');
  const actual = bundleHelper(helperSource, 'actual-helper');
  assertMainInvocation(mainSource);

  const map = { hexes: {} };
  for (let q = -30; q <= 30; q++) for (let r = -30; r <= 30; r++) map.hexes[`${q},${r}`] = { terenBazowy: 'laka', nakladka: 'brak', ulepszenie: 'brak' };
  const distance = (a, b) => actual.hexDistance(a.q, a.r, b.q, b.r);
  const cities = [{ q: 0, r: 0, ownerId: 1, population: 1, level: 1 }];
  const base = actual.pickBonusCityHex(map, cities, 0, 0, []);
  assert.ok(base, 'open map yields a baseline bonus city');
  assert.equal(distance({ q: 0, r: 0 }, base), actual.MIN_CITY_DISTANCE);

  const offsetAtDistance = d => {
    for (let q = -d; q <= d; q++) for (let r = -d; r <= d; r++) {
      if (actual.hexDistance(0, 0, q, r) === d) return { q, r };
    }
    throw new Error(`no offset at distance ${d}`);
  };
  const beside = (origin, d) => {
    const o = offsetAtDistance(d);
    return { q: origin.q + o.q, r: origin.r + o.r };
  };
  const futureAt = (d, isCityState) => [{ ...beside(base, d), isCityState }];

  // Pairwise threshold 3: distance 2 is blocked; distance 3 and 4 remain allowed.
  assert.notDeepEqual(actual.pickBonusCityHex(map, cities, 0, 0, futureAt(2, true)), base, 'CS at d=2 blocks the baseline hex');
  assert.deepEqual(actual.pickBonusCityHex(map, cities, 0, 0, futureAt(3, true)), base, 'CS threshold is strict <3');
  assert.deepEqual(actual.pickBonusCityHex(map, cities, 0, 0, futureAt(4, true)), base, 'CS at d=4 does not block under threshold 3');
  // F1019's configured MIN_CITY_DISTANCE is 4; d=3 is blocked and d=4/5 are allowed.
  assert.equal(actual.MIN_CITY_DISTANCE, 4, 'test uses the pinned F1019 production value, not a changed balance constant');
  assert.notDeepEqual(actual.pickBonusCityHex(map, cities, 0, 0, futureAt(3, false)), base, 'major at d=3 blocks the baseline hex');
  assert.deepEqual(actual.pickBonusCityHex(map, cities, 0, 0, futureAt(4, false)), base, 'major threshold is strict <4 in this F1019 data');
  assert.deepEqual(actual.pickBonusCityHex(map, cities, 0, 0, futureAt(5, false)), base, 'major at d=5 remains allowed');

  const params = { startoweJednostki: 1, startoweMiasta: 1 };
  const allHexesOccupied = [];
  for (let q = -30; q <= 30; q++) for (let r = -30; r <= 30; r++) allHexesOccupied.push({ q, r, isCityState: true });
  const blocked = actual.planMajorAiDifficultyStartBonuses(0, 0, params, map, cities, true, allHexesOccupied);
  assert.equal(blocked.cities.length, 0, 'total blockage does not found a bonus city');
  assert.equal(blocked.extraCitiesBlocked, true, 'total blockage still marks the existing blocked result');
  assert.equal(blocked.units.length, 2, 'existing fallback adds one unit for the blocked bonus city');
  const normal = actual.planMajorAiDifficultyStartBonuses(0, 0, { startoweJednostki: 1, startoweMiasta: 0 }, map, cities, true, futureAt(2, true));
  assert.equal(normal.cities.length, 0, 'normal difficulty does not add a bonus city');
  assert.equal(normal.extraCitiesBlocked, false, 'normal zero-city setting is unaffected by future occupancy');
  assert.equal(normal.units.length, 1, 'normal starting units are unchanged');

  // Negative mutation: remove only the new guard. The same threshold-5 assertion must fail.
  const mutantSource = helperSource.replace(guard, '');
  const mutant = bundleHelper(mutantSource, 'negative-mutant');
  assert.deepEqual(mutant.pickBonusCityHex(map, cities, 0, 0, futureAt(3, false)), base, 'negative mutant demonstrates unprotected collision candidate');
  assert.throws(() => assert.notDeepEqual(mutant.pickBonusCityHex(map, cities, 0, 0, futureAt(3, false)), base), assert.AssertionError,
    'the protected-distance regression assertion catches removal of the guard');

  console.log(JSON.stringify({
    ok: true,
    mainInvocation: 'verified future toSpawn tail call',
    thresholds: { cityState: 'd<3 blocked; d=3/4 allowed', major: 'F1019 MIN_CITY_DISTANCE=4: d<4 blocked; d=4/5 allowed' },
    normal: 'zero startoweMiasta preserves no-bonus behavior and existing unit count',
    totalBlockFallback: { cities: blocked.cities.length, extraCitiesBlocked: blocked.extraCitiesBlocked, units: blocked.units.length },
    negativeMutation: 'caught: removing future-occupancy guard makes the d=3 major assertion fail',
    sourceMode: 'tests the applied repo bytes; no in-memory positive patching',
  }, null, 2));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
  assert.equal(fs.existsSync(tmp), false, 'private test directory removed');
}
