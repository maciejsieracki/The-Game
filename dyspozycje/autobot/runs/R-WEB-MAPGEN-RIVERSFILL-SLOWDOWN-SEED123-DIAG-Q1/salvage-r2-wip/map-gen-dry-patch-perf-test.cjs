'use strict';
/**
 * RIVSLOW (R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1, runda 2): regresja czasu fazy
 * riversFill przy nierozwiązywalnych suchych łatach lądu (enforceMaxDryLowlandPatches).
 *
 * Asercje (standardowa mapa, rzeki medium, typ ziemia):
 *   - ziemia@123: riversFill <= 3 × mediana bazy (13 312 ms zmierzone; limit 45 s wg dispatchu),
 *   - ziemia@9:   riversFill <= 3 × mediana riversFill ziemia (13 117 ms; limit 3× = 39 s),
 *   - determinizm: dwa generowania tego samego ziarna (123) dają identyczny hash heksów.
 *
 * Użycie: node gra/tools/map-gen-dry-patch-perf-test.cjs
 * Exit code 0 = wszystkie asercje spełnione, 1 = naruszenie.
 */

const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, `.dry-patch-perf-entry-${process.pid}.ts`);
const BUNDLE = path.join(__dirname, `.dry-patch-perf-bundle-${process.pid}.cjs`);

/** Mediany bazy (dc4149b70) riversFill, standardowa mapa, rzeki medium, typ ziemia. */
const MEDIAN_BASE_RIVERSFILL_MS = 13117;
const LIMIT_MULT = 3;
const LIMIT_MS = LIMIT_MULT * MEDIAN_BASE_RIVERSFILL_MS;

const DENSITY = { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' };

function bundle() {
  const esbuild = require('esbuild');
  fs.writeFileSync(
    ENTRY,
    "export { generujSwiat } from '../src/map/generator';\n",
    'utf8',
  );
  esbuild.buildSync({
    entryPoints: [ENTRY],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile: BUNDLE,
    absWorkingDir: GRA,
    loader: { '.ts': 'ts', '.json': 'json' },
    logLevel: 'silent',
  });
  return require(BUNDLE);
}

function cleanup() {
  for (const f of [ENTRY, BUNDLE]) {
    try { fs.unlinkSync(f); } catch (_) { /* brak pliku = OK */ }
  }
}

function hexHash(hexes) {
  const keys = Object.keys(hexes).sort();
  let h = 0;
  for (const k of keys) {
    const hex = hexes[k];
    const s = `${k}:${hex.terenBazowy}:${hex.nakladka ?? ''}:${hex.rzeka?.obecna ? 'R' : ''}`;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(16);
}

/** Generuje mapę i zwraca czas fazy riversFill (z logu generatora) oraz hash heksów. */
function runOnce(M, seed, typ) {
  let riversFillMs = NaN;
  const origInfo = console.info;
  console.info = (...args) => {
    const s = args.join(' ');
    const m = /riversFill=(\d+)/.exec(s);
    if (s.startsWith('[civ] mapGen ms') && m) riversFillMs = Number(m[1]);
  };
  let map;
  try {
    map = M.generujSwiat(seed, 'standardowy', typ, { worldDensity: DENSITY });
  } finally {
    console.info = origInfo;
  }
  return { riversFillMs, hash: hexHash(map.hexes) };
}

function main() {
  const M = bundle();
  let failures = 0;
  const check = (ok, msg) => {
    console.log(`${ok ? 'PASS' : 'FAIL'}: ${msg}`);
    if (!ok) failures++;
  };
  try {
    const a = runOnce(M, 123, 'ziemia');
    console.log(`ziemia@123 riversFill=${a.riversFillMs}ms (limit ${LIMIT_MS}ms, hash ${a.hash})`);
    check(a.riversFillMs <= LIMIT_MS, `ziemia@123 riversFill ${a.riversFillMs}ms <= ${LIMIT_MS}ms`);

    const b = runOnce(M, 9, 'ziemia');
    console.log(`ziemia@9 riversFill=${b.riversFillMs}ms (limit ${LIMIT_MS}ms)`);
    check(b.riversFillMs <= LIMIT_MS, `ziemia@9 riversFill ${b.riversFillMs}ms <= ${LIMIT_MS}ms`);

    const a2 = runOnce(M, 123, 'ziemia');
    check(a2.hash === a.hash, `determinizm ziemia@123 hash ${a.hash} === ${a2.hash}`);
  } finally {
    cleanup();
  }
  console.log(failures === 0 ? 'WYNIK: OK' : `WYNIK: ${failures} naruszeń`);
  process.exit(failures === 0 ? 0 : 1);
}

main();
