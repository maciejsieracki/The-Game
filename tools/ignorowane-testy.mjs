#!/usr/bin/env node
// ignorowane-testy.mjs - guard and runner for the #[ignore] tests of the gpu3d
// feature of src-tauri and of the renderer crate.
// Topic: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225.
//
// Guard (default, --straznik), no build needed:
//   - every #[ignore] in src-tauri/src and rust-port/renderer (*.rs) must give a
//     reason, #[ignore = "..."], and must have an entry in the list
//     tools/ignorowane-testy-lista.json;
//   - the attribute is found also when it shares a line with other attributes
//     (`#[test] #[ignore = "x"]`); a conditional `#[cfg_attr(..., ignore)]` is red,
//     because its reason cannot be checked;
//   - every list entry must still match an #[ignore] in the source (a removed
//     test or a removed attribute turns the guard red). A test is recognised by
//     its file and its fn name only: moving it inside the file (a line added above
//     it, for example by another team) does not turn the guard red;
//   - the list itself must be valid (ids unique, fields present, known crate
//     and feature values).
//
// Runner (--uruchom), needs cargo and a GPU adapter (Mesa lavapipe in CI):
//   - each group of entries (crate, feature, target, profile) is built once with
//     `cargo test --no-run --message-format=json`; the test binary is taken from
//     that JSON;
//   - each listed test then runs alone: the binary itself with
//     `--ignored --exact <full name>`, one process per test, with a time limit per
//     test. Cargo is not in the timed step, so the times are test times only;
//   - all tests run even when one of them fails;
//   - a test is green only when its own output shows `running 1 test` and
//     `test result: ok. 1 passed; 0 failed`, and no SKIPPED line is printed
//     (a missing adapter prints SKIPPED, and a filter that matches nothing
//     prints `running 0 tests`; both are red);
//   - the runner sets REQUIRE_GPU=1, so the helpers that check that variable
//     fail instead of skipping;
//   - each test writes its own section (table row and measurement lines, no
//     thresholds) to stdout and, when set, to $GITHUB_STEP_SUMMARY as soon as it
//     ends, and a "running now" line before it starts, so a run cut off by a time
//     limit still names the test that was running.
//
// Usage:
//   node tools/ignorowane-testy.mjs [--straznik] [--root <repo dir>]
//   node tools/ignorowane-testy.mjs --uruchom [--root <repo dir>] [--grupa <klucz>] [--tylko <id>]
//   node tools/ignorowane-testy.mjs --grupy [--root <repo dir>]
// The guard also checks the time budget of the manual job (job ignorowane in the
// workflow): every build group must fit in its timeout-minutes with its build and
// the setup reserve. --grupy prints the build group keys as a JSON array; the guard checks that the
// matrix of the workflow names the same keys.
// Exit: --straznik 0 = ok, 1 = violation, 2 = configuration or IO error;
//       --uruchom  0 = every listed test green, 1 = at least one test red
//                  (its name is printed), 2 = configuration error (including an
//                  unknown or missing --tylko or --grupa value: an empty run is never green).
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
// The workflow that runs the manual job, and the job whose time budget the guard checks.
export const WORKFLOW_PLIK = '.github/workflows/tauri-gpu3d.yml';
export const JOB_IGNOROWANE = 'ignorowane';
// Reserve for the steps before the build (checkout, Node, apt install, Rust install).
// Estimate, not a measurement: GitHub puts no cap on these steps.
export const REZERWA_KONFIGURACJI_SEKUND = 3600;
// Fields of one list entry, named in the guard message for a new #[ignore].
// The "opis" text at the top of the list explains each field.
export const POLA_WPISU = [
  'id', 'crate', 'plik', 'funkcja', 'pelnaNazwa', 'cel', 'feature', 'profil',
  'powod', 'dzial', 'gpu', 'zapisuje', 'srodowisko', 'limitSekund', 'opis',
];
// Measurement lines kept per test in the Step Summary; the rest is counted in a marker.
export const LIMIT_LINII_POMIARU = 80;

const LINIA_FN = /\bfn\s+([A-Za-z_]\w*)\s*[(<]/;

// Splits the attributes at the start of one trimmed line: `#[a] #[b = "x"] rest`
// gives atrybuty ['a', 'b = "x"'] and reszta 'rest'. A line that does not start
// with an attribute gives atrybuty [] and reszta = the whole line. An attribute
// that does not close on this line is left in reszta (treated as code).
export function czytajAtrybuty(t) {
  const atrybuty = [];
  let pos = 0;
  while (t.startsWith('#[', pos)) {
    let glebia = 0;
    let wStringu = false;
    let koniec = -1;
    for (let j = pos + 1; j < t.length; j++) {
      const c = t[j];
      if (c === '"' && t[j - 1] !== '\\') wStringu = !wStringu;
      else if (!wStringu && c === '[') glebia++;
      else if (!wStringu && c === ']') {
        glebia--;
        if (glebia === 0) {
          koniec = j;
          break;
        }
      }
    }
    if (koniec === -1) break;
    atrybuty.push(t.slice(pos + 2, koniec).trim());
    pos = koniec + 1;
    while (t[pos] === ' ') pos++;
  }
  return { atrybuty, reszta: t.slice(pos).trim() };
}

// The ignore attribute named by one attribute text, or null.
// forma 'ignore': `ignore` or `ignore = "reason"` (powod is the reason or null).
// forma 'cfg_attr': `cfg_attr(..., ignore)`; its reason cannot be checked, so the
// guard refuses it.
function klasyfikujAtrybut(tekst) {
  const m = /^ignore(?:\s*=\s*"((?:[^"\\]|\\.)*)")?$/.exec(tekst);
  if (m) return { powod: m[1] ?? null, forma: 'ignore' };
  if (/^cfg_attr\s*\(/.test(tekst) && /\bignore\b/.test(tekst)) return { powod: null, forma: 'cfg_attr' };
  return null;
}

// Finds every #[ignore] in one Rust source text. Returns
// [{ plik, linia, nazwa, powod, forma }]; nazwa is null when no fn follows the
// attribute, powod is null for a bare #[ignore].
export function znajdzIgnorowane(tekst, plik) {
  const linie = tekst.split('\n');
  const wyniki = [];
  let oczekuje = null;
  const zamknij = (nazwa) => {
    wyniki.push({ plik, linia: oczekuje.linia, nazwa, powod: oczekuje.powod, forma: oczekuje.forma });
    oczekuje = null;
  };
  for (let i = 0; i < linie.length; i++) {
    const t = linie[i].trim();
    if (t === '' || t.startsWith('//')) continue;
    const { atrybuty, reszta } = czytajAtrybuty(t);
    const ign = atrybuty.map(klasyfikujAtrybut).find((x) => x !== null);
    if (ign) {
      if (oczekuje !== null) zamknij(null);
      oczekuje = { linia: i + 1, powod: ign.powod, forma: ign.forma };
    }
    // Attribute-only lines (#[ignore], #[test], #[allow(...)]) wait for the fn line.
    if (atrybuty.length > 0 && reszta === '') continue;
    if (oczekuje !== null) {
      const fn = LINIA_FN.exec(reszta);
      zamknij(fn ? fn[1] : null);
    }
  }
  if (oczekuje !== null) zamknij(null);
  return wyniki;
}

// Validates the list shape. Returns a list of problem strings (empty = valid).
export function checkList(lista) {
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
    if (!Array.isArray(e?.srodowisko) || e.srodowisko.some((x) => typeof x !== 'string' || x.trim() === '')) {
      problemy.push(`${gdzie}: pole srodowisko musi byc tablica tekstow (zmienne srodowiskowe i pliki czytane lub zapisywane przez test; pusta tablica, gdy zadne)`);
    }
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
  const wKodzie = new Map();
  let zNazwa = 0;
  for (const z of znalezione) {
    const gdzie = `${z.plik}:${z.linia}`;
    if (z.nazwa === null) {
      problemy.push(`${gdzie}: #[ignore] nie stoi przed funkcja`);
      continue;
    }
    zNazwa++;
    if (z.forma === 'cfg_attr') {
      problemy.push(`${gdzie}: ${z.nazwa}: #[cfg_attr(..., ignore)] nie jest obslugiwany, uzyj #[ignore = "..."]`);
    } else if (z.powod === null || z.powod.trim() === '') {
      problemy.push(`${gdzie}: ${z.nazwa}: brak powodu w #[ignore = "..."]`);
    }
    const klucz = `${z.plik}::${z.nazwa}`;
    // Two #[ignore] fns with one name in one file cannot be told apart by name (the
    // runner selects by name with --exact), so both are red. The second one must not
    // silently replace the first in the map (round-3 objection 1).
    if (wKodzie.has(klucz)) {
      const pierwszy = wKodzie.get(klucz);
      problemy.push(`${gdzie}: ${z.nazwa}: nazwa testu niejednoznaczna w pliku (drugi #[ignore] o tej samej nazwie, pierwszy w linii ${pierwszy.linia})`);
      continue;
    }
    wKodzie.set(klucz, z);
    if (!wLiscie.has(klucz)) problemy.push(
      `${gdzie}: ${z.nazwa}: #[ignore] spoza listy ${LISTA_PLIK}. Dopisz wpis do tablicy "testy" w tym pliku, pola: ${POLA_WPISU.join(', ')}`,
    );
  }
  for (const [klucz, e] of wLiscie) {
    const z = wKodzie.get(klucz);
    if (!z) {
      problemy.push(`${e.id}: ${klucz}: wpis z listy bez #[ignore] w kodzie (test usuniety albo atrybut zdjety)`);
    }
  }
  // Count check: every #[ignore] with a name is one list entry, and the other way round.
  if (zNazwa !== lista.length) {
    problemy.push(`liczba #[ignore] z nazwa w zrodle (${zNazwa}) rozni sie od liczby wpisow na liscie (${lista.length})`);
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

// Picks the one test binary from the output of `cargo test --no-run
// --message-format=json`. Zero or several test binaries is a build failure of the group.
export function wybierzBinarke(tekst) {
  const binarki = [];
  for (const linia of String(tekst ?? '').split('\n')) {
    const t = linia.trim();
    if (!t.startsWith('{')) continue;
    let obj;
    try {
      obj = JSON.parse(t);
    } catch {
      continue;
    }
    if (obj.reason === 'compiler-artifact' && obj.profile?.test === true && typeof obj.executable === 'string') {
      binarki.push(obj.executable);
    }
  }
  if (binarki.length !== 1) {
    return { blad: `nie znaleziono dokladnie jednej binarki testu (znaleziono ${binarki.length})` };
  }
  return { binarka: binarki[0] };
}

// Runs every entry and records each result. A failure or an exception in one test
// never stops the others. `deps.zbuduj(e)` builds the test binary of the group of
// `e` once, before its first test; `deps.uruchomTest(e, binarka)` runs one test.
// Optional hooks: `deps.przed(e)` before a test starts, `deps.naWynik(w)` after its
// result is recorded (the runner writes the Step Summary section there).
export function uruchomWszystkie(lista, deps) {
  const wyniki = [];
  const zbudowane = new Map();
  for (const e of lista) {
    const grupa = buildGroupKey(e);
    if (!zbudowane.has(grupa)) zbudowane.set(grupa, zbudujGrupe(e, deps));
    const { blad, binarka } = zbudowane.get(grupa);
    let w;
    if (blad !== null) {
      w = { e, wynik: 'FAIL', powod: blad, stdout: '', stderr: '', real: null, user: null };
    } else {
      // The "W toku" line is written after the build, right before the test starts,
      // so it never claims a test is running while cargo is still compiling.
      deps.przed?.(e);
      let surowy;
      try {
        surowy = deps.uruchomTest(e, binarka);
      } catch (err) {
        surowy = { kod: 1, stdout: '', stderr: String(err?.message ?? err), real: null, user: null };
      }
      const ocena = ocenWynik({ ...surowy, limitSekund: e.limitSekund });
      w = {
        e,
        ...ocena,
        stdout: surowy.stdout ?? '',
        stderr: surowy.stderr ?? '',
        real: surowy.real ?? null,
        user: surowy.user ?? null,
      };
    }
    wyniki.push(w);
    deps.naWynik?.(w);
  }
  return wyniki;
}

// Builds one group. Returns { blad, binarka }: blad is null when the group has a test binary.
function zbudujGrupe(e, deps) {
  let budowa;
  try {
    budowa = deps.zbuduj(e);
  } catch (err) {
    budowa = { kod: 1, stdout: '', stderr: String(err?.message ?? err) };
  }
  if (budowa.kod !== 0) {
    return { blad: `kompilacja nie przeszla (kod ${budowa.kod}): ${ogon(budowa.stderr)}`, binarka: null };
  }
  const znaleziona = wybierzBinarke(budowa.stdout);
  if (znaleziona.blad) return { blad: znaleziona.blad, binarka: null };
  return { blad: null, binarka: znaleziona.binarka };
}

export function buildGroupKey(e) {
  return [e.crate, e.feature || '-', e.cel, e.profil].join('|');
}

// Build groups in the order of their first entry. Each group is one matrix job of the
// workflow, so every entry runs in exactly one job (its group is its build key).
export function planGroups(lista) {
  return [...new Set(lista.map(buildGroupKey))];
}

// Worst case of one group: the time limit of each of its tests plus one capped build.
export function groupBudget(lista, klucz) {
  const suma = lista
    .filter((e) => buildGroupKey(e) === klucz)
    .reduce((acc, e) => acc + e.limitSekund, 0);
  return suma + LIMIT_BUDOWY_SEKUND;
}

// Reads one top-level job of a workflow file (job key at 2 spaces, properties at 4).
// Returns { limitMinut, blok } or { blad }.
export function readJob(tekstYml, nazwa) {
  const linie = tekstYml.split('\n');
  const start = linie.findIndex((l) => l === `  ${nazwa}:`);
  if (start === -1) return { blad: `job ${nazwa} not found in ${WORKFLOW_PLIK}` };
  const blok = [];
  for (let i = start + 1; i < linie.length && !/^  [A-Za-z0-9_-]+:\s*$/.test(linie[i]); i++) {
    blok.push(linie[i]);
  }
  const trafienie = blok.map((l) => /^    timeout-minutes:\s*(\d+)\s*(#.*)?$/.exec(l)).find(Boolean);
  if (!trafienie) return { blad: `job ${nazwa}: no timeout-minutes in ${WORKFLOW_PLIK}` };
  return { limitMinut: Number(trafienie[1]), blok: blok.join('\n') };
}

// The time budget of the manual job: every group must fit in its timeout with its
// build and the setup reserve. A red result names the group and the numbers.
export function checkTimeBudgets(lista, tekstYml) {
  const job = readJob(tekstYml, JOB_IGNOROWANE);
  if (job.blad) return [job.blad];
  const problemy = [];
  if (!job.blok.includes('--uruchom --grupa')) {
    problemy.push(`job ${JOB_IGNOROWANE}: the run step must select one build group with --uruchom --grupa`);
  }
  const limitSekund = job.limitMinut * 60;
  for (const klucz of planGroups(lista)) {
    const razem = groupBudget(lista, klucz) + REZERWA_KONFIGURACJI_SEKUND;
    if (razem > limitSekund) {
      problemy.push(`group ${klucz}: timeout-minutes ${job.limitMinut} is too short: tests + build + setup reserve = ${razem} s, limit ${limitSekund} s`);
    }
  }
  return problemy;
}

// The matrix of the manual job is a static list of the build groups. Each group must
// appear in it exactly once, and the list must not name a group that is not in the list.
export function checkMatrix(lista, tekstYml) {
  const job = readJob(tekstYml, JOB_IGNOROWANE);
  if (job.blad) return [job.blad];
  const trafienie = /^\s+grupa:\s*(\[[^\]]*\])/m.exec(job.blok);
  if (!trafienie) return [`job ${JOB_IGNOROWANE}: strategy.matrix.grupa must be a static list of build groups`];
  let macierz;
  try {
    macierz = JSON.parse(trafienie[1]);
  } catch (err) {
    return [`job ${JOB_IGNOROWANE}: strategy.matrix.grupa is not a JSON list: ${err.message}`];
  }
  const oczekiwane = planGroups(lista);
  const problemy = [];
  for (const klucz of oczekiwane) {
    const ile = macierz.filter((k) => k === klucz).length;
    if (ile !== 1) problemy.push(`group ${klucz}: the matrix names it ${ile} times, it must be named exactly once`);
  }
  for (const klucz of macierz) {
    if (!oczekiwane.includes(klucz)) problemy.push(`matrix group ${klucz} is not a build group of the list`);
  }
  return problemy;
}

// `--grupa <klucz>` narrows the run to one build group (keys from --grupy). A missing or
// unknown key is an error: an empty run must never look green.
export function filterGroup(lista, args) {
  const i = args.indexOf('--grupa');
  if (i === -1) return { wybrane: lista };
  const klucz = args[i + 1];
  if (klucz === undefined || klucz.startsWith('--')) {
    return { blad: 'ignorowane-testy: --grupa needs a group key (see --grupy)' };
  }
  const wybrane = lista.filter((e) => buildGroupKey(e) === klucz);
  if (wybrane.length === 0) {
    return { blad: `ignorowane-testy: --grupa ${klucz}: no such group (available: ${planGroups(lista).join(', ')})` };
  }
  return { wybrane };
}

// The cargo arguments that build the test binary of an entry (tryb 'build') or
// select it for a check (tryb 'run'; the runner itself runs the binary, not cargo).
export function argumentyCargo(e, { tryb }) {
  const args = ['cargo', 'test', '--locked'];
  if (e.profil === 'release') args.push('--release');
  if (e.feature) args.push('--features', e.feature);
  args.push(...(e.cel === 'lib' ? ['--lib'] : ['--test', e.cel.slice('test:'.length)]));
  if (tryb === 'build') args.push('--no-run', '--message-format=json');
  return args;
}

// The arguments of the test binary: one test by its full name, with its own output.
export function argumentyBinarki(e, binarka) {
  return [binarka, '--ignored', '--exact', e.pelnaNazwa, '--nocapture', '--test-threads=1'];
}

// `--tylko <id>` narrows the run to one listed test. A missing or unknown id is an
// error: an empty run must never look green.
export function wybierzTesty(lista, args) {
  const i = args.indexOf('--tylko');
  if (i === -1) return { wybrane: lista };
  const id = args[i + 1];
  if (id === undefined || id.startsWith('--')) {
    return { blad: 'ignorowane-testy: --tylko wymaga id testu z listy (np. --tylko T01)' };
  }
  const wybrane = lista.filter((e) => e.id === id);
  if (wybrane.length === 0) {
    return { blad: `ignorowane-testy: --tylko ${id}: nie ma takiego id na liscie (dostepne: ${lista.map((e) => e.id).join(', ')})` };
  }
  return { wybrane };
}

// Header of the Step Summary (or of the run log).
export function naglowekPodsumowania() {
  return [
    '## Testy #[ignore] gpu3d i renderera (reczny przebieg)',
    '',
    'Kazdy test uruchamiany osobno. Sekcja testu jest dopisywana, gdy test sie skonczy, wiec przerwany przebieg pokazuje, co bylo zrobione i co bylo w toku. Czas real i user w sekundach; kompilacja jest przed startem zegara. Pomiary bez progow.',
    '',
  ].join('\n') + '\n';
}

// Line written before a test starts: if the run is cut off, it names the test that was running.
export function startTestu(e) {
  return `W toku: ${e.id} \`${e.pelnaNazwa}\` (limit ${e.limitSekund} s)\n\n`;
}

// The measurement text of one output line, or null for a cargo/libtest status line.
// With --nocapture libtest prints `test <name> ... ` before the test's own println!,
// so a measurement can share a line with that prefix: only the prefix is dropped.
export function liniePomiaru(linia) {
  let t = linia.trim();
  const przedrostek = /^test \S+ \.\.\. (.*)$/.exec(t);
  if (przedrostek) t = przedrostek[1].trim();
  if (t === '' || /^(ok|FAILED|ignored)$/.test(t)) return null;
  if (/^(running |test result|Finished|Running |Compiling |Blocking |TIME real )/.test(t)) return null;
  return t;
}

// The libtest lines that prove one run: the count line (`running 1 test` is the
// green case) and the result line (`test result: ok. 1 passed; 0 failed; ...`).
// They are the same lines ocenWynik reads, shown in the section so the Step Summary
// carries the proof, not only the verdict.
export function liniePowodu(stdout) {
  return String(stdout ?? '')
    .split('\n')
    .map((l) => l.replace(/\r$/, '').trim())
    .filter((l) => /^running \d+ tests?$/.test(l) || /^test result: /.test(l));
}

// Section of one finished test: result row, then the libtest proof lines, then its
// measurement lines (no thresholds).
export function sekcjaTestu(w) {
  const linie = [];
  linie.push(`### ${w.e.id} \`${w.e.pelnaNazwa}\`: ${w.wynik}`);
  linie.push('');
  linie.push('| wynik | real s | user s | przyczyna |');
  linie.push('|---|---|---|---|');
  linie.push(`| ${w.wynik} | ${fmt(w.real)} | ${fmt(w.user)} | ${w.powod || '-'} |`);
  linie.push('');
  const dowod = liniePowodu(w.stdout);
  linie.push('Dowod uruchomienia (wiersze libtest z wyjscia testu):');
  linie.push('');
  linie.push('```text');
  linie.push(...(dowod.length ? dowod : ['(brak wierszy "running" i "test result" w wyjsciu testu)']));
  linie.push('```');
  linie.push('');
  // Tests print measurements with println! (stdout) or eprintln! (stderr), so both
  // streams are read.
  const wszystkie = `${w.stdout}\n${w.stderr}`
    .split('\n')
    .map(liniePomiaru)
    .filter((l) => l !== null);
  const pomiary = wszystkie.slice(0, LIMIT_LINII_POMIARU);
  const obciete = wszystkie.length - pomiary.length;
  if (obciete > 0) pomiary.push(`(obcieto ${obciete} linii pomiaru, limit ${LIMIT_LINII_POMIARU} na test)`);
  linie.push(`<details><summary>${w.e.id} ${w.e.funkcja}: ${w.wynik}</summary>`);
  linie.push('');
  linie.push('```text');
  linie.push(...(pomiary.length ? pomiary : ['(brak linii pomiaru)']));
  linie.push('```');
  linie.push('</details>');
  return linie.join('\n') + '\n';
}

// Closing lines: the count of green tests and the names of the red ones.
export function podsumowanieKoncowe(wyniki) {
  const zielone = wyniki.filter((w) => w.wynik === 'OK').length;
  const linie = [];
  linie.push(`Wynik: ${zielone} z ${wyniki.length} zielone.`);
  linie.push('');
  const czerwone = wyniki.filter((w) => w.wynik !== 'OK');
  if (czerwone.length === 0) {
    linie.push('Niedzialajacych testow: 0.');
  } else {
    linie.push(`Niedzialajace testy (${czerwone.length}):`);
    for (const w of czerwone) linie.push(`- ${w.e.id} \`${w.e.pelnaNazwa}\`: ${w.wynik}, ${w.powod} (dzial ${w.e.dzial})`);
  }
  return linie.join('\n') + '\n';
}

// The whole Step Summary as one text (header, one section per test, closing lines).
export function formatujPodsumowanie(wyniki) {
  return naglowekPodsumowania() + wyniki.map(sekcjaTestu).join('\n') + '\n' + podsumowanieKoncowe(wyniki);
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
function loadList(root) {
  const tekst = readFileSync(path.join(root, LISTA_PLIK), 'utf8');
  const dane = JSON.parse(tekst);
  if (!dane || !Array.isArray(dane.testy)) throw new Error(`brak tablicy "testy" w ${LISTA_PLIK}`);
  return dane.testy;
}

export function straznik(root) {
  let lista;
  try {
    lista = loadList(root);
  } catch (err) {
    return { kod: 2, linie: [`ignorowane-testy: blad: nie mozna wczytac ${LISTA_PLIK}: ${err.message}`] };
  }
  const bledyListy = checkList(lista);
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
  let tekstYml;
  try {
    tekstYml = readFileSync(path.join(root, WORKFLOW_PLIK), 'utf8');
  } catch (err) {
    return { kod: 2, linie: [`ignorowane-testy: error: cannot read ${WORKFLOW_PLIK}: ${err.message}`] };
  }
  const problemyYml = [...checkMatrix(lista, tekstYml), ...checkTimeBudgets(lista, tekstYml)];
  if (problemyYml.length > 0) {
    return { kod: 1, linie: problemyYml.map((p) => `ignorowane-testy: ${p}`) };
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

// Real runner: spawns cargo (build) and the test binaries (tests). Only used from main().
function uruchomPrawdziwie(root, wybrane, { przed, naWynik }) {
  const srodowisko = { ...process.env, REQUIRE_GPU: '1' };
  const deps = {
    przed,
    naWynik,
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
    uruchomTest(e, binarka) {
      // $1 = time limit in seconds, the rest is the test binary and its arguments.
      // `time` writes the TIME line to stderr; timeout exits 124 when it kills the command.
      const skrypt = 'TIMEFORMAT="TIME real %R user %U sys %S"; limit="$1"; shift; time timeout --kill-after=30 "$limit" "$@"';
      const r = spawnSync(
        'bash',
        ['-c', skrypt, 'bash', String(e.limitSekund), ...argumentyBinarki(e, binarka)],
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
  if (args.includes('--grupy')) {
    let lista;
    try {
      lista = loadList(root);
    } catch (err) {
      process.stderr.write(`ignorowane-testy: error: ${err.message}\n`);
      return 2;
    }
    const bledy = checkList(lista);
    if (bledy.length > 0) {
      for (const p of bledy) process.stderr.write(`ignorowane-testy: ${p}\n`);
      return 2;
    }
    process.stdout.write(JSON.stringify(planGroups(lista)) + '\n');
    return 0;
  }
  if (args.includes('--uruchom')) {
    let lista;
    try {
      lista = loadList(root);
    } catch (err) {
      process.stderr.write(`ignorowane-testy: blad: ${err.message}\n`);
      return 2;
    }
    const bledy = checkList(lista);
    if (bledy.length > 0) {
      for (const p of bledy) process.stderr.write(`ignorowane-testy: ${p}\n`);
      return 2;
    }
    const grupa = filterGroup(lista, args);
    if (grupa.blad) {
      process.stderr.write(`${grupa.blad}\n`);
      return 2;
    }
    const wybor = wybierzTesty(grupa.wybrane, args);
    if (wybor.blad) {
      process.stderr.write(`${wybor.blad}\n`);
      return 2;
    }
    const podsumowanie = process.env.GITHUB_STEP_SUMMARY;
    const emit = (tekst) => {
      process.stdout.write(tekst);
      if (podsumowanie) appendFileSync(podsumowanie, tekst);
    };
    emit(naglowekPodsumowania());
    const wyniki = uruchomPrawdziwie(root, wybor.wybrane, {
      przed: (e) => emit(startTestu(e)),
      naWynik: (w) => emit(sekcjaTestu(w)),
    });
    emit(podsumowanieKoncowe(wyniki));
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
