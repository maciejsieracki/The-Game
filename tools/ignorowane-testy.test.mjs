// Tests for tools/ignorowane-testy.mjs (topic R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225).
// Run: node --test tools/ignorowane-testy.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  argumentyBinarki,
  argumentyCargo,
  groupBudget,
  czytajAtrybuty,
  czytajCzas,
  readJob,
  filterGroup,
  formatujPodsumowanie,
  buildGroupKey,
  JOB_IGNOROWANE,
  LIMIT_BUDOWY_SEKUND,
  LIMIT_LINII_POMIARU,
  LISTA_PLIK,
  planGroups,
  POLA_WPISU,
  liniePomiaru,
  liniePowodu,
  main,
  naglowekPodsumowania,
  ocenWynik,
  podsumowanieKoncowe,
  porownaj,
  REZERWA_KONFIGURACJI_SEKUND,
  sekcjaTestu,
  checkMatrix,
  checkTimeBudgets,
  checkList,
  startTestu,
  straznik,
  uruchomWszystkie,
  WORKFLOW_PLIK,
  wybierzBinarke,
  wybierzTesty,
  wynikBudowy,
  znajdzIgnorowane,
} from './ignorowane-testy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const OK_STDOUT = 'running 1 test\ntest gpu3d::x::tests::perf_a ... ok\n\ntest result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 10 filtered out; finished in 1.00s\n';

// Output of `cargo test --no-run --message-format=json` with one test binary.
function jsonBinarki(...sciezki) {
  const linie = sciezki.map((executable) => JSON.stringify({ reason: 'compiler-artifact', profile: { test: true }, executable }));
  linie.push(JSON.stringify({ reason: 'compiler-artifact', profile: { test: false }, executable: null }));
  linie.push(JSON.stringify({ reason: 'build-finished', success: true }));
  return linie.join('\n') + '\n';
}

function wpis(over = {}) {
  return {
    id: 'T01',
    crate: 'src-tauri',
    plik: 'src-tauri/src/gpu3d/a.rs',
    funkcja: 'perf_a',
    pelnaNazwa: 'gpu3d::a::tests::perf_a',
    cel: 'lib',
    feature: 'gpu3d',
    profil: 'dev',
    powod: 'measurement',
    dzial: 'D2 OKNO (src-tauri/src/gpu3d)',
    gpu: true,
    zapisuje: 'nie',
    srodowisko: [],
    limitSekund: 900,
    ...over,
  };
}

test('znajdzIgnorowane: bare and reasoned attributes, fn after tests and comments', () => {
  const src = [
    '//! doc mentions #[ignore] only as text',
    '#[test]',
    '#[ignore = "measurement, run on demand"]',
    'fn perf_a() {',
    '}',
    '',
    '#[test]',
    '#[ignore]',
    '// note',
    '#[allow(dead_code)]',
    'pub fn no_reason() {',
    '}',
    'let s = "#[ignore]";',
  ].join('\n');
  const got = znajdzIgnorowane(src, 'f.rs');
  assert.deepEqual(got, [
    { plik: 'f.rs', linia: 3, nazwa: 'perf_a', powod: 'measurement, run on demand', forma: 'ignore' },
    { plik: 'f.rs', linia: 8, nazwa: 'no_reason', powod: null, forma: 'ignore' },
  ]);
});

test('znajdzIgnorowane: an ignore with no fn after it gives nazwa null', () => {
  const got = znajdzIgnorowane('#[ignore = "x"]\nconst A: u32 = 1;\n', 'f.rs');
  assert.equal(got.length, 1);
  assert.equal(got[0].nazwa, null);
});

test('znajdzIgnorowane: an attribute sharing a line with other attributes is found (objection 5)', () => {
  const src = ['#[test] #[ignore = "same line"]', 'fn perf_same() {', '}', '#[ignore = "fn on the same line"] fn perf_inline() {}'].join('\n');
  assert.deepEqual(znajdzIgnorowane(src, 'f.rs'), [
    { plik: 'f.rs', linia: 1, nazwa: 'perf_same', powod: 'same line', forma: 'ignore' },
    { plik: 'f.rs', linia: 4, nazwa: 'perf_inline', powod: 'fn on the same line', forma: 'ignore' },
  ]);
});

test('znajdzIgnorowane: #[cfg_attr(..., ignore)] is found and marked as an unsupported form (objection 5)', () => {
  const got = znajdzIgnorowane('#[cfg_attr(feature = "gpu3d", ignore = "x")]\nfn perf_cfg() {}\n', 'f.rs');
  assert.equal(got.length, 1);
  assert.equal(got[0].forma, 'cfg_attr');
  assert.equal(got[0].nazwa, 'perf_cfg');
  assert.match(porownaj(got, [wpis({ funkcja: 'perf_cfg', plik: 'f.rs' })]).join('\n'), /cfg_attr.*nie jest obslugiwany/);
});

test('czytajAtrybuty: splits leading attributes and keeps the rest of the line', () => {
  assert.deepEqual(czytajAtrybuty('#[test] #[ignore = "a]b"] fn f() {}'), { atrybuty: ['test', 'ignore = "a]b"'], reszta: 'fn f() {}' });
  assert.deepEqual(czytajAtrybuty('let s = "#[ignore]";'), { atrybuty: [], reszta: 'let s = "#[ignore]";' });
  assert.deepEqual(czytajAtrybuty('#[allow(a, b)]'), { atrybuty: ['allow(a, b)'], reszta: '' });
});

test('checkList: valid entry passes; broken fields are named', () => {
  assert.deepEqual(checkList([wpis()]), []);
  const bledy = checkList([wpis({ id: '', powod: '', cel: 'bin', limitSekund: 0, gpu: 'tak', feature: 'x' })]);
  assert.ok(bledy.some((p) => p.includes('brak id')));
  assert.ok(bledy.some((p) => p.includes('brak pola powod')));
  assert.ok(bledy.some((p) => p.includes('cel musi byc')));
  assert.ok(bledy.some((p) => p.includes('limitSekund')));
  assert.ok(bledy.some((p) => p.includes('pole gpu')));
  assert.ok(bledy.some((p) => p.includes('feature spoza')));
  assert.ok(checkList([]).length > 0);
  assert.ok(checkList([wpis(), wpis()]).some((p) => p.includes('duplikat id')));
});

test('checkList: the list has no linia field, so its absence is valid (round-5 R2)', () => {
  const bez = { ...wpis() };
  delete bez.linia;
  assert.deepEqual(checkList([bez]), []);
});

test('porownaj: a new #[ignore] outside the list is red (G7 mutation 1)', () => {
  const zrodlo = [
    { plik: 'src-tauri/src/gpu3d/a.rs', linia: 3, nazwa: 'perf_a', powod: 'measurement', forma: 'ignore' },
    { plik: 'src-tauri/src/gpu3d/a.rs', linia: 9, nazwa: 'perf_nowy', powod: 'measurement', forma: 'ignore' },
  ];
  const problemy = porownaj(zrodlo, [wpis()]);
  assert.match(problemy.join('\n'), /perf_nowy: #\[ignore\] spoza listy/);
  // The message tells the author where to add the entry and which fields it needs.
  assert.match(problemy.join('\n'), /tools\/ignorowane-testy-lista\.json\. Dopisz wpis .*pola: id, crate, plik, funkcja,.*limitSekund, opis/);
  assert.match(problemy.join('\n'), /liczba #\[ignore\] z nazwa w zrodle \(2\) rozni sie od liczby wpisow na liscie \(1\)/);
});

test('porownaj: a list entry whose test or attribute is gone is red (G7 mutation 2)', () => {
  const problemy = porownaj([], [wpis()]);
  assert.match(problemy.join('\n'), /wpis z listy bez #\[ignore\] w kodzie/);
  assert.match(problemy.join('\n'), /liczba #\[ignore\] z nazwa w zrodle \(0\) rozni sie od liczby wpisow na liscie \(1\)/);
});

test('porownaj: two #[ignore] fns with one name in one file are red, even when the list line matches the second (round-3 objection 1)', () => {
  // The first is the original at line 3, the second one a copy added above it at line 9
  // (the list has the line of the second). The name alone cannot tell them apart.
  const zrodlo = [
    { plik: 'src-tauri/src/gpu3d/a.rs', linia: 3, nazwa: 'perf_a', powod: 'measurement', forma: 'ignore' },
    { plik: 'src-tauri/src/gpu3d/a.rs', linia: 9, nazwa: 'perf_a', powod: 'measurement', forma: 'ignore' },
  ];
  const problemy = porownaj(zrodlo, [wpis()]);
  assert.match(problemy.join('\n'), /perf_a: nazwa testu niejednoznaczna w pliku \(drugi #\[ignore\] o tej samej nazwie, pierwszy w linii 3\)/);
  assert.ok(problemy.length >= 1);
});

test('porownaj: a duplicate name in another file is not a duplicate (keys are file::name)', () => {
  const zrodlo = [
    { plik: 'src-tauri/src/gpu3d/a.rs', linia: 3, nazwa: 'perf_a', powod: 'measurement', forma: 'ignore' },
    { plik: 'src-tauri/src/gpu3d/b.rs', linia: 9, nazwa: 'perf_a', powod: 'measurement', forma: 'ignore' },
  ];
  assert.deepEqual(porownaj(zrodlo, [wpis(), wpis({ id: 'T02', plik: 'src-tauri/src/gpu3d/b.rs' })]), []);
});

test('porownaj: an ignore without a reason is red', () => {
  const zrodlo = [{ plik: 'src-tauri/src/gpu3d/a.rs', linia: 3, nazwa: 'perf_a', powod: null, forma: 'ignore' }];
  const problemy = porownaj(zrodlo, [wpis()]);
  assert.deepEqual(problemy, ['src-tauri/src/gpu3d/a.rs:3: perf_a: brak powodu w #[ignore = "..."]']);
});

test('porownaj: matching source and list gives no problems', () => {
  const zrodlo = [{ plik: 'src-tauri/src/gpu3d/a.rs', linia: 3, nazwa: 'perf_a', powod: 'measurement', forma: 'ignore' }];
  assert.deepEqual(porownaj(zrodlo, [wpis()]), []);
});

test('porownaj: a test moved to another line of its file stays green (round-5 R1, R3)', () => {
  // Another team adds lines above the test. The guard must not depend on line numbers.
  const przed = 'fn helper() {}\n\n#[ignore = "measurement"]\n#[test]\nfn perf_a() {}\n';
  const po = '// nowe wstawki\nuse std::io;\n\nfn helper() {}\nfn inny() {}\n\n#[ignore = "measurement"]\n#[test]\nfn perf_a() {}\n';
  const zPrzed = znajdzIgnorowane(przed, 'src-tauri/src/gpu3d/a.rs');
  const zPo = znajdzIgnorowane(po, 'src-tauri/src/gpu3d/a.rs');
  assert.notEqual(zPrzed[0].linia, zPo[0].linia);
  assert.deepEqual(porownaj(zPrzed, [wpis()]), []);
  assert.deepEqual(porownaj(zPo, [wpis()]), []);
});

test('porownaj: a new #[ignore] added above a listed test is still red (round-5 R3)', () => {
  const po = '#[ignore = "measurement"]\n#[test]\nfn perf_nowy() {}\n\n#[ignore = "measurement"]\n#[test]\nfn perf_a() {}\n';
  const problemy = porownaj(znajdzIgnorowane(po, 'src-tauri/src/gpu3d/a.rs'), [wpis()]);
  assert.match(problemy.join('\n'), /perf_nowy: #\[ignore\] spoza listy/);
});

test('ocenWynik: one test ok with the adapter line in stderr is green', () => {
  assert.deepEqual(ocenWynik({ kod: 0, stdout: OK_STDOUT, stderr: 'e2e: name=llvmpipe\n', limitSekund: 900 }), {
    wynik: 'OK',
    powod: '',
  });
});

test('ocenWynik: an empty filter (running 0 tests) is red (G7 mutation 3)', () => {
  const r = ocenWynik({ kod: 0, stdout: 'running 0 tests\n\ntest result: ok. 0 passed; 0 failed; 0 ignored\n', limitSekund: 900 });
  assert.equal(r.wynik, 'FAIL');
  assert.match(r.powod, /zero testow/);
});

test('ocenWynik: SKIPPED without an adapter is red, even with exit 0', () => {
  const stderr = 'SKIPPED [gpu3d perf]: request_adapter: no adapter\n';
  const r = ocenWynik({ kod: 0, stdout: OK_STDOUT, stderr, limitSekund: 900 });
  assert.equal(r.wynik, 'FAIL');
  assert.match(r.powod, /SKIPPED/);
});

test('ocenWynik: exit code 101, timeout and missing result line', () => {
  assert.equal(ocenWynik({ kod: 101, stdout: OK_STDOUT, limitSekund: 900 }).wynik, 'FAIL');
  assert.equal(ocenWynik({ kod: 124, stdout: '', limitSekund: 900 }).wynik, 'TIMEOUT');
  assert.equal(ocenWynik({ kod: null, przekroczonoLimit: true, stdout: '', limitSekund: 60 }).wynik, 'TIMEOUT');
  const bezWyniku = ocenWynik({ kod: 0, stdout: 'running 1 test\n', limitSekund: 900 });
  assert.equal(bezWyniku.wynik, 'FAIL');
});

test('ocenWynik: exit 137 after SIGTERM was ignored is a TIMEOUT only when the whole limit ran', () => {
  // timeout --kill-after: SIGKILL after the limit, exit 137, real time >= limit
  const poLimicie = ocenWynik({ kod: 137, stdout: OK_STDOUT, limitSekund: 900, real: 930.4 });
  assert.equal(poLimicie.wynik, 'TIMEOUT');
  assert.equal(poLimicie.powod, 'limit 900 s');
  // exit 137 earlier than the limit (e.g. OOM kill): a plain FAIL with the real exit code
  const przedLimitem = ocenWynik({ kod: 137, stdout: OK_STDOUT, limitSekund: 900, real: 42.1 });
  assert.equal(przedLimitem.wynik, 'FAIL');
  assert.equal(przedLimitem.powod, 'kod wyjscia 137');
  // without a measured time, 137 stays a FAIL (no proof of a timeout)
  assert.equal(ocenWynik({ kod: 137, stdout: OK_STDOUT, limitSekund: 900 }).wynik, 'FAIL');
});

test('wybierzBinarke: exactly one test artifact gives its path; zero or two is a failed group', () => {
  assert.deepEqual(wybierzBinarke(jsonBinarki('/t/civ_fake-1')), { binarka: '/t/civ_fake-1' });
  assert.match(wybierzBinarke('Compiling x\n').blad, /znaleziono 0/);
  assert.match(wybierzBinarke(jsonBinarki('/t/a', '/t/b')).blad, /znaleziono 2/);
});

test('uruchomWszystkie: one failing test does not stop the others; each gets a verdict', () => {
  const lista = [wpis({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' }), wpis({ id: 'T02', funkcja: 'b', pelnaNazwa: 'b' }), wpis({ id: 'T03', funkcja: 'c', pelnaNazwa: 'c' })];
  const uruchomione = [];
  const wyniki = uruchomWszystkie(lista, {
    zbuduj: () => ({ kod: 0, stdout: jsonBinarki('/t/bin'), stderr: '' }),
    uruchomTest: (e, binarka) => {
      uruchomione.push(`${e.id}@${binarka}`);
      if (e.id === 'T01') return { kod: 101, stdout: '', stderr: 'panic', real: 1, user: 1 };
      if (e.id === 'T02') throw new Error('spawn broke');
      return { kod: 0, stdout: OK_STDOUT, stderr: '', real: 2, user: 2 };
    },
  });
  assert.deepEqual(uruchomione, ['T01@/t/bin', 'T02@/t/bin', 'T03@/t/bin']);
  assert.deepEqual(wyniki.map((w) => w.wynik), ['FAIL', 'FAIL', 'OK']);
});

test('uruchomWszystkie: a failed build marks every test of its group red, without running them', () => {
  const lista = [wpis({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' }), wpis({ id: 'T02', funkcja: 'b', pelnaNazwa: 'b' })];
  let uruchomione = 0;
  const wyniki = uruchomWszystkie(lista, {
    zbuduj: () => ({ kod: 1, stdout: '', stderr: 'error[E0432]: unresolved import' }),
    uruchomTest: () => {
      uruchomione += 1;
      return { kod: 0, stdout: OK_STDOUT, stderr: '' };
    },
  });
  assert.equal(uruchomione, 0);
  assert.deepEqual(wyniki.map((w) => w.wynik), ['FAIL', 'FAIL']);
  assert.match(wyniki[0].powod, /kompilacja nie przeszla/);
});

test('uruchomWszystkie: a build with no test binary is red for its group (no run, no binary guessed)', () => {
  const lista = [wpis({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' })];
  let uruchomione = 0;
  const wyniki = uruchomWszystkie(lista, {
    zbuduj: () => ({ kod: 0, stdout: '', stderr: '' }),
    uruchomTest: () => {
      uruchomione += 1;
      return { kod: 0, stdout: OK_STDOUT, stderr: '' };
    },
  });
  assert.equal(uruchomione, 0);
  assert.equal(wyniki[0].wynik, 'FAIL');
});

test('uruchomWszystkie: the hooks run before each test and after each result, in order (objection 2)', () => {
  const lista = [wpis({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' }), wpis({ id: 'T02', funkcja: 'b', pelnaNazwa: 'b' })];
  const zdarzenia = [];
  uruchomWszystkie(lista, {
    przed: (e) => zdarzenia.push(`przed ${e.id}`),
    naWynik: (w) => zdarzenia.push(`wynik ${w.e.id} ${w.wynik}`),
    zbuduj: () => ({ kod: 0, stdout: jsonBinarki('/t/bin'), stderr: '' }),
    uruchomTest: (e) => {
      zdarzenia.push(`uruchom ${e.id}`);
      return e.id === 'T01' ? { kod: 101, stdout: '', stderr: '' } : { kod: 0, stdout: OK_STDOUT, stderr: '' };
    },
  });
  assert.deepEqual(zdarzenia, ['przed T01', 'uruchom T01', 'wynik T01 FAIL', 'przed T02', 'uruchom T02', 'wynik T02 OK']);
});

test('argumenty: build with json output, the test binary with one exact test name', () => {
  const lib = wpis();
  assert.deepEqual(argumentyCargo(lib, { tryb: 'build' }), ['cargo', 'test', '--locked', '--features', 'gpu3d', '--lib', '--no-run', '--message-format=json']);
  const pick = wpis({ crate: 'rust-port/renderer', cel: 'test:pick_terrain_accel', feature: '', profil: 'release' });
  assert.deepEqual(argumentyCargo(pick, { tryb: 'build' }), ['cargo', 'test', '--locked', '--release', '--test', 'pick_terrain_accel', '--no-run', '--message-format=json']);
  assert.deepEqual(argumentyBinarki(lib, '/t/bin'), ['/t/bin', '--ignored', '--exact', 'gpu3d::a::tests::perf_a', '--nocapture', '--test-threads=1']);
  assert.notEqual(buildGroupKey(lib), buildGroupKey(pick));
});

test('wybierzTesty: an unknown or missing --tylko id is an error, never an empty run (objection 1)', () => {
  const lista = [wpis({ id: 'T01' }), wpis({ id: 'T02' })];
  assert.deepEqual(wybierzTesty(lista, ['--uruchom']).wybrane, lista);
  assert.deepEqual(wybierzTesty(lista, ['--uruchom', '--tylko', 'T02']).wybrane.map((e) => e.id), ['T02']);
  assert.match(wybierzTesty(lista, ['--uruchom', '--tylko', 'T99']).blad, /T99: nie ma takiego id/);
  assert.match(wybierzTesty(lista, ['--uruchom', '--tylko']).blad, /wymaga id testu/);
  assert.match(wybierzTesty(lista, ['--uruchom', '--tylko', '--root']).blad, /wymaga id testu/);
});

test('main: --uruchom --tylko with an unknown id exits 2 before any build (objection 1)', () => {
  assert.equal(main(['--uruchom', '--tylko', 'T99'], { root: REPO }), 2);
  assert.equal(main(['--uruchom', '--tylko'], { root: REPO }), 2);
});

test('czytajCzas: reads the bash time line', () => {
  assert.deepEqual(czytajCzas('x\nTIME real 12.5 user 30.25 sys 1.0\n'), { real: 12.5, user: 30.25 });
  assert.deepEqual(czytajCzas(''), { real: null, user: null });
});

test('formatujPodsumowanie: names every red test and keeps measurement lines without thresholds', () => {
  const wyniki = [
    { e: wpis({ id: 'T01', funkcja: 'a', pelnaNazwa: 'gpu3d::a::tests::perf_a' }), wynik: 'OK', powod: '', stdout: 'running 1 test\nmedian 1.5 ms\n', real: 3, user: 9 },
    { e: wpis({ id: 'T02', funkcja: 'b', pelnaNazwa: 'gpu3d::b::tests::perf_b' }), wynik: 'FAIL', powod: 'SKIPPED', stdout: '', real: 1, user: 1 },
  ];
  const md = formatujPodsumowanie(wyniki);
  assert.match(md, /Wynik: 1 z 2 zielone/);
  assert.match(md, /Niedzialajace testy \(1\):/);
  assert.match(md, /T02 `gpu3d::b::tests::perf_b`: FAIL, SKIPPED/);
  assert.match(md, /median 1\.5 ms/);
  // The proof lines are shown per test: the green T01 has its own `running 1 test`,
  // the red T02 (no output at all) says that no proof line was found.
  assert.match(md, /^running 1 test$/m);
  assert.match(md, /\(brak wierszy "running" i "test result" w wyjsciu testu\)/);
});

test('per-test sections: a finished test has its row and measurements before the next test starts (objection 2)', () => {
  const e = wpis({ id: 'T05', funkcja: 'window_decor', pelnaNazwa: 'gpu3d::scene::tests::window_decor' });
  const sekcja = sekcjaTestu({ e, wynik: 'FAIL', powod: 'kod wyjscia 101', stdout: 'pomiar koszt 4 ms\n', stderr: '', real: 12.3, user: 40.5 });
  assert.match(sekcja, /### T05 `gpu3d::scene::tests::window_decor`: FAIL/);
  assert.match(sekcja, /\| FAIL \| 12\.3 \| 40\.5 \| kod wyjscia 101 \|/);
  assert.match(sekcja, /pomiar koszt 4 ms/);
  assert.match(startTestu(e), /^W toku: T05 `gpu3d::scene::tests::window_decor` \(limit 900 s\)/);
  assert.match(naglowekPodsumowania(), /^## Testy #\[ignore\]/);
  assert.match(podsumowanieKoncowe([{ e, wynik: 'FAIL', powod: 'x' }]), /Niedzialajace testy \(1\):\n- T05/);
});

test('the fields named for a new entry are the fields of every real entry', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const lista = JSON.parse(readFileSync(path.join(root, LISTA_PLIK), 'utf8')).testy;
  for (const e of lista) assert.deepEqual(Object.keys(e).sort(), [...POLA_WPISU].sort(), e.id);
});

test('the real list matches the sources (guard green on the repository)', () => {
  const lista = JSON.parse(readFileSync(path.join(REPO, LISTA_PLIK), 'utf8')).testy;
  assert.deepEqual(checkList(lista), []);
  const wynik = straznik(REPO);
  assert.equal(wynik.kod, 0, wynik.linie.join('\n'));
});

test('wynikBudowy: a build cut off by its time limit is exit 124 with a named reason', () => {
  const przekroczony = wynikBudowy({ status: null, signal: 'SIGTERM', error: Object.assign(new Error('spawnSync cargo ETIMEDOUT'), { code: 'ETIMEDOUT' }), stdout: '', stderr: '' }, 3600);
  assert.equal(przekroczony.kod, 124);
  assert.match(przekroczony.stderr, /przekroczono limit budowy 3600 s/);
  assert.deepEqual(wynikBudowy({ status: 0, stdout: 'a', stderr: 'b' }), { kod: 0, stdout: 'a', stderr: 'b' });
  assert.equal(wynikBudowy({ status: null, signal: 'SIGKILL' }).kod, 1);
});

test('formatujPodsumowanie: lines over the per-test limit are counted in a marker, not dropped silently', () => {
  const dlugi = Array.from({ length: LIMIT_LINII_POMIARU + 5 }, (_, i) => `pomiar ${i}`).join('\n');
  const md = formatujPodsumowanie([{ e: wpis({ id: 'T01', funkcja: 'a', pelnaNazwa: 'gpu3d::a::tests::perf_a' }), wynik: 'OK', powod: '', stdout: dlugi, stderr: '', real: 1, user: 1 }]);
  assert.match(md, new RegExp(`pomiar ${LIMIT_LINII_POMIARU - 1}\\b`));
  assert.doesNotMatch(md, new RegExp(`pomiar ${LIMIT_LINII_POMIARU}\\b`));
  assert.match(md, /\(obcieto 5 linii pomiaru, limit 80 na test\)/);
});

test('liniePomiaru: keeps a measurement that shares the libtest name prefix, drops status lines (round-2 finding)', () => {
  assert.equal(liniePomiaru('test tests::perf_fake ... median 1.5 ms'), 'median 1.5 ms');
  assert.equal(liniePomiaru('ok'), null);
  assert.equal(liniePomiaru('test gpu3d::x::tests::perf_a ... ok'), null);
  assert.equal(liniePomiaru('test gpu3d::x::tests::perf_a ... FAILED'), null);
  assert.equal(liniePomiaru('running 1 test'), null);
  assert.equal(liniePomiaru('test result: ok. 1 passed; 0 failed; finished in 0.00s'), null);
  assert.equal(liniePomiaru('   '), null);
  assert.equal(liniePomiaru('TIME real 1.0 user 2.0 sys 0.1'), null);
  assert.equal(liniePomiaru('  p95 4.2 ms  '), 'p95 4.2 ms');
});

test('sekcjaTestu: a measurement printed on the test-name line is in the section (round-2 finding)', () => {
  const e = wpis({ id: 'T01', funkcja: 'perf_a', pelnaNazwa: 'gpu3d::a::tests::perf_a' });
  const sekcja = sekcjaTestu({ e, wynik: 'OK', powod: '', stdout: 'running 1 test\ntest gpu3d::a::tests::perf_a ... median 1.5 ms\nok\n', stderr: '', real: 1, user: 1 });
  assert.match(sekcja, /median 1\.5 ms/);
  assert.doesNotMatch(sekcja, /^ok$/m);
});

test('checkList: a missing or malformed srodowisko is named (round-3 finding 2)', () => {
  const bez = { ...wpis() };
  delete bez.srodowisko;
  assert.ok(checkList([bez]).some((p) => p.includes('pole srodowisko')));
  assert.ok(checkList([wpis({ srodowisko: 'CIV_GPU3D_E2E_DIR' })]).some((p) => p.includes('pole srodowisko')));
  assert.ok(checkList([wpis({ srodowisko: [''] })]).some((p) => p.includes('pole srodowisko')));
  assert.deepEqual(checkList([wpis({ srodowisko: ['REQUIRE_GPU'] })]), []);
});

test('sekcjaTestu: the two libtest proof lines of a green run are in the section (round-3 finding 3)', () => {
  const e = wpis({ id: 'T04', funkcja: 'map_ui_cost_168x120', pelnaNazwa: 'gpu3d::map_ui_tests::map_ui_cost_168x120' });
  const sekcja = sekcjaTestu({ e, wynik: 'OK', powod: '', stdout: OK_STDOUT, stderr: '', real: 1, user: 1 });
  assert.match(sekcja, /^running 1 test$/m);
  assert.match(sekcja, /^test result: ok\. 1 passed; 0 failed;/m);
  assert.deepEqual(liniePowodu(OK_STDOUT), ['running 1 test', 'test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 10 filtered out; finished in 1.00s']);
});

test('sekcjaTestu: a run with no test (running 0 tests) or no proof lines shows that, not a green proof (round-3 finding 3)', () => {
  const e = wpis({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' });
  const zero = sekcjaTestu({ e, wynik: 'FAIL', powod: 'zero testow uruchomionych (zly filtr)', stdout: 'running 0 tests\n\ntest result: ok. 0 passed; 0 failed;\n', stderr: '', real: 1, user: 1 });
  assert.match(zero, /^running 0 tests$/m);
  assert.doesNotMatch(zero, /^running 1 test$/m);
  const pusta = sekcjaTestu({ e, wynik: 'FAIL', powod: 'SKIPPED', stdout: 'SKIPPED [x]: no adapter\n', stderr: '', real: 1, user: 1 });
  assert.match(pusta, /\(brak wierszy "running" i "test result" w wyjsciu testu\)/);
});

test('uruchomWszystkie: the "W toku" hook runs after the build and only before a test that runs (round-3 finding 4)', () => {
  const lista = [wpis({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' }), wpis({ id: 'T02', funkcja: 'b', pelnaNazwa: 'b', crate: 'rust-port/renderer', cel: 'test:x', feature: '', profil: 'release' })];
  const zdarzenia = [];
  uruchomWszystkie(lista, {
    przed: (e) => zdarzenia.push(`przed ${e.id}`),
    naWynik: (w) => zdarzenia.push(`wynik ${w.e.id} ${w.wynik}`),
    zbuduj: (e) => {
      zdarzenia.push(`zbuduj ${e.id}`);
      return e.id === 'T01' ? { kod: 0, stdout: jsonBinarki('/t/bin'), stderr: '' } : { kod: 1, stdout: '', stderr: 'error' };
    },
    uruchomTest: (e) => {
      zdarzenia.push(`uruchom ${e.id}`);
      return { kod: 0, stdout: OK_STDOUT, stderr: '' };
    },
  });
  assert.deepEqual(zdarzenia, ['zbuduj T01', 'przed T01', 'uruchom T01', 'wynik T01 OK', 'zbuduj T02', 'wynik T02 FAIL']);
});

function realLista() {
  return JSON.parse(readFileSync(path.join(REPO, LISTA_PLIK), 'utf8')).testy;
}

test('planGroups: every entry of the real list is in exactly one build group', () => {
  const lista = realLista();
  const grupy = planGroups(lista);
  assert.equal(new Set(grupy).size, grupy.length, 'group keys are unique');
  const rozmiary = grupy.map((k) => lista.filter((e) => buildGroupKey(e) === k).length);
  assert.equal(rozmiary.reduce((a, b) => a + b, 0), lista.length);
  assert.equal(grupy.length, 5);
});

test('groupBudget: the largest group is 9 tests x 900 s plus one 3600 s build', () => {
  const lista = realLista();
  assert.equal(groupBudget(lista, 'src-tauri|gpu3d|lib|dev'), 9 * 900 + LIMIT_BUDOWY_SEKUND);
  assert.equal(groupBudget(lista, 'rust-port/renderer|-|test:pick_terrain_accel|release'), 900 + LIMIT_BUDOWY_SEKUND);
});

test('readJob: reads timeout-minutes of the manual job; a missing job or timeout is named', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_PLIK), 'utf8');
  const job = readJob(yml, JOB_IGNOROWANE);
  assert.equal(job.limitMinut, 360);
  assert.ok(job.blok.includes('--uruchom --grupa'));
  assert.ok(readJob('jobs:\n  inny:\n    timeout-minutes: 5\n', JOB_IGNOROWANE).blad);
  assert.ok(readJob('jobs:\n  ignorowane:\n    runs-on: x\n', JOB_IGNOROWANE).blad);
});

test('checkTimeBudgets: the real workflow fits every group in its timeout', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_PLIK), 'utf8');
  assert.deepEqual(checkTimeBudgets(realLista(), yml), []);
});

test('checkTimeBudgets: a timeout too short for the largest group is red and names it (mutation)', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_PLIK), 'utf8').replace('    timeout-minutes: 360\n', '    timeout-minutes: 200\n');
  const problemy = checkTimeBudgets(realLista(), yml);
  assert.equal(problemy.length, 1, problemy.join('\n'));
  assert.match(problemy[0], /src-tauri\|gpu3d\|lib\|dev/);
  assert.match(problemy[0], new RegExp(`${9 * 900 + LIMIT_BUDOWY_SEKUND + REZERWA_KONFIGURACJI_SEKUND}`));
});

test('checkTimeBudgets: a run step that does not select one group is red (mutation)', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_PLIK), 'utf8').replace('--uruchom --grupa "$GRUPA"', '--uruchom');
  const problemy = checkTimeBudgets(realLista(), yml);
  assert.ok(problemy.some((p) => p.includes('--uruchom --grupa')), problemy.join('\n'));
});

test('filterGroup: a known key selects its entries; an unknown or missing key is an error', () => {
  const lista = realLista();
  const wybor = filterGroup(lista, ['--uruchom', '--grupa', 'rust-port/renderer|gpu|test:view_frame_objects|dev']);
  assert.deepEqual(wybor.wybrane.map((e) => e.id), ['T14']);
  assert.ok(filterGroup(lista, ['--uruchom', '--grupa', 'nie-ma']).blad);
  assert.ok(filterGroup(lista, ['--uruchom', '--grupa']).blad);
  assert.ok(filterGroup(lista, ['--uruchom', '--grupa', '--tylko']).blad);
  assert.equal(filterGroup(lista, ['--uruchom']).wybrane.length, lista.length);
});

test('checkMatrix: the real workflow names each build group exactly once', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_PLIK), 'utf8');
  assert.deepEqual(checkMatrix(realLista(), yml), []);
});

test('checkMatrix: a group missing from the matrix is red and named (mutation)', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_PLIK), 'utf8').replace(', "rust-port/renderer|gpu|test:view_frame_objects|dev"', '');
  const problemy = checkMatrix(realLista(), yml);
  assert.equal(problemy.length, 1, problemy.join('\n'));
  assert.match(problemy[0], /group rust-port\/renderer\|gpu\|test:view_frame_objects\|dev/);
});

test('checkMatrix: a group named twice in the matrix is red (mutation)', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_PLIK), 'utf8').replace('"src-tauri|gpu3d|lib|release"', '"src-tauri|gpu3d|lib|release", "src-tauri|gpu3d|lib|release"');
  const problemy = checkMatrix(realLista(), yml);
  assert.ok(problemy.some((p) => /src-tauri\|gpu3d\|lib\|release.*2 times/.test(p) || /named 2 times/.test(p)), problemy.join('\n'));
});

test('checkMatrix: a matrix that is not a static list is red', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_PLIK), 'utf8').replace(/grupa:\s*\[[^\]]*\]/, 'grupa: ${{ fromJSON(needs.x.outputs.grupy) }}');
  assert.ok(checkMatrix(realLista(), yml).length === 1);
});
