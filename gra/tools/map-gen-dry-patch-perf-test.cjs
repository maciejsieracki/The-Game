'use strict';
/**
 * RIVSLOW (R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1, runda 2): regresja czasu fazy
 * riversFill przy nierozwiązywalnych suchych łatach lądu (enforceMaxDryLowlandPatches).
 *
 * Asercje (standardowa mapa, rzeki medium, typ ziemia):
 *   - jednostkowe (pamięć porażek): w tym samym stanie sieci rzek łata dostaje MAX prób i nie więcej;
 *     po zmianie stanu sieci łata dostaje ponowną próbę; próba udana przed wyczerpaniem budżetu
 *     daje true (łata rozwiązywalna nie jest porzucona);
 *   - ziemia@123: riversFill <= 3 × mediana bazy (13 117 ms; limit 39 351 ms),
 *   - ziemia@9:   riversFill <= limit jak wyżej,
 *   - determinizm: dwa generowania ziarna 123 dają identyczny hash heksów.
 *
 * Tryby:
 *   node gra/tools/map-gen-dry-patch-perf-test.cjs            asercje powyżej (exit 0 = OK)
 *   node gra/tools/map-gen-dry-patch-perf-test.cjs --control  kontrola czerwona: pamięć porażek
 *       WYŁĄCZONA, ziemia@123 musi przekroczyć limit (exit 0 = kontrola czerwona potwierdzona)
 */

const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, `.dry-patch-perf-entry-${process.pid}.ts`);
const BUNDLE = path.join(__dirname, `.dry-patch-perf-bundle-${process.pid}.cjs`);

/** Mediana bazy (dc4149b70) riversFill, standardowa mapa, rzeki medium, typ ziemia. */
const MEDIAN_BASE_RIVERSFILL_MS = 13117;
const LIMIT_MULT = 3;
const LIMIT_MS = LIMIT_MULT * MEDIAN_BASE_RIVERSFILL_MS;

const DENSITY = { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' };

function bundle() {
  const esbuild = require('esbuild');
  fs.writeFileSync(
    ENTRY,
    "export { generujSwiat } from '../src/map/generator';\n"
      + "export { dryPatchFailMemoForTests, setDryPatchFailMemoForTests, hexKey } from '../src/map/gen-helpers';\n",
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

/** Jednostkowe: zachowanie pamięci porażek (bez generowania mapy, natychmiast). */
function memoUnitChecks(M, check) {
  const memo = M.dryPatchFailMemoForTests;
  const { hexKey } = M;
  const MAX = memo.MAX_DRY_PATCH_FORCE_FAILS;
  const hexes = {};
  const massSet = new Set();
  const addHex = (q, r, river) => {
    const k = hexKey(q, r);
    hexes[k] = { rzeka: { obecna: river } };
    massSet.add(k);
  };
  addHex(0, 0, false);
  addHex(1, 0, true);
  const patch = [[0, 0]];
  let calls = 0;
  const failing = () => { calls++; return false; };

  // 1) ta sama sieć: najwyżej MAX prób, potem odmowa bez wywołania próby
  for (let i = 0; i < MAX + 3; i++) memo.tryDryPatchWithFailMemo(hexes, patch, massSet, 'force', failing);
  check(calls === MAX, `pamięć: w tym samym stanie najwyżej MAX=${MAX} prób (wykonano ${calls})`);

  // 2) zmiana sieci rzek (rzeka w heksie łaty) odnawia budżet: próba ponowiona
  hexes[hexKey(0, 0)].rzeka = { obecna: true };
  const before = calls;
  memo.tryDryPatchWithFailMemo(hexes, patch, massSet, 'force', failing);
  check(calls === before + 1, 'pamięć: zmiana sieci rzek ponawia próbę łaty');

  // 3) łata rozwiązywalna: próba udana przed wyczerpaniem budżetu zwraca true
  const seq = [false, true];
  let k = 0;
  const flaky = () => seq[k++];
  const hexes2 = {};
  const mass2 = new Set();
  const kk = hexKey(5, 5);
  hexes2[kk] = { rzeka: { obecna: false } };
  mass2.add(kk);
  const ok1 = memo.tryDryPatchWithFailMemo(hexes2, [[5, 5]], mass2, 'force', flaky);
  const ok2 = memo.tryDryPatchWithFailMemo(hexes2, [[5, 5]], mass2, 'force', flaky);
  check(ok1 === false && ok2 === true, 'pamięć: łata rozwiązywalna (2. próba udana) nie jest porzucona');
}

function main() {
  const control = process.argv.includes('--control');
  const M = bundle();
  let failures = 0;
  const check = (ok, msg) => {
    console.log(`${ok ? 'PASS' : 'FAIL'}: ${msg}`);
    if (!ok) failures++;
  };
  try {
    if (control) {
      M.setDryPatchFailMemoForTests(false);
      const c = runOnce(M, 123, 'ziemia');
      console.log(`KONTROLA (pamięć wyłączona) ziemia@123 riversFill=${c.riversFillMs}ms (limit ${LIMIT_MS}ms)`);
      check(c.riversFillMs > LIMIT_MS, `kontrola czerwona: ${c.riversFillMs}ms > ${LIMIT_MS}ms`);
    } else {
      memoUnitChecks(M, check);
      const a = runOnce(M, 123, 'ziemia');
      console.log(`ziemia@123 riversFill=${a.riversFillMs}ms (limit ${LIMIT_MS}ms, ratio ${(a.riversFillMs / MEDIAN_BASE_RIVERSFILL_MS).toFixed(2)}x, hash ${a.hash})`);
      check(a.riversFillMs <= LIMIT_MS, `ziemia@123 riversFill ${a.riversFillMs}ms <= ${LIMIT_MS}ms`);

      const b = runOnce(M, 9, 'ziemia');
      console.log(`ziemia@9 riversFill=${b.riversFillMs}ms (limit ${LIMIT_MS}ms, ratio ${(b.riversFillMs / MEDIAN_BASE_RIVERSFILL_MS).toFixed(2)}x)`);
      check(b.riversFillMs <= LIMIT_MS, `ziemia@9 riversFill ${b.riversFillMs}ms <= ${LIMIT_MS}ms`);

      const a2 = runOnce(M, 123, 'ziemia');
      check(a2.hash === a.hash, `determinizm ziemia@123 hash ${a.hash} === ${a2.hash}`);
    }
  } finally {
    cleanup();
  }
  console.log(failures === 0 ? 'WYNIK: OK' : `WYNIK: ${failures} naruszeń`);
  process.exit(failures === 0 ? 0 : 1);
}

main();
