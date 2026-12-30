// Tests for tools/ignorowane-testy.mjs (topic R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225).
// Run: node --test tools/ignorowane-testy.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  argumentyCargo,
  argumentyTestu,
  czytajCzas,
  formatujPodsumowanie,
  grupaBudowy,
  LIMIT_LINII_POMIARU,
  LISTA_PLIK,
  ocenWynik,
  porownaj,
  sprawdzListe,
  straznik,
  uruchomWszystkie,
  wynikBudowy,
  znajdzIgnorowane,
} from './ignorowane-testy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const OK_STDOUT = 'running 1 test\ntest gpu3d::x::tests::perf_a ... ok\n\ntest result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 10 filtered out; finished in 1.00s\n';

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
    { plik: 'f.rs', linia: 3, nazwa: 'perf_a', powod: 'measurement, run on demand' },
    { plik: 'f.rs', linia: 8, nazwa: 'no_reason', powod: null },
  ]);
});

test('znajdzIgnorowane: an ignore with no fn after it gives nazwa null', () => {
  const got = znajdzIgnorowane('#[ignore = "x"]\nconst A: u32 = 1;\n', 'f.rs');
  assert.equal(got.length, 1);
  assert.equal(got[0].nazwa, null);
});

test('sprawdzListe: valid entry passes; broken fields are named', () => {
  assert.deepEqual(sprawdzListe([wpis()]), []);
  const bledy = sprawdzListe([wpis({ id: '', powod: '', cel: 'bin', limitSekund: 0, gpu: 'tak', feature: 'x' })]);
  assert.ok(bledy.some((p) => p.includes('brak id')));
  assert.ok(bledy.some((p) => p.includes('brak pola powod')));
  assert.ok(bledy.some((p) => p.includes('cel musi byc')));
  assert.ok(bledy.some((p) => p.includes('limitSekund')));
  assert.ok(bledy.some((p) => p.includes('pole gpu')));
  assert.ok(bledy.some((p) => p.includes('feature spoza')));
  assert.ok(sprawdzListe([]).length > 0);
  assert.ok(sprawdzListe([wpis(), wpis()]).some((p) => p.includes('duplikat id')));
});

test('porownaj: a new #[ignore] outside the list is red (G7 mutation 1)', () => {
  const zrodlo = [
    { plik: 'src-tauri/src/gpu3d/a.rs', linia: 3, nazwa: 'perf_a', powod: 'measurement' },
    { plik: 'src-tauri/src/gpu3d/a.rs', linia: 9, nazwa: 'perf_nowy', powod: 'measurement' },
  ];
  const problemy = porownaj(zrodlo, [wpis()]);
  assert.equal(problemy.length, 1);
  assert.match(problemy[0], /perf_nowy: #\[ignore\] spoza listy/);
});

test('porownaj: a list entry whose test or attribute is gone is red (G7 mutation 2)', () => {
  const problemy = porownaj([], [wpis()]);
  assert.equal(problemy.length, 1);
  assert.match(problemy[0], /wpis z listy bez #\[ignore\] w kodzie/);
});

test('porownaj: an ignore without a reason is red', () => {
  const zrodlo = [{ plik: 'src-tauri/src/gpu3d/a.rs', linia: 3, nazwa: 'perf_a', powod: null }];
  const problemy = porownaj(zrodlo, [wpis()]);
  assert.deepEqual(problemy, ['src-tauri/src/gpu3d/a.rs:3: perf_a: brak powodu w #[ignore = "..."]']);
});

test('porownaj: matching source and list gives no problems', () => {
  const zrodlo = [{ plik: 'src-tauri/src/gpu3d/a.rs', linia: 3, nazwa: 'perf_a', powod: 'measurement' }];
  assert.deepEqual(porownaj(zrodlo, [wpis()]), []);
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

test('uruchomWszystkie: one failing test does not stop the others; each gets a verdict', () => {
  const lista = [wpis({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' }), wpis({ id: 'T02', funkcja: 'b', pelnaNazwa: 'b' }), wpis({ id: 'T03', funkcja: 'c', pelnaNazwa: 'c' })];
  const uruchomione = [];
  const wyniki = uruchomWszystkie(lista, {
    zbuduj: () => ({ kod: 0, stdout: '', stderr: '' }),
    uruchomTest: (e) => {
      uruchomione.push(e.id);
      if (e.id === 'T01') return { kod: 101, stdout: '', stderr: 'panic', real: 1, user: 1 };
      if (e.id === 'T02') throw new Error('spawn broke');
      return { kod: 0, stdout: OK_STDOUT, stderr: '', real: 2, user: 2 };
    },
  });
  assert.deepEqual(uruchomione, ['T01', 'T02', 'T03']);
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

test('argumenty: lib, integration test, release, feature and exact name', () => {
  const lib = wpis();
  assert.deepEqual(argumentyCargo(lib, { tryb: 'build' }), ['cargo', 'test', '--locked', '--features', 'gpu3d', '--lib', '--no-run']);
  const pick = wpis({ crate: 'rust-port/renderer', cel: 'test:pick_terrain_accel', feature: '', profil: 'release' });
  assert.deepEqual(argumentyCargo(pick, { tryb: 'run' }), ['cargo', 'test', '--locked', '--release', '--test', 'pick_terrain_accel']);
  assert.deepEqual(argumentyTestu(lib).slice(-6), ['--', '--ignored', '--exact', 'gpu3d::a::tests::perf_a', '--nocapture', '--test-threads=1']);
  assert.notEqual(grupaBudowy(lib), grupaBudowy(pick));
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
  assert.doesNotMatch(md, /running 1 test/);
});

test('the real list matches the sources (guard green on the repository)', () => {
  const lista = JSON.parse(readFileSync(path.join(REPO, LISTA_PLIK), 'utf8')).testy;
  assert.deepEqual(sprawdzListe(lista), []);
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
