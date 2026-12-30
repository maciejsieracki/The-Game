#!/usr/bin/env node
// ignorowane-testy.mjs - guard and runner for the #[ignore] tests of the gpu3d
// feature of src-tauri and of the renderer crate.
// Topic: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225.
//
// Guard (default, --straznik), no build needed:
//   - every #[ignore] in src-tauri/src and rust-port/renderer (*.rs) must give a
//     reason, #[ignore = "..."], and must have an entry in the list
//     tools/ignorowane-testy-lista.json;
//   - every list entry must still match an #[ignore] in the source (a removed
//     test or a removed attribute turns the guard red);
//   - the list itself must be valid (ids unique, fields present, known crate
//     and feature values).
//
// Runner (--uruchom), needs cargo and a GPU adapter (Mesa lavapipe in CI):
//   - each listed test runs alone: `cargo test --exact <full name> -- --ignored`,
//     one process per test, with a time limit per test;
//   - all tests run even when one of them fails;
//   - a test is green only when its own output shows `running 1 test` and
//     `test result: ok. 1 passed; 0 failed`, and no SKIPPED line is printed
//     (a missing adapter prints SKIPPED, and a filter that matches nothing
//     prints `running 0 tests`; both are red);
//   - the runner sets REQUIRE_GPU=1, so the helpers that check that variable
//     fail instead of skipping;
//   - the measurement lines of every test go to stdout and, when set, to
//     $GITHUB_STEP_SUMMARY, without thresholds (thresholds are a separate decision).
//
// Usage:
//   node tools/ignorowane-testy.mjs [--straznik] [--root <repo dir>]
//   node tools/ignorowane-testy.mjs --uruchom [--root <repo dir>] [--tylko <id>]
// Exit: --straznik 0 = ok, 1 = violation, 2 = configuration or IO error;
//       --uruchom  0 = every listed test green, 1 = at least one test red
//                  (its name is printed), 2 = configuration error.
//
// No external dependencies.

import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const LISTA_PLIK = 'tools/ignorowane-testy-lista.json';
export const KATALOGI_RUST = ['src-tauri/src', 'rust-port/renderer'];
const POMIJANE_KATALOGI = new Set(['target', '.target', 'node_modules', 'dist']);
const DOZWOLONE_CRATE = new Set(['src-tauri', 'rust-port/renderer']);
const DOZWOLONE_FEATURE = new Set(['', 'gpu3d', 'gpu']);
const DOZWOLONE_PROFIL = new Set(['dev', 'release']);
const LIMIT_SEKUND_MAX = 3600;
// Time limit of one test-binary build (cargo test --no-run). A build that hangs
// turns into a FAIL of its group, so the other groups still run.
export const LIMIT_BUDOWY_SEKUND = 3600;
// Measurement lines kept per test in the Step Summary; the rest is counted in a marker.
export const LIMIT_LINII_POMIARU = 80;

// `#[ignore]` or `#[ignore = "reason"]` as the only text of a (trimmed) line.
const LINIA_IGNORE = /^#\[ignore(?:\s*=\s*"((?:[^"\\]|\\.)*)")?\]$/;
const LINIA_FN = /\bfn\s+([A-Za-z_]\w*)\s*[(<]/;

// Finds every #[ignore] in one Rust source text. Returns
// [{ plik, linia, nazwa, powod }]; nazwa is null when no fn follows the attribute,
// powod is null for a bare #[ignore].
export function znajdzIgnorowane(tekst, plik) {
  const linie = tekst.split('\n');
  const wyniki = [];
  let oczekuje = null;
  for (let i = 0; i < linie.length; i++) {
    const t = linie[i].trim();
    if (oczekuje !== null) {
      // Blank lines, comments and other attributes may sit between the
      // attribute and the fn line.
      if (t === '' || t.startsWith('//') || (t.startsWith('#[') && !LINIA_IGNORE.test(t))) {
        continue;
      }
      const fn = LINIA_FN.exec(t);
      wyniki.push({ plik, linia: oczekuje.linia, nazwa: fn ? fn[1] : null, powod: oczekuje.powod });
      oczekuje = null;
    }
    const ign = LINIA_IGNORE.exec(t);
    if (ign) {
      oczekuje = { linia: i + 1, powod: ign[1] ?? null };
    }
  }
  if (oczekuje !== null) {
    wyniki.push({ plik, linia: oczekuje.linia, nazwa: null, powod: oczekuje.powod });
  }
  return wyniki;
}

// Validates the list shape. Returns a list of problem strings (empty = valid).
export function sprawdzListe(lista) {
  const problemy = [];
  if (!Array.isArray(lista) || lista.length === 0) {
    return ['lista musi byc niepusta tablica wpisow'];
  }
  const ids = new Set();
  for (const [n, e] of lista.entries()) {
    const gdzie = `wpis ${n + 1} (${e?.id ?? 'bez id'})`;
    if (typeof e?.id !== 'string' || e.id === '') problemy.push(`${gdzie}: brak id`);
    else if (ids.has(e.id)) problemy.push(`${gdzie}: duplikat id`);
    else ids.add(e.id);
    for (const pole of ['plik', 'funkcja', 'pelnaNazwa', 'powod', 'dzial']) {
      if (typeof e?.[pole] !== 'string' || e[pole].trim() === '') problemy.push(`${gdzie}: brak pola ${pole}`);
    }
    if (!DOZWOLONE_CRATE.has(e?.crate)) problemy.push(`${gdzie}: crate spoza ${[...DOZWOLONE_CRATE].join(', ')}`);
    if (!DOZWOLONE_FEATURE.has(e?.feature ?? '')) problemy.push(`${gdzie}: feature spoza dozwolonych`);
    if (!DOZWOLONE_PROFIL.has(e?.profil)) problemy.push(`${gdzie}: profil dev albo release`);
    if (e?.cel !== 'lib' && !(typeof e?.cel === 'string' && /^test:[A-Za-z_][\w]*$/.test(e.cel))) {
      problemy.push(`${gdzie}: cel musi byc "lib" albo "test:<nazwa pliku testu>"`);
    }
    if (!Number.isInteger(e?.limitSekund) || e.limitSekund <= 0 || e.limitSekund > LIMIT_SEKUND_MAX) {
      problemy.push(`${gdzie}: limitSekund musi byc calkowity w 1..${LIMIT_SEKUND_MAX}`);
    }
    if (typeof e?.gpu !== 'boolean') problemy.push(`${gdzie}: pole gpu musi byc true albo false`);
  }
  return problemy;
}

// Compares the #[ignore] found in the source with the list. Returns problems.
export function porownaj(znalezione, lista) {
  const problemy = [];
  const wLiscie = new Map();
  for (const e of lista) {
    const klucz = `${e.plik}::${e.funkcja}`;
    if (wLiscie.has(klucz)) problemy.push(`duplikat wpisu na liscie: ${klucz}`);
    wLiscie.set(klucz, e);
  }
  const wKodzie = new Set();
  for (const z of znalezione) {
    const gdzie = `${z.plik}:${z.linia}`;
    if (z.nazwa === null) {
      problemy.push(`${gdzie}: #[ignore] nie stoi przed funkcja`);
      continue;
    }
    if (z.powod === null || z.powod.trim() === '') {
      problemy.push(`${gdzie}: ${z.nazwa}: brak powodu w #[ignore = "..."]`);
    }
    const klucz = `${z.plik}::${z.nazwa}`;
    wKodzie.add(klucz);
    if (!wLiscie.has(klucz)) problemy.push(`${gdzie}: ${z.nazwa}: #[ignore] spoza listy ${LISTA_PLIK}`);
  }
  for (const [klucz, e] of wLiscie) {
    if (!wKodzie.has(klucz)) {
      problemy.push(`${e.id}: ${klucz}: wpis z listy bez #[ignore] w kodzie (test usuniety albo atrybut zdjety)`);
    }
  }
  return problemy;
}

// Reads the result of one single-test run. `kod` is the exit code (124 = killed by
// timeout), `przekroczonoLimit` is set when the runner had to kill it.
export function ocenWynik({ kod, stdout = '', stderr = '', limitSekund, przekroczonoLimit = false, real = null }) {
  const tekst = `${stdout}\n${stderr}`;
  // A test that ignores SIGTERM is killed by `timeout --kill-after` with SIGKILL and
  // exits 137. 137 also means an OOM kill, so it counts as a timeout only when the
  // run took the whole limit (real time is measured around the timeout command).
  const dobieguLimitu = kod === 137 && real !== null && real >= limitSekund;
  if (przekroczonoLimit || kod === 124 || dobieguLimitu) return { wynik: 'TIMEOUT', powod: `limit ${limitSekund} s` };
  if (kod !== 0) return { wynik: 'FAIL', powod: `kod wyjscia ${kod}` };
  if (/SKIPPED/.test(tekst)) {
    return { wynik: 'FAIL', powod: 'SKIPPED w wyjsciu (brak adaptera GPU albo pominiety test)' };
  }
  if (/^running 0 tests?$/m.test(stdout)) return { wynik: 'FAIL', powod: 'zero testow uruchomionych (zly filtr)' };
  if (!/^running 1 test$/m.test(stdout)) return { wynik: 'FAIL', powod: 'nie uruchomiono dokladnie jednego testu' };
  if (!/^test result: ok\. 1 passed; 0 failed;/m.test(stdout)) {
    return { wynik: 'FAIL', powod: 'brak wyniku "ok. 1 passed; 0 failed"' };
  }
  return { wynik: 'OK', powod: '' };
}

// Runs every entry through `deps.uruchomTest` and records each result. A failure
// or an exception in one test never stops the others. `deps.zbuduj(grupa)` builds
// the test binaries of one group (crate, feature, cel, profil) once before its tests.
export function uruchomWszystkie(lista, deps) {
  const wyniki = [];
  const zbudowane = new Map();
  for (const e of lista) {
    const grupa = grupaBudowy(e);
    if (!zbudowane.has(grupa)) {
      let budowa;
      try {
        budowa = deps.zbuduj(e);
      } catch (err) {
        budowa = { kod: 1, stdout: '', stderr: String(err?.message ?? err) };
      }
      zbudowane.set(grupa, budowa.kod === 0 ? null : `kompilacja nie przeszla (kod ${budowa.kod}): ${ogon(budowa.stderr)}`);
    }
    const blad = zbudowane.get(grupa);
    if (blad !== null) {
      wyniki.push({ e, wynik: 'FAIL', powod: blad, stdout: '', stderr: '', real: null, user: null });
      continue;
    }
    let surowy;
    try {
      surowy = deps.uruchomTest(e);
    } catch (err) {
      surowy = { kod: 1, stdout: '', stderr: String(err?.message ?? err), real: null, user: null };
    }
    const ocena = ocenWynik({ ...surowy, limitSekund: e.limitSekund });
    wyniki.push({
      e,
      ...ocena,
      stdout: surowy.stdout ?? '',
      stderr: surowy.stderr ?? '',
      real: surowy.real ?? null,
      user: surowy.user ?? null,
    });
  }
  return wyniki;
}

export function grupaBudowy(e) {
  return [e.crate, e.feature || '-', e.cel, e.profil].join('|');
}

// The cargo arguments that select the test binary of an entry.
export function argumentyCargo(e, { tryb }) {
  const args = ['cargo', 'test', '--locked'];
  if (e.profil === 'release') args.push('--release');
  if (e.feature) args.push('--features', e.feature);
  args.push(...(e.cel === 'lib' ? ['--lib'] : ['--test', e.cel.slice('test:'.length)]));
  if (tryb === 'build') args.push('--no-run');
  return args;
}

export function argumentyTestu(e) {
  return [...argumentyCargo(e, { tryb: 'run' }), '--', '--ignored', '--exact', e.pelnaNazwa, '--nocapture', '--test-threads=1'];
}

// Markdown for the Step Summary: one table row per test, the failing names, and the
// measurement lines of every test without thresholds.
export function formatujPodsumowanie(wyniki) {
  const zielone = wyniki.filter((w) => w.wynik === 'OK').length;
  const linie = [];
  linie.push('## Testy #[ignore] gpu3d i renderera (reczny przebieg)');
  linie.push('');
  linie.push(`Wynik: ${zielone} z ${wyniki.length} zielone. Czas real i user w sekundach (user to czas CPU procesu cargo, z testem).`);
  linie.push('');
  linie.push('| id | test | wynik | real s | user s | przyczyna |');
  linie.push('|---|---|---|---|---|---|');
  for (const w of wyniki) {
    linie.push(`| ${w.e.id} | \`${w.e.pelnaNazwa}\` | ${w.wynik} | ${fmt(w.real)} | ${fmt(w.user)} | ${w.powod || '-'} |`);
  }
  const czerwone = wyniki.filter((w) => w.wynik !== 'OK');
  linie.push('');
  if (czerwone.length === 0) {
    linie.push('Niedzialajacych testow: 0.');
  } else {
    linie.push(`Niedzialajace testy (${czerwone.length}):`);
    for (const w of czerwone) linie.push(`- ${w.e.id} \`${w.e.pelnaNazwa}\`: ${w.wynik}, ${w.powod} (dzial ${w.e.dzial})`);
  }
  linie.push('');
  linie.push('### Pomiary (bez progow)');
  for (const w of wyniki) {
    // Tests print measurements with println! (stdout) or eprintln! (stderr), so both
    // streams are read. Cargo and libtest lines are dropped.
    const wszystkie = `${w.stdout}\n${w.stderr}`
      .split('\n')
      .filter((l) => l.trim() !== '' && !/^(running |test |test result|Finished|Running |Compiling |Blocking |TIME real )/.test(l.trim()));
    const pomiary = wszystkie.slice(0, LIMIT_LINII_POMIARU);
    const obciete = wszystkie.length - pomiary.length;
    if (obciete > 0) pomiary.push(`(obcieto ${obciete} linii pomiaru, limit ${LIMIT_LINII_POMIARU} na test)`);
    linie.push('');
    linie.push(`<details><summary>${w.e.id} ${w.e.funkcja}: ${w.wynik}</summary>`);
    linie.push('');
    linie.push('```text');
    linie.push(...(pomiary.length ? pomiary : ['(brak linii pomiaru)']));
    linie.push('```');
    linie.push('</details>');
  }
  return linie.join('\n') + '\n';
}

function fmt(x) {
  return x === null || x === undefined ? '-' : x.toFixed(1);
}

function ogon(tekst, n = 12) {
  return String(tekst ?? '').trim().split('\n').slice(-n).join(' | ');
}

// Reads `TIME real X user Y sys Z` (bash `time` with TIMEFORMAT) from stderr.
export function czytajCzas(stderr) {
  const m = /^TIME real ([\d.]+) user ([\d.]+) sys ([\d.]+)$/m.exec(String(stderr ?? ''));
  return m ? { real: Number(m[1]), user: Number(m[2]) } : { real: null, user: null };
}

export function znajdzPliki(katalog, rozszerzenie = '.rs') {
  const wynik = [];
  const idz = (dir) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (!POMIJANE_KATALOGI.has(ent.name)) idz(path.join(dir, ent.name));
      } else if (ent.isFile() && ent.name.endsWith(rozszerzenie)) {
        wynik.push(path.join(dir, ent.name));
      }
    }
  };
  idz(katalog);
  return wynik.sort();
}

// The list file is an object; the entries are its `testy` array.
function wczytajListe(root) {
  const tekst = readFileSync(path.join(root, LISTA_PLIK), 'utf8');
  const dane = JSON.parse(tekst);
  if (!dane || !Array.isArray(dane.testy)) throw new Error(`brak tablicy "testy" w ${LISTA_PLIK}`);
  return dane.testy;
}

export function straznik(root) {
  let lista;
  try {
    lista = wczytajListe(root);
  } catch (err) {
    return { kod: 2, linie: [`ignorowane-testy: blad: nie mozna wczytac ${LISTA_PLIK}: ${err.message}`] };
  }
  const bledyListy = sprawdzListe(lista);
  if (bledyListy.length > 0) {
    return { kod: 1, linie: bledyListy.map((p) => `ignorowane-testy: ${p}`) };
  }
  const znalezione = [];
  for (const katalog of KATALOGI_RUST) {
    for (const plik of znajdzPliki(path.join(root, katalog))) {
      const rel = path.relative(root, plik).split(path.sep).join('/');
      znalezione.push(...znajdzIgnorowane(readFileSync(plik, 'utf8'), rel));
    }
  }
  if (znalezione.length === 0) {
    return { kod: 2, linie: ['ignorowane-testy: blad: w zrodle nie znaleziono zadnego #[ignore] (zla sciezka?)'] };
  }
  const problemy = porownaj(znalezione, lista);
  if (problemy.length > 0) {
    return { kod: 1, linie: problemy.map((p) => `ignorowane-testy: ${p}`) };
  }
  return {
    kod: 0,
    linie: [`ignorowane-testy: OK: ${znalezione.length} #[ignore] w zrodle, ${lista.length} wpisow na liscie, wszystkie z powodem`],
  };
}

// Turns the spawnSync result of one build into { kod, stdout, stderr }. A build cut
// off by its time limit gets exit code 124 (the same as a timed-out test) and a
// named reason, so the group is red with a readable cause.
export function wynikBudowy(r, limitSekund = LIMIT_BUDOWY_SEKUND) {
  if (r.error?.code === 'ETIMEDOUT') {
    return { kod: 124, stdout: r.stdout ?? '', stderr: `przekroczono limit budowy ${limitSekund} s` };
  }
  return { kod: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

// Real runner: spawns cargo. Only used from main().
function uruchomPrawdziwie(root, lista, tylko) {
  const wybrane = tylko ? lista.filter((e) => e.id === tylko) : lista;
  const srodowisko = { ...process.env, REQUIRE_GPU: '1' };
  const deps = {
    zbuduj(e) {
      const [cmd, ...args] = argumentyCargo(e, { tryb: 'build' });
      const r = spawnSync(cmd, args, {
        cwd: path.join(root, e.crate),
        env: srodowisko,
        encoding: 'utf8',
        maxBuffer: 1 << 28,
        timeout: LIMIT_BUDOWY_SEKUND * 1000,
      });
      return wynikBudowy(r);
    },
    uruchomTest(e) {
      const cargo = argumentyTestu(e);
      // $1 = time limit in seconds, the rest is the cargo command. `time` writes
      // the TIME line to stderr; timeout exits 124 when it kills the command.
      const skrypt = 'TIMEFORMAT="TIME real %R user %U sys %S"; limit="$1"; shift; time timeout --kill-after=30 "$limit" "$@"';
      const r = spawnSync(
        'bash',
        ['-c', skrypt, 'bash', String(e.limitSekund), ...cargo],
        {
          cwd: path.join(root, e.crate),
          env: srodowisko,
          encoding: 'utf8',
          maxBuffer: 1 << 28,
          timeout: (e.limitSekund + 120) * 1000,
        },
      );
      const czas = czytajCzas(r.stderr);
      return {
        kod: r.status,
        stdout: r.stdout ?? '',
        stderr: r.stderr ?? '',
        przekroczonoLimit: r.signal !== null && r.status === null,
        ...czas,
      };
    },
  };
  return uruchomWszystkie(wybrane, deps);
}

export function main(argv, { root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') } = {}) {
  const args = argv;
  const indeks = (flaga) => args.indexOf(flaga);
  if (indeks('--root') !== -1) root = path.resolve(args[indeks('--root') + 1]);
  if (args.includes('--uruchom')) {
    let lista;
    try {
      lista = wczytajListe(root);
    } catch (err) {
      process.stderr.write(`ignorowane-testy: blad: ${err.message}\n`);
      return 2;
    }
    const bledy = sprawdzListe(lista);
    if (bledy.length > 0) {
      for (const p of bledy) process.stderr.write(`ignorowane-testy: ${p}\n`);
      return 2;
    }
    const tylko = indeks('--tylko') !== -1 ? args[indeks('--tylko') + 1] : null;
    const wyniki = uruchomPrawdziwie(root, lista, tylko);
    const md = formatujPodsumowanie(wyniki);
    process.stdout.write(md);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
    const czerwone = wyniki.filter((w) => w.wynik !== 'OK');
    for (const w of czerwone) process.stderr.write(`ignorowane-testy: CZERWONY ${w.e.id} ${w.e.pelnaNazwa}: ${w.wynik}, ${w.powod}\n`);
    return czerwone.length > 0 ? 1 : 0;
  }
  const wynik = straznik(root);
  for (const l of wynik.linie) (wynik.kod === 0 ? process.stdout : process.stderr).write(l + '\n');
  return wynik.kod;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
