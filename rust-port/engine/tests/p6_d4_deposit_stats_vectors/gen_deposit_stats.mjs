// D4 deposit distribution - statistics and map hashes from the RUNNING web code (pin 07d2fbd72).
// Topic: R-CLAUDE-D4-ZLOZA-ROZKLAD-20261224. Consumers: ../p6_d4_deposit_stats.rs and the sweep in the run dir.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild
//   TOOL=<TOOL> node gen_deposit_stats.mjs <DIR>/gra/src <configs.json> <out.json>
// Optional env: JOBS=<n> (default 1) parallel maps; LIMIT_S=<s> (default 600) time limit of one map;
// DUMP=<dir>: canonical part texts of every map as <dir>/web-<name>-<part>.txt.
// Every map runs in its own node process. A map over the limit is written to `notMeasured`, never to `cases`.
//
// configs.json: [{ "size": "Malenki|Mały|Standardowy", "typ": "kontynenty|pangea|wyspy|ziemia",
//                  "seed": 20011, "resources": "low|medium|high" }, ...]
//
// genOpts are those of a wizard game with only map size, world type and the resources density chosen. They are read
// from ../p6_d4_golden_maps_vectors, recorded there from the real wizard (jsdom; gen_d4_golden_maps.mjs):
// newGameFlow.ts:2108-2185 (buildParams), :467-477 (land share follows the world type), :773-792 (the number of
// civilisation types is clamped when the size is changed from Standardowy), main.ts:44955-44964 (doStartGame).
// Only `worldDensity.resources` is replaced (newGameFlow.ts:2114).
// The map comes from `generujSwiat`, the call `map/genWorker.ts` makes; rand() calls are counted without
// touching the sources. gen-helpers.ts gets one appended `export { ... }` line (no code change), so that the
// coverage statistics use the web's own private predicates.
//
// Canonical serialisation and hashes: identical to p6_d4_golden_maps_vectors/golden.rs.
// stats (final map; every count is a number of hexes):
//   land       hexes that are neither sea nor coast
//   field      "<hex.zloze>@<terenBazowy>"
//   overlay    "<hex.nakladka, deposit overlays only>@<terenBazowy>"
//   eras       "<hex.zloze or "">:<hex.zlozeMinEra or "">" (hexes that have either)
//   coverage   grid cells of `fairPlayResourceCellSize(relief)` in land masses >= 8 hexes (the masses and cells of
//              `ensureDepositGridCoverage`): cells that can host the package, those with each fair-play deposit, with all
//   onWater    `countDepositsOnWater`
//   offRule    "<id>@<terenBazowy>" of deposits whose web rule (`allowedOn` + `requiresCoastalLand`) is false

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const SLUG = { Malenki: 'malenki', Mały: 'maly', Standardowy: 'standardowy' };
const nameOf = (c) => `${SLUG[c.size]}-${c.typ}-${c.seed}-${c.resources}`;

function fnv1a64(text) {
  let hi = 0xcbf29ce4;
  let lo = 0x84222325;
  for (const byte of Buffer.from(text, 'utf8')) {
    lo = (lo ^ byte) >>> 0;
    const low = lo * 0x1b3;
    hi = (Math.imul(hi, 0x1b3) + Math.floor(low / 0x100000000) + ((lo << 8) >>> 0)) >>> 0;
    lo = low >>> 0;
  }
  return hi.toString(16).padStart(8, '0') + lo.toString(16).padStart(8, '0');
}
if (fnv1a64('a') !== 'af63dc4c8601ec8c' || fnv1a64('foobar') !== '85944171f73967e8') throw new Error('fnv1a64');

function canonicalParts(map, randCalls) {
  const entries = Object.entries(map.hexes);
  const perHex = (f) => entries.map(([k, h]) => `${k}=${f(h)}\n`).join('');
  if (map.riverPaths.length !== map.riverPathKinds.length) throw new Error('riverPathKinds length');
  return {
    keys: entries.map(([k]) => `${k}\n`).join(''),
    terrain: perHex((h) => h.terenBazowy),
    overlay: perHex((h) => h.nakladka),
    rivers: perHex((h) => `${h.rzeka.obecna ? 1 : 0}:${h.rzeka.krawedzie.join(',')}`),
    deposits: perHex((h) => `${h.zloze ?? ''}:${h.zlozeMinEra ?? ''}`),
    villages: perHex((h) => (h.wioska.istnieje ? 1 : 0)),
    riverPaths: map.riverPaths.map((p, i) => `${map.riverPathKinds[i]}:${p.map((c) => `${c.q},${c.r}`).join(';')}\n`).join(''),
    starts: map.startPositions.map((p) => `${p.q},${p.r}\n`).join(''),
    randCalls: `${randCalls}\n`,
  };
}

function depositStats(web, hexes, reliefTier) {
  const [field, overlay, eras, offRule] = [{}, {}, {}, {}];
  const add = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  let land = 0;
  for (const [key, h] of Object.entries(hexes)) {
    const [q, r] = key.split(',').map(Number);
    if (!web.isWaterTerrainLocal(h.terenBazowy)) land++;
    const found = [];
    if (h.zloze) {
      add(field, `${h.zloze}@${h.terenBazowy}`);
      found.push(web.DEPOSIT_RULES.find((x) => x.id === h.zloze) ?? h.zloze);
    }
    if (h.nakladka !== 'brak' && h.nakladka !== 'las') {
      add(overlay, `${h.nakladka}@${h.terenBazowy}`);
      found.push(web.DEPOSIT_RULES.find((x) => x.nakladka === h.nakladka) ?? h.nakladka);
    }
    if (h.zloze || h.zlozeMinEra != null) add(eras, `${h.zloze ?? ''}:${h.zlozeMinEra ?? ''}`);
    for (const rule of found) {
      const ok = typeof rule !== 'string' && rule.allowedOn(h)
        && (!rule.requiresCoastalLand || web.isCoastalLandHex(hexes, q, r));
      if (!ok) add(offRule, `${typeof rule === 'string' ? rule : rule.id}@${h.terenBazowy}`);
    }
  }
  const ids = web.FAIR_PLAY_DEPOSIT_IDS;
  const coverage = { cells: 0, ...Object.fromEntries(ids.map((id) => [id, 0])), full: 0 };
  const cellSize = web.fairPlayResourceCellSize(reliefTier);
  const minLand = web.minLandHexesForFairPlayCell(cellSize);
  for (const mass of web.groupLandMassKeys(hexes).filter((m) => m.length >= 8)) {
    let [need, hit] = [0, 0];
    for (const cell of web.landHexesByCoverageCell(new Set(mass), cellSize).values()) {
      if (!web.cellCanHostDepositPackage(cell, hexes, minLand)) continue;
      need++;
      const has = ids.filter((id) => web.cellCarriesDepositType(cell, hexes, id));
      for (const id of has) coverage[id]++;
      if (has.length === ids.length) hit++;
    }
    if (web.depositGridCoverageRatio(mass, hexes, cellSize) !== (need > 0 ? hit / need : 1)) {
      throw new Error('coverage count differs from depositGridCoverageRatio');
    }
    coverage.cells += need;
    coverage.full += hit;
  }
  return {
    land, field: sorted(field), overlay: sorted(overlay), eras: sorted(eras), coverage,
    onWater: web.countDepositsOnWater(hexes), offRule: sorted(offRule),
  };
}

async function buildBundle(srcDir, outfile) {
  const esbuild = createRequire(path.join(path.resolve(process.env.TOOL), 'noop.js'))('esbuild');
  const helpers = path.join(srcDir, 'map', 'gen-helpers.ts');
  const plugin = {
    name: 'count-rand-and-expose',
    setup(b) {
      b.onResolve({ filter: /^\.\/gen-helpers$/ }, (a) => (
        a.importer === path.join(srcDir, 'map', 'generator.ts') ? { path: 'gen-helpers-counted', namespace: 'counted' } : undefined
      ));
      b.onLoad({ filter: /.*/, namespace: 'counted' }, () => ({
        contents: `export * from ${JSON.stringify(helpers)};
import { mulberry32 as real } from ${JSON.stringify(helpers)};
export function mulberry32(seed) {
  globalThis.__d4streams++;
  const next = real(seed);
  return () => { globalThis.__d4rand++; return next(); };
}`,
        loader: 'js', resolveDir: srcDir,
      }));
      b.onLoad({ filter: /map[\\/]gen-helpers\.ts$/ }, () => ({
        contents: `${fs.readFileSync(helpers, 'utf8')}
export { cellCanHostDepositPackage, cellCarriesDepositType, isCoastalLandHex, isWaterTerrainLocal };
`,
        loader: 'ts',
      }));
    },
  };
  await esbuild.build({
    stdin: {
      contents: `
export { generujSwiat, rozmiarFromMenuLabel } from './map/generator';
export {
  DEPOSIT_RULES, FAIR_PLAY_DEPOSIT_IDS, cellCanHostDepositPackage, cellCarriesDepositType, countDepositsOnWater,
  depositGridCoverageRatio, fairPlayResourceCellSize, groupLandMassKeys, isCoastalLandHex, isWaterTerrainLocal,
  landHexesByCoverageCell, minLandHexesForFairPlayCell,
} from './map/gen-helpers';`,
      resolveDir: srcDir, loader: 'ts',
    },
    bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error', plugins: [plugin],
    define: { 'import.meta.env': '{}', 'import.meta.glob': '__viteGlobStub' },
    banner: { js: 'const __viteGlobStub = () => ({});' },
  });
}

function wizardGenOpts(c) {
  const file = { Malenki: 'web-d4-76x52', Mały: 'web-d4-108x74', Standardowy: 'web-d4-168x120' }[c.size];
  const url = new URL(`../p6_d4_golden_maps_vectors/${file}.json`, import.meta.url);
  const recorded = JSON.parse(fs.readFileSync(url, 'utf8'));
  const genOpts = recorded.cases.find((x) => x.typ === c.typ)?.genOpts;
  if (recorded.pin !== PIN || genOpts?.mapSizeMenuLabel !== c.size) throw new Error(`no wizard genOpts: ${nameOf(c)}`);
  return { ...genOpts, worldDensity: { ...genOpts.worldDensity, resources: c.resources } };
}

// Child process: one map.
async function runOne(bundle, c, out) {
  const web = await import(pathToFileURL(bundle).href);
  const genOpts = wizardGenOpts(c);
  globalThis.__d4rand = 0;
  globalThis.__d4streams = 0;
  console.info = () => {};
  const t0 = Date.now();
  const map = web.generujSwiat(c.seed, web.rozmiarFromMenuLabel(c.size), c.typ, genOpts);
  const ms = Date.now() - t0;
  if (globalThis.__d4streams !== 1) throw new Error(`mulberry32 streams ${globalThis.__d4streams}`);
  if (map.seed !== c.seed) throw new Error('seed');
  const parts = canonicalParts(map, globalThis.__d4rand);
  if (process.env.DUMP) {
    for (const [k, v] of Object.entries(parts)) {
      fs.writeFileSync(path.join(process.env.DUMP, `web-${nameOf(c)}-${k}.txt`), v);
    }
  }
  fs.writeFileSync(out, JSON.stringify({
    ms,
    case: {
      name: nameOf(c), size: c.size, typ: c.typ, seed: c.seed, resources: c.resources,
      width: map.szerokoscQ, height: map.wysokoscR, genOpts,
      full: fnv1a64(Object.entries(parts).map(([k, v]) => `#${k}\n${v}`).join('')),
      parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, fnv1a64(v)])),
      randCalls: globalThis.__d4rand,
      stats: depositStats(web, map.hexes, genOpts.worldDensity.relief),
    },
  }));
}

if (process.argv[2] === '--one') {
  await runOne(process.argv[3], JSON.parse(process.argv[4]), process.argv[5]);
} else {
  const [, , srcArg, configsArg, outArg] = process.argv;
  if (!srcArg || !configsArg || !outArg || !process.env.TOOL) {
    console.error('usage: TOOL=<dir with node_modules> node gen_deposit_stats.mjs <gra/src> <configs.json> <out.json>');
    process.exit(2);
  }
  const limitMs = Number(process.env.LIMIT_S ?? 600) * 1000;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4-deposits-'));
  const bundle = path.join(tmp, 'map.mjs');
  await buildBundle(path.resolve(srcArg), bundle);
  const configs = JSON.parse(fs.readFileSync(configsArg, 'utf8'));
  const results = configs.map(() => null);
  const save = () => {
    const cases = results.filter((x) => x?.case).map((x) => JSON.stringify(x.case));
    const notMeasured = results.filter((x) => x?.reason);
    // One case per line keeps the file small and the diff readable.
    fs.writeFileSync(outArg, `{"pin":"${PIN}","notMeasured":${JSON.stringify(notMeasured)},"cases":[\n${cases.join(',\n')}\n]}\n`);
  };
  let next = 0;
  const worker = async () => {
    while (next < configs.length) {
      const i = next++;
      const c = configs[i];
      const out = path.join(tmp, `${i}.json`);
      const started = Date.now();
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', bundle, JSON.stringify(c), out],
        { stdio: ['ignore', 'ignore', 'inherit'] });
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, limitMs);
      const code = await new Promise((resolve) => { child.on('close', resolve); });
      clearTimeout(timer);
      if (code === 0) {
        results[i] = JSON.parse(fs.readFileSync(out, 'utf8'));
        console.log(`${i} ${nameOf(c)}: ${results[i].ms} ms, full=${results[i].case.full}`);
      } else {
        const reason = timedOut ? `limit ${limitMs / 1000} s` : `exit code ${code}`;
        results[i] = { name: nameOf(c), reason };
        console.log(`${i} ${nameOf(c)}: NOT MEASURED (${reason}) after ${Date.now() - started} ms`);
      }
      save();
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.JOBS ?? 1) }, worker));
  fs.rmSync(tmp, { recursive: true, force: true });
  const bad = results.filter((x) => x.reason).length;
  console.log(`measured ${results.length - bad}, not measured ${bad} -> ${outArg}`);
}
