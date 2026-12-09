'use strict';
/**
 * RIVSLOW (R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1, runda 2): regresja czasu fazy
 * riversFill przy nierozwiązywalnych suchych łatach lądu (enforceMaxDryLowlandPatches).
 *
 * Asercje (standardowa mapa, rzeki medium, typ ziemia):
 *   - jednostkowe (pamięć porażek): w tym samym stanie sieci rzek łata dostaje MAX prób i nie więcej;
 *     po zmianie stanu sieci łata dostaje ponowną próbę; próba udana przed wyczerpaniem budżetu
 *     daje true (łata rozwiązywalna nie jest porzucona);
 *   - czas (R-WEB-TESTDEBT-PANGEA-BBOXFILL-THRESHOLD-AND-PERF-TEST-ROBUSTNESS-Q1): zamiast limitu
 *     wall-clock — CZAS CPU procesu (process.cpuUsage) generowania ziarna 123 (mediana z 3 przebiegów)
 *     względem PRZEBIEGU ODNIESIENIA w tym samym teście (ziarno 9, mediana z 3 przebiegów, ten sam
 *     typ/rozmiar/gęstość). Próg względny: CPU(123) <= PERF_REL_MAX × CPU(9). Pomiar zmierzony na tej
 *     maszynie: stosunek 1,17–1,19 w 3 przebiegach pod obciążeniem (2 procesy CPU, ~4 rdzenie);
 *     kontrola (sztuczne opóźnienie = CPU odniesienia) daje 2,13. Próg 1,6 zostawia margines na szum
 *     i wykrywa 2× regres.
 *   - determinizm: trzy generowania ziarna 123 dają identyczny hash heksów.
 *
 * Tryby:
 *   node gra/tools/map-gen-dry-patch-perf-test.cjs            asercje powyżej (exit 0 = OK)
 *   node gra/tools/map-gen-dry-patch-perf-test.cjs --control  kontrola czerwona: każdy przebieg
 *       ziarna 123 dostaje SZTUCZNE OPÓŹNIENIE równe CPU przebiegu odniesienia (= 2× regres);
 *       test musi wykryć przekroczenie progu (exit 0 = kontrola czerwona potwierdzona)
 */

const fs = require('fs');
const path = require('path');
const { cpuUsage } = process;

const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, `.dry-patch-perf-entry-${process.pid}.ts`);
const BUNDLE = path.join(__dirname, `.dry-patch-perf-bundle-${process.pid}.cjs`);

/** Próg względny: CPU(ziarno 123) / CPU(ziarno 9, przebieg odniesienia w tym samym teście). */
const PERF_REL_MAX = 1.6;
const SEED_MEASURED = 123;
const SEED_REFERENCE = 9;
const REPEATS = 3;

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

/** Busy-wait liczony w CZASIE CPU procesu (sztuczne opóźnienie kontroli). */
function burnCpuMs(ms) {
  const c0 = cpuUsage();
  const target = ms * 1000;
  for (;;) {
    const c = cpuUsage(c0);
    if (c.user + c.system >= target) break;
  }
}

/** Generuje mapę i zwraca czas CPU procesu (user+system, ms) oraz hash heksów. */
function runOnce(M, seed, typ, extraMs = 0) {
  const c0 = cpuUsage();
  const map = M.generujSwiat(seed, 'standardowy', typ, { worldDensity: DENSITY });
  if (extraMs > 0) burnCpuMs(extraMs);
  const c = cpuUsage(c0);
  return { cpuMs: (c.user + c.system) / 1000, hash: hexHash(map.hexes) };
}

function median(xs) {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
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
    memoUnitChecks(M, check);

    // Przebieg odniesienia (ziarno 9) — bez sztucznego opóźnienia, zawsze.
    const ref = [];
    for (let i = 0; i < REPEATS; i++) ref.push(runOnce(M, SEED_REFERENCE, 'ziemia').cpuMs);
    const refMs = median(ref);

    // Mierzony (ziarno 123). Kontrola: każdy przebieg dostaje opóźnienie = refMs (2× regres).
    const meas = [];
    const hashes = new Set();
    for (let i = 0; i < REPEATS; i++) {
      const r = runOnce(M, SEED_MEASURED, 'ziemia', control ? refMs : 0);
      meas.push(r.cpuMs);
      hashes.add(r.hash);
    }
    const measMs = median(meas);
    const ratio = measMs / refMs;
    const limit = PERF_REL_MAX;
    console.log(
      `${control ? 'KONTROLA (sztuczne opóźnienie = CPU odniesienia) ' : ''}`
      + `CPU ziarno 123 (mediana ${REPEATS}) = ${measMs.toFixed(0)} ms; ziarno 9 (odniesienie, mediana ${REPEATS}) = ${refMs.toFixed(0)} ms; `
      + `stosunek ${ratio.toFixed(2)} (próg ${limit})`,
    );
    if (control) {
      check(ratio > limit, `kontrola czerwona: stosunek ${ratio.toFixed(2)} > ${limit} (2× regres wykryty)`);
    } else {
      check(ratio <= limit, `czas CPU ziarna 123 względem odniesienia: ${ratio.toFixed(2)} <= ${limit}`);
      check(hashes.size === 1, `determinizm ziarna 123 w ${REPEATS} przebiegach: ${[...hashes].join(',')}`);
    }
  } finally {
    cleanup();
  }
  console.log(failures === 0 ? 'WYNIK: OK' : `WYNIK: ${failures} naruszeń`);
  process.exit(failures === 0 ? 0 : 1);
}

main();
