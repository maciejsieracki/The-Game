// R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224 - extreme land share / world density maps from the RUNNING web
// (pin 07d2fbd72). Consumer: ../p6_d4_land_modes.rs.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild
//   export ESBUILD=<TOOL>/node_modules/esbuild
//   node gen_land_modes.mjs maps    <DIR>/gra/src <cases.json> <outDir> [limitSeconds=600] [jobs=1]
//   node gen_land_modes.mjs resolve <DIR>/gra/src <web-resolve-land.json>
//   node gen_land_modes.mjs merge   <outDir> <web-land-modes.json> <name>...
//
// cases.json: [{ "name", "size", "typ", "seed", "land"?: percent, "density"?: { axis: tier } }, ...];
// without `land` the slider is untouched. `maps` runs every case in its own process, writes
// <outDir>/<name>.json and one line of <outDir>/status.tsv, and stops a case above the limit
// (recorded as TIMEOUT, never as a result). Finished cases are skipped on a rerun.
//
// The generator arguments are built by the web code itself, as in
// ../p6_d4_genopts_vectors/gen_genopts_vectors.mjs: statements of `applyMenuParams` and the
// `generujSwiatAsync(...)` arguments of `doStartGame` are cut out of the pinned `main.ts` by unique text
// anchors and compiled unchanged. The only change in the generator is a counter around `rand`,
// applied while bundling (the sources are not written).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const [, , mode, ...args] = process.argv;

// ---- web code under test --------------------------------------------------------------------------

async function loadWeb(srcArg) {
  const srcDir = path.resolve(srcArg);
  const main = fs.readFileSync(path.join(srcDir, 'main.ts'), 'utf8');
  /** Text from the unique `start` anchor through the first `end` after it (both included). */
  const cut = (start, end) => {
    const parts = main.split(start);
    if (parts.length !== 2) throw new Error(`anchor found ${parts.length - 1}x: ${start}`);
    const stop = parts[1].indexOf(end);
    if (stop < 0) throw new Error(`end anchor missing: ${end}`);
    return start + parts[1].slice(0, stop + end.length);
  };
  const CALL = 'newMap = await generujSwiatAsync(newSeed, rozmiar, _menuTypSwiata, {';
  const callArgs = cut(CALL, 'villageRewardsEnabled: params.villageRewardsEnabled ?? true,\n        }')
    .slice(CALL.length - 1);
  const harness = `
import { generujSwiat, rozmiarFromMenuLabel } from './map/generator';
import {
  clampMiastaPanstwaCount, DEFAULT_WORLD_DENSITY, defaultCivTypesFromMapLabel,
  defaultLandFractionPercentForTyp, defaultMiastaPanstwaFromMapLabel, typSwiataFromMenuLabel,
} from './map/newGameMapDefaults';
export * from './map/newGameMapDefaults';
type TypSwiata = any;
export function callArguments(params: any) {
  let _menuTypSwiata: any, _menuEpochId: any, _menuDifficulty: any, _menuMapSize: any;
  let _menuCivTypesCount: any, _menuSelectedAiCivIds: any, _menuCityStates: any, _menuRivals: any;
  let _menuWorldDensity: any, _gameSeed: any;
  ${cut("const VALID_TYP: TypSwiata[] = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];\n      const resolveTypSwiata", '_menuDifficulty = diff;')}
  ${cut('const csOverrideRaw = params.advanced?.cityStateDifficultyOverride;', '\n')}
  ${cut("_menuMapSize = params.mapSize || 'Standardowy';", '_menuWorldDensity = params.worldDensity ?? { ...DEFAULT_WORLD_DENSITY };')}
  ${cut('const rozmiar = rozmiarFromMenuLabel(_menuMapSize);\n      const newSeed = params.seed > 0', '_gameSeed = newSeed;')}
  const genOpts = ${callArgs};
  return { seed: newSeed, rozmiar, typ: _menuTypSwiata, genOpts };
}
export const run = (a: any) => generujSwiat(a.seed, a.rozmiar, a.typ, a.genOpts);
`;
  const countRand = {
    name: 'count-rand',
    setup(b) {
      b.onLoad({ filter: /[\\/]map[\\/]generator\.ts$/ }, (a) => {
        const RAND = 'const rand = mulberry32(effectiveSeed);';
        const parts = fs.readFileSync(a.path, 'utf8').split(RAND);
        if (parts.length !== 2) throw new Error('rand anchor not unique');
        return {
          contents: parts.join('const __rand0 = mulberry32(effectiveSeed); const rand = () => { (globalThis as any).__rc++; return __rand0(); };'),
          loader: 'ts',
        };
      });
    },
  };
  const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD, 'lib', 'main.js')).href);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'land-modes-'));
  try {
    const outfile = path.join(tmp, 'gen.mjs');
    await esbuild.build({
      stdin: { contents: harness, resolveDir: srcDir, loader: 'ts' },
      bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error', plugins: [countRand],
    });
    return await import(pathToFileURL(outfile).href);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** Wizard DTO of a case; everything not named in the case is an untouched wizard default. */
function wizard(web, c) {
  const landFractionCustom = c.land !== undefined;
  const landFractionPercent = c.land ?? web.defaultLandFractionPercentForTyp(c.typ);
  return {
    civId: 'rzymianie', epochId: 'kamien', difficulty: 'Normalny', mapSize: c.size, typSwiata: c.typ, seed: c.seed,
    civTypesCount: web.defaultCivTypesFromMapLabel(c.size),
    cityStatesCount: web.defaultMiastaPanstwaFromMapLabel(c.size),
    worldDensity: { ...web.DEFAULT_WORLD_DENSITY, ...(c.density ?? {}) },
    villageRewardsEnabled: true,
    landFractionPercent,
    advanced: { landFractionPercent, landFractionCustom },
  };
}

// ---- one map (same shape as p6_d4_genopts_vectors/web-genopts.json) --------------------------------

const T_CODE = {
  morze: 'S', plytkie_morze: 's', laka: 'L', rownina: 'R', pustynia: 'P', wzgorza: 'W', gory: 'G', polarny: 'X',
};
const O_CODE = {
  brak: '.', las: 'F', zloze_gliny: 'c', zloze_rudy: 'o', zloze_konia: 'h', zloze_owiec: 'w', zloze_bydla: 'b', zloze_lamy: 'l',
};

function runCase(web, c) {
  const params = wizard(web, c);
  const call = web.callArguments(params);
  globalThis.__rc = 0;
  console.info = () => {};
  const map = web.run(call);
  const keys = Object.keys(map.hexes);
  let terrain = '';
  let overlay = '';
  let river = '';
  const edges = [];
  const deposits = [];
  const villages = [];
  keys.forEach((k, i) => {
    const h = map.hexes[k];
    const t = T_CODE[h.terenBazowy];
    const o = O_CODE[h.nakladka];
    if (!t || !o) throw new Error(`unknown code ${h.terenBazowy}/${h.nakladka}`);
    terrain += t;
    overlay += o;
    river += h.rzeka?.obecna ? '1' : '0';
    if (h.rzeka?.obecna && h.rzeka.krawedzie?.length) edges.push(`${i}:${h.rzeka.krawedzie.join(',')}`);
    if (h.zloze != null || h.zlozeMinEra != null) deposits.push(`${i}:${h.zloze ?? ''}:${h.zlozeMinEra ?? ''}`);
    if (h.wioska?.istnieje) villages.push(k);
  });
  return {
    name: c.name, params, genOpts: call.genOpts, rozmiar: call.rozmiar, seed: map.seed,
    keysFirst: keys[0], keysLast: keys[keys.length - 1], count: keys.length, randCalls: globalThis.__rc,
    terrain, overlay, river, edges, deposits, villages,
    paths: map.riverPaths.map((p) => p.map((h) => `${h.q},${h.r}`).join(';')),
    kinds: map.riverPathKinds,
    starts: map.startPositions.map((p) => `${p.q},${p.r}`),
  };
}

// ---- modes ----------------------------------------------------------------------------------------

if (mode === 'one') {
  const [srcDir, casesArg, index, out] = args;
  const web = await loadWeb(srcDir);
  const result = runCase(web, JSON.parse(fs.readFileSync(casesArg, 'utf8'))[Number(index)]);
  fs.writeFileSync(`${out}.part`, JSON.stringify(result));
  fs.renameSync(`${out}.part`, out);
} else if (mode === 'maps') {
  const [srcDir, casesArg, outDir, limit = '600', jobs = '1'] = args;
  fs.mkdirSync(outDir, { recursive: true });
  const queue = JSON.parse(fs.readFileSync(casesArg, 'utf8')).map((c, i) => [i, c]);
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [i, c] = next;
      const out = path.join(outDir, `${c.name}.json`);
      if (fs.existsSync(out)) continue;
      const t0 = Date.now();
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'one', srcDir, casesArg, String(i), out],
        { stdio: ['ignore', 'inherit', 'inherit'] });
      let late = false;
      const timer = setTimeout(() => { late = true; child.kill('SIGKILL'); }, Number(limit) * 1000);
      const code = await new Promise((done) => { child.on('exit', done); });
      clearTimeout(timer);
      const state = late ? 'TIMEOUT' : code === 0 ? 'OK' : 'ERROR';
      fs.appendFileSync(path.join(outDir, 'status.tsv'), `${c.name}\t${state}\t${Math.round((Date.now() - t0) / 1000)}\n`);
    }
  };
  await Promise.all(Array.from({ length: Number(jobs) }, worker));
} else if (mode === 'resolve') {
  const [srcDir, out] = args;
  const web = await loadWeb(srcDir);
  // Numbers are written as strings: `serde_json` may miss the last bit of a JSON number.
  const inputs = [
    'noOptions', null, NaN, Infinity, -Infinity, -1, 0, 0.05, 0.149, 0.1499999999999999, 0.15,
    0.1500000000000001, 0.2, 0.3, 0.5, 0.6, 0.8, 0.8499999999999999, 0.85, 0.8500000000000001, 0.851, 0.95, 1, 80,
  ];
  const rows = [];
  for (const typ of ['kontynenty', 'pangea', 'wyspy', 'ziemia']) {
    for (const input of inputs) {
      const opts = input === 'noOptions' ? undefined : input === null ? {} : { landFraction: input };
      rows.push({ typ, input: input === null ? null : String(input), expected: String(web.resolveLandFraction(opts, typ)) });
    }
  }
  // `resolveWorldGenNumbers` of every density axis at both ends: the desert tier never reaches the final
  // map of the web (`applyClimateBandsToHexes`, gen-helpers.ts:3380, repaints flat land), so its
  // threshold is compared here.
  const axes = ['resources', 'rivers', 'desert', 'forest', 'relief'];
  const numbers = [];
  for (const mapSizeMenuLabel of ['Malenki', 'Mały']) {
    for (const axis of [...axes, 'all']) {
      for (const tier of ['low', 'high']) {
        const worldDensity = Object.fromEntries(axes.map((a) => [a, axis === 'all' || a === axis ? tier : 'medium']));
        const expected = web.resolveWorldGenNumbers({ worldDensity, mapSizeMenuLabel });
        for (const [k, v] of Object.entries(expected)) if (typeof v === 'number') expected[k] = String(v);
        numbers.push({ mapSizeMenuLabel, worldDensity, expected });
      }
    }
  }
  fs.writeFileSync(out, `{"pin":"${PIN}","percentOpts":${JSON.stringify(web.LAND_FRACTION_PERCENT_OPTS)},"rows":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n],"numbers":[\n${numbers.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`);
} else if (mode === 'merge') {
  const [outDir, out, ...names] = args;
  const cases = names.map((n) => fs.readFileSync(path.join(outDir, `${n}.json`), 'utf8'));
  fs.writeFileSync(out, `{"pin":"${PIN}","cases":[\n${cases.join(',\n')}\n]}\n`);
} else {
  console.error('usage: see the header of this file');
  process.exit(2);
}
