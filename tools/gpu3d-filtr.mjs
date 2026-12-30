#!/usr/bin/env node
// Local gpu3d test gate (R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230).
//
// Runs the gpu3d tests of src-tauri (cargo test --features gpu3d, serial, REQUIRE_GPU=1) for the
// modules that the changed files can affect, the way tauri-gpu3d.yml runs the full set in CI.
//
// Selection rule (pure function wybierzTesty, tested in tools/gpu3d-filtr.test.mjs):
//   1. A file under src-tauri/ that is not a gpu3d module (Cargo files, lib.rs, bridge code,
//      frontend-v2 files the tests read) selects the whole set.
//   2. A file under rust-port/, locales/, the CI workflow, its apt script or gpu3d-czasy.mjs
//      selects the whole set (path dependencies and CI inputs of the test binary).
//   3. Anything under src-tauri/src/gpu3d/testdata/ selects the whole set (test data).
//   4. A shared module (MODULY_WSPOLNE: mod, scene, runtime, pacing, surface, present, recovery,
//      camera) selects the whole set.
//   5. Any other gpu3d module X: if another src-tauri source names X (word match, declarations
//      "mod X;" excluded), the whole set is selected. If another gpu3d module names X, the
//      whole set is selected too (the measured graph is dense: the transitive closure of a
//      module used by others reaches every module, so no narrower filter is safe). Only a
//      module that nothing else names selects its own filter; in this repo that is the test-only
//      modules e2e_tests, resize_leak_tests and siege_tests.
//   6. Any other file selects nothing (the gate says so and runs no cargo).
// The filter of a module is "gpu3d::X::": every test of that module has that path prefix.
//
// Result (exit code): 0 green (the log shows passed tests and no SKIPPED line), 1 red (cargo
// failed), 3 not checked (no adapter, SKIPPED, 0 tests run, no test result line, no cargo, or
// no e2e adapter name for a run that includes the e2e test). Never green without evidence.
//
// Usage:  node tools/gpu3d-filtr.mjs --baza <sha> [--plan] [--cel-cargo <dir>]
//   --baza <sha>      base commit: changed files are read against it (the gate passes {BAZA})
//   --plan            print the selection and the command only, run nothing
//   --cel-cargo <dir> CARGO_TARGET_DIR for the run (kept afterwards); default is a temporary
//                     directory that is removed at the end (cold build, about 6 minutes)
// Tests: node --test tools/gpu3d-filtr.test.mjs

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { changedFiles } from './bramki-przed-push.mjs';

export const GPU3D_DIR = 'src-tauri/src/gpu3d';
export const TESTDATA_DIR = `${GPU3D_DIR}/testdata`;
export const MODULY_WSPOLNE = ['mod', 'scene', 'runtime', 'pacing', 'surface', 'present', 'recovery', 'camera'];
// Files outside src-tauri/ whose change alters the gpu3d test binary or the tests' inputs.
const WEJSCIA_POZA_SRC_TAURI = [
  /^rust-port\//,
  /^locales\//,
  /^\.github\/workflows\/tauri-gpu3d\.yml$/,
  /^\.github\/scripts\/apt-install\.sh$/,
  /^tools\/gpu3d-czasy\.mjs$/,
];
const WYMAGANY_E2E = 'e2e_tests';
export const EXIT_ZIELONA = 0;
export const EXIT_CZERWONA = 1;
export const EXIT_NIE_SPRAWDZONO = 3;

export class UsageError extends Error {}

// Selection. `teksty` maps a gpu3d module name (file base name without .rs) to its source text;
// `poza` holds the texts of the other src-tauri sources (outside gpu3d) that may name a module.
// Returns { tryb: 'none' | 'selected' | 'all', moduly: string[], powody: string[] }.
// A changed module gets its own filter only when nothing else names it (no other gpu3d module,
// no other src-tauri source). Otherwise the change can reach other tests, so the whole set runs.
export function wybierzTesty(zmienione, teksty, poza = new Map()) {
  const powody = [];
  const moduly = new Set();
  let caly = false;
  for (const file of zmienione) {
    const powod = powodPliku(file);
    if (powod === 'none') {
      continue;
    }
    if (powod === 'all') {
      caly = true;
      powody.push(`${file}: wejscie spoza modulow gpu3d (kompilowane z testami albo czytane przez nie): caly zestaw`);
      continue;
    }
    const m = powod.slice('module:'.length);
    if (MODULY_WSPOLNE.includes(m)) {
      caly = true;
      powody.push(`${file}: modul wspolny ${m}: caly zestaw`);
      continue;
    }
    if ([...poza.values()].some((tekst) => nazywa(tekst, m))) {
      caly = true;
      powody.push(`${file}: modul ${m} uzywany poza gpu3d: caly zestaw`);
      continue;
    }
    const uzywajacy = closure(m, teksty).length - 1;
    if (uzywajacy > 0) {
      caly = true;
      powody.push(`${file}: modul ${m} uzywany przez ${uzywajacy} innych modulow gpu3d (posrednio tez): caly zestaw`);
      continue;
    }
    moduly.add(m);
    powody.push(`${file}: modul ${m} nie jest uzywany przez inne moduly: filtr gpu3d::${m}::`);
  }
  if (caly) {
    return { tryb: 'all', moduly: [], powody };
  }
  if (moduly.size === 0) {
    return { tryb: 'none', moduly: [], powody };
  }
  return { tryb: 'selected', moduly: [...moduly].sort(), powody };
}

// What a single changed file selects: 'all', 'none', or 'module:<name>'.
export function powodPliku(file) {
  const f = file.replaceAll('\\', '/');
  if (f.startsWith(`${TESTDATA_DIR}/`)) {
    return 'all';
  }
  if (f.startsWith(`${GPU3D_DIR}/`)) {
    const rest = f.slice(GPU3D_DIR.length + 1);
    if (!rest.includes('/') && rest.endsWith('.rs')) {
      return `module:${rest.slice(0, -'.rs'.length)}`;
    }
    return 'all';
  }
  if (f.startsWith('src-tauri/')) {
    return 'all';
  }
  if (WEJSCIA_POZA_SRC_TAURI.some((re) => re.test(f))) {
    return 'all';
  }
  return 'none';
}

// The module and every gpu3d module that names it (transitively), as "moduly" names.
export function closure(modul, teksty) {
  const wynik = new Set([modul]);
  const kolejka = [modul];
  while (kolejka.length > 0) {
    const cel = kolejka.shift();
    for (const [n, tekst] of teksty) {
      if (wynik.has(n) || !nazywa(tekst, cel)) {
        continue;
      }
      wynik.add(n);
      kolejka.push(n);
    }
  }
  return [...wynik].sort();
}

// A module that names X in a declaration only ("pub mod X;" in mod.rs) does not depend on X's
// code, so those lines do not count; otherwise mod.rs would name every module.
const DEKLARACJA_MODULU = /^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+\w+\s*;\s*$/gm;

function nazywa(tekst, nazwa) {
  return new RegExp(`\\b${nazwa}\\b`).test(tekst.replace(DEKLARACJA_MODULU, ''));
}

// Filters for cargo test: one prefix per module; the whole set has none.
export function filtryCargo(wybor) {
  if (wybor.tryb !== 'selected') {
    return [];
  }
  return wybor.moduly.map((m) => `gpu3d::${m}::`);
}

// Classifies one cargo run. `wyjscie` is stdout and stderr together; `kod` is the exit code.
// Returns { wynik, kod, powod }: wynik is the status label of the run (green, red or not checked).
export function klasyfikujWynik({ kod, wyjscie, wybor }) {
  const wynikNieSprawdzono = (powod) => ({ wynik: 'NIE SPRAWDZONO', kod: EXIT_NIE_SPRAWDZONO, powod });
  if (/SKIPPED/.test(wyjscie)) {
    return wynikNieSprawdzono('w logu jest SKIPPED: brak adaptera wgpu albo test pominiety (REQUIRE_GPU=1 nie zadzialal)');
  }
  if (/GPU adapter required|no GPU adapter/.test(wyjscie)) {
    return wynikNieSprawdzono('brak adaptera GPU (Mesa lavapipe): test nie mogl sie wykonac');
  }
  if (kod !== 0) {
    return { wynik: 'czerwona', kod: EXIT_CZERWONA, powod: `cargo test zakonczyl sie kodem ${kod}` };
  }
  const linie = [...wyjscie.matchAll(/^test result: (ok|FAILED)\. (\d+) passed/gm)];
  if (linie.length === 0) {
    return wynikNieSprawdzono("brak linii 'test result' w logu (cargo nie dokonczyl testow)");
  }
  const uruchomione = linie.reduce((suma, m) => suma + Number(m[2]), 0);
  if (uruchomione === 0) {
    return wynikNieSprawdzono('0 uruchomionych testow (filtr bez dopasowan albo brak testow w zbiorze)');
  }
  const maE2e = wybor.tryb === 'all' || wybor.moduly.includes(WYMAGANY_E2E);
  if (maE2e && !/e2e: name=/.test(wyjscie)) {
    return wynikNieSprawdzono("brak linii 'e2e: name=' (adapter nieznany) dla przebiegu z testem e2e");
  }
  return { wynik: 'zielona', kod: EXIT_ZIELONA, powod: `uruchomionych testow: ${uruchomione}` };
}

// Combines the runs of one gate: any red run makes the gate red (a real failure is definitive),
// else any not-checked run makes it not checked, else it is green with all runs passed.
export function agregujWyniki(wyniki) {
  if (wyniki.length === 0) {
    return { wynik: 'NIE SPRAWDZONO', kod: EXIT_NIE_SPRAWDZONO, powod: 'brak przebiegow testow' };
  }
  const czerwone = wyniki.filter((w) => w.wynik === 'czerwona');
  if (czerwone.length > 0) {
    return { wynik: 'czerwona', kod: EXIT_CZERWONA, powod: czerwone.map((w) => w.powod).join('; ') };
  }
  const nieSprawdzone = wyniki.filter((w) => w.wynik === 'NIE SPRAWDZONO');
  if (nieSprawdzone.length > 0) {
    return { wynik: 'NIE SPRAWDZONO', kod: EXIT_NIE_SPRAWDZONO, powod: nieSprawdzone.map((w) => w.powod).join('; ') };
  }
  return { wynik: 'zielona', kod: EXIT_ZIELONA, powod: wyniki.map((w) => w.powod).join('; ') };
}

// Cargo arguments and environment of one run (the same settings as tauri-gpu3d.yml).
export function argumentyCargo(filtry) {
  return ['test', '--locked', '--features', 'gpu3d', ...filtry, '--', '--test-threads=1'];
}

export function srodowiskoCargo(celCargo, bazowe = process.env) {
  return {
    ...bazowe,
    REQUIRE_GPU: '1',
    // Vulkan only, as on the CI runner (lavapipe ICD). Without it wgpu may pick a GL driver that
    // CI does not have, and the tests then fail on that driver instead of reporting no adapter.
    WGPU_BACKEND: bazowe.WGPU_BACKEND ?? 'vulkan',
    CARGO_TARGET_DIR: celCargo,
    CARGO_INCREMENTAL: '0',
    CARGO_PROFILE_DEV_DEBUG: '0',
    CARGO_PROFILE_TEST_DEBUG: '0',
    CARGO_PROFILE_TEST_OPT_LEVEL: '1',
    CARGO_BUILD_JOBS: bazowe.CARGO_BUILD_JOBS ?? '2',
  };
}

// Reads the source text of every gpu3d module (direct children of GPU3D_DIR).
export function wczytajTeksty(root) {
  const katalog = path.join(root, GPU3D_DIR);
  const teksty = new Map();
  for (const name of readdirSync(katalog)) {
    if (name.endsWith('.rs')) {
      teksty.set(name.slice(0, -'.rs'.length), readFileSync(path.join(katalog, name), 'utf8'));
    }
  }
  return teksty;
}

// Reads the other src-tauri sources (outside gpu3d): they may name a gpu3d module too.
export function wczytajPoza(root) {
  const katalog = path.join(root, 'src-tauri', 'src');
  const teksty = new Map();
  for (const name of readdirSync(katalog, { recursive: true })) {
    const rel = String(name).replaceAll('\\', '/');
    if (!rel.endsWith('.rs') || rel.startsWith('gpu3d/')) {
      continue;
    }
    teksty.set(rel, readFileSync(path.join(katalog, rel), 'utf8'));
  }
  return teksty;
}

export function parseArgs(argv) {
  const opts = { baza: null, plan: false, celCargo: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--plan') {
      opts.plan = true;
    } else if (arg === '--baza' || arg === '--cel-cargo') {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) {
        throw new UsageError(`${arg} wymaga wartosci`);
      }
      if (arg === '--baza') {
        opts.baza = value;
      } else {
        opts.celCargo = path.resolve(value);
      }
      i += 1;
    } else {
      throw new UsageError(`nieznana opcja: ${arg}`);
    }
  }
  if (opts.baza === null) {
    throw new UsageError('wymagana opcja --baza <sha>');
  }
  return opts;
}

function gitRoot() {
  return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
}

export function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    if (err instanceof UsageError) {
      process.stderr.write(`gpu3d-filtr: ${err.message}\n`);
      return 2;
    }
    throw err;
  }
  const root = gitRoot();
  const { files } = changedFiles(root, opts.baza);
  const wybor = wybierzTesty(files, wczytajTeksty(root), wczytajPoza(root));
  const filtry = filtryCargo(wybor);
  process.stdout.write(`gpu3d-filtr: zmienione pliki: ${files.length}\n`);
  for (const powod of wybor.powody) {
    process.stdout.write(`  powod: ${powod}\n`);
  }
  if (wybor.tryb === 'none') {
    process.stdout.write('gpu3d-filtr: zadne zmienione pliki nie wplywaja na testy gpu3d; NIE DOTYCZY, nic nie uruchomiono\n');
    return EXIT_ZIELONA;
  }
  const opis = wybor.tryb === 'all' ? 'caly zestaw' : `filtry: ${filtry.join(' ')}`;
  const polecenie = wybor.tryb === 'all'
    ? `cargo ${argumentyCargo([]).join(' ')} (w src-tauri, REQUIRE_GPU=1)`
    : filtry.map((f) => `cargo ${argumentyCargo([f]).join(' ')}`).join(' ; ') + ' (w src-tauri, REQUIRE_GPU=1)';
  process.stdout.write(`gpu3d-filtr: wybor: ${opis}\n`);
  process.stdout.write(`gpu3d-filtr: polecenie: ${polecenie}\n`);
  if (opts.plan) {
    process.stdout.write('(--plan: nic nie uruchomiono)\n');
    return EXIT_ZIELONA;
  }
  const own = opts.celCargo === null;
  const celCargo = own ? mkdtempSync(path.join(os.tmpdir(), 'gpu3d-filtr-cargo-')) : opts.celCargo;
  try {
    // cargo test takes one test filter, so each selected module is one run (the binary is built once).
    const przebiegi = wybor.tryb === 'all'
      ? [{ filtr: null, wybor }]
      : wybor.moduly.map((m) => ({ filtr: `gpu3d::${m}::`, wybor: { tryb: 'selected', moduly: [m], powody: [] } }));
    const wyniki = [];
    for (const { filtr, wybor: wyborPrzebiegu } of przebiegi) {
      const argumenty = argumentyCargo(filtr === null ? [] : [filtr]);
      process.stdout.write(`gpu3d-filtr: przebieg: cargo ${argumenty.join(' ')}\n`);
      const run = spawnSync('cargo', argumenty, {
        cwd: path.join(root, 'src-tauri'),
        env: srodowiskoCargo(celCargo),
        encoding: 'utf8',
        maxBuffer: 1 << 28,
      });
      if (run.error) {
        process.stdout.write(`gpu3d-filtr: NIE SPRAWDZONO: nie uruchomiono cargo (${run.error.code})\n`);
        return EXIT_NIE_SPRAWDZONO;
      }
      const wyjscie = `${run.stdout ?? ''}${run.stderr ?? ''}`;
      process.stdout.write(wyjscie);
      wyniki.push(klasyfikujWynik({ kod: run.status ?? 1, wyjscie, wybor: wyborPrzebiegu }));
    }
    const wynik = agregujWyniki(wyniki);
    process.stdout.write(`gpu3d-filtr: ${wynik.wynik}: ${wynik.powod}\n`);
    return wynik.kod;
  } finally {
    if (own) {
      rmSync(celCargo, { recursive: true, force: true });
    }
  }
}

const isMain = process.argv[1] !== undefined && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  process.exitCode = main(process.argv.slice(2));
}
