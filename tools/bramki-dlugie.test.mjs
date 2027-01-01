// Tests for tools/bramki-dlugie.mjs. Run: node --test tools/bramki-dlugie.test.mjs
// Selection, usage and exit-code tests are pure. The runner test uses fixture gates made of node -e
// commands (green, red by a mutation that exits 1, not checked by a missing tool), so no cargo or npm
// runs. Messages in this file are ASCII on purpose (code-language lint).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadMap, MAP_PATH } from './bramki-przed-push.mjs';
import { USAGE, formatList, main, parseArgs, runLongGates, selectLongGates, summarizeRun } from './bramki-dlugie.mjs';

// Accepted long frontend gate (szybka: false, about 2.6 min, needs Chromium). It is allowed by its full name only;
// any other long frontend-* gate must make the repository check fail.
const LONG_FRONTEND_EXCEPTION = ['frontend-v2-harnesy-repin'];

function longFrontendOutsideException(map) {
  return selectLongGates(map, { prefiksy: ['frontend'] })
    .map((g) => g.nazwa)
    .filter((n) => !LONG_FRONTEND_EXCEPTION.includes(n));
}

const fixtureMap = {
  bramki: {
    'client-testy': { opis: 'k', szybka: false, polecenia: [['node', '-e', '0']] },
    'client-clippy': { opis: 'k', szybka: false, polecenia: [['node', '-e', '0']] },
    'bridge-contract-cjs': { opis: 'b', szybka: false, polecenia: [['node', '-e', '0']] },
    'frontend-v2-testy-node': { opis: 'f', szybka: false, polecenia: [['node', '-e', '0']] },
    'frontend-v2-szybkie': { opis: 'f', szybka: true, polecenia: [['node', '-e', '0']] },
    'engine-testy': { opis: 'e', szybka: false, polecenia: [['node', '-e', '0']] },
  },
};

test('selection: without filters every long gate in map order, quick gates excluded', () => {
  const names = selectLongGates(fixtureMap).map((g) => g.nazwa);
  assert.deepEqual(names, ['client-testy', 'client-clippy', 'bridge-contract-cjs', 'frontend-v2-testy-node', 'engine-testy']);
});

test('selection: --tylko takes names by prefix, several prefixes give their union', () => {
  const names = selectLongGates(fixtureMap, { prefiksy: ['client', 'bridge'] }).map((g) => g.nazwa);
  assert.deepEqual(names, ['client-testy', 'client-clippy', 'bridge-contract-cjs']);
});

test('selection: a quick gate is never selected, even by exact name in the list of long gates', () => {
  const names = selectLongGates(fixtureMap, { prefiksy: ['frontend'] }).map((g) => g.nazwa);
  assert.deepEqual(names, ['frontend-v2-testy-node']);
  assert.throws(() => selectLongGates(fixtureMap, { nazwy: ['nieistniejaca'] }), /nieznana bramka: nieistniejaca/);
});

test('selection: --bramka adds an exact gate to the prefix filter without duplicates', () => {
  const names = selectLongGates(fixtureMap, { prefiksy: ['client'], nazwy: ['client-testy', 'engine-testy'] }).map((g) => g.nazwa);
  assert.deepEqual(names, ['client-testy', 'client-clippy', 'engine-testy']);
});

test('parsing: options, comma-separated prefixes and usage errors', () => {
  const opts = parseArgs(['--tylko', 'client,bridge', '--bramka', 'engine-testy', '--lista']);
  assert.deepEqual(opts.prefiksy, ['client', 'bridge']);
  assert.deepEqual(opts.nazwy, ['engine-testy']);
  assert.equal(opts.lista, true);
  assert.throws(() => parseArgs(['--tylko']), /wymaga wartosci/);
  assert.throws(() => parseArgs(['--tylko', '--lista']), /wymaga wartosci/);
  // An empty prefix list must not mean "no filter" (that would select all 14 long gates).
  assert.throws(() => parseArgs(['--tylko', '']), /wymaga co najmniej jednego prefiksu/);
  assert.throws(() => parseArgs(['--tylko', ',']), /wymaga co najmniej jednego prefiksu/);
  assert.throws(() => parseArgs(['--tylko', ',,']), /wymaga co najmniej jednego prefiksu/);
  assert.throws(() => parseArgs(['--nieznana']), /nieznana opcja/);
});

test('list: shows name, directory, command and description of each selected gate and runs nothing', () => {
  const text = formatList(selectLongGates(fixtureMap, { prefiksy: ['bridge'] })).join('\n');
  assert.match(text, /Dlugie bramki \(1\):/);
  assert.match(text, /- bridge-contract-cjs {2}katalog: \./);
  assert.match(text, /polecenie: node -e 0/);
  assert.match(text, /opis: b/);
});

test('exit code: all green is 0; any red is 1; any not checked or nothing selected is 2', () => {
  assert.equal(summarizeRun([{ nazwa: 'a', status: 'ZIELONA', real: 1, user: 1, sys: 0 }]).exitCode, 0);
  assert.equal(summarizeRun([{ nazwa: 'a', status: 'ZIELONA' }, { nazwa: 'b', status: 'CZERWONA' }]).exitCode, 1);
  assert.equal(summarizeRun([{ nazwa: 'a', status: 'ZIELONA' }, { nazwa: 'b', status: 'NIE SPRAWDZONO' }]).exitCode, 2);
  assert.equal(summarizeRun([]).exitCode, 2);
  // A red gate wins over a gate that was not checked.
  assert.equal(summarizeRun([{ nazwa: 'a', status: 'NIE SPRAWDZONO' }, { nazwa: 'b', status: 'CZERWONA' }]).exitCode, 1);
});

test('runner: a green fixture prints its time and gives exit 0; a mutated red fixture gives exit 1 with the output tail', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'bramki-dlugie-test-'));
  try {
    const ctx = { root, baseSha: 'HEAD', cargoTarget: () => root };
    const lines = [];
    const write = (s) => lines.push(s);
    const green = { nazwa: 'fix-zielona', opis: 'z', polecenia: [['node', '-e', 'console.log("ok")']] };
    const ok = runLongGates([green], ctx, write);
    assert.equal(ok.exitCode, 0);
    assert.match(lines.join(''), /\[ZIELONA\] fix-zielona {2}czas: real [\d.]+ s, user [\d.]+ s, sys [\d.]+ s/);

    // Mutation: the same gate with a failing command must turn red and exit 1.
    lines.length = 0;
    const red = { nazwa: 'fix-czerwona', opis: 'c', polecenia: [['node', '-e', 'console.log("blad"); process.exit(1)']] };
    const bad = runLongGates([red], ctx, write);
    assert.equal(bad.exitCode, 1);
    assert.match(lines.join(''), /\[CZERWONA\] fix-czerwona/);
    assert.match(lines.join(''), /blad/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('runner: a gate with a missing tool is not checked (exit 2), never green', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'bramki-dlugie-test-'));
  try {
    const gate = { nazwa: 'fix-brak', opis: 'b', narzedzia: ['narzedzie-ktorego-nie-ma-xyz'], polecenia: [['narzedzie-ktorego-nie-ma-xyz']] };
    const lines = [];
    const result = runLongGates([gate], { root, baseSha: 'HEAD', cargoTarget: () => root }, (s) => lines.push(s));
    assert.equal(result.exitCode, 2);
    assert.match(lines.join(''), /\[NIE SPRAWDZONO\] fix-brak/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('main: --pomoc prints the usage and exits 0; an unknown gate or option exits 2 with the usage', () => {
  const written = [];
  const original = process.stdout.write.bind(process.stdout);
  process.stdout.write = (s) => { written.push(String(s)); return true; };
  try {
    assert.equal(main(['--pomoc'], { map: fixtureMap }), 0);
  } finally {
    process.stdout.write = original;
  }
  assert.equal(written.join(''), `${USAGE}\n`);
  assert.match(USAGE, /--lista/);
  assert.match(USAGE, /--tylko/);
  assert.equal(main(['--bramka', 'nie-ma-takiej'], { map: fixtureMap }), 2);
  assert.equal(main(['--tylko', 'nieistniejacy-prefiks'], { map: fixtureMap }), 2);
  assert.equal(main(['--zle'], { map: fixtureMap }), 2);
  // An empty --tylko is a usage error (exit 2), not a run of every long gate.
  assert.equal(main(['--tylko', ''], { map: fixtureMap }), 2);
  assert.equal(main(['--tylko', ','], { map: fixtureMap }), 2);
});

test('repository: the real map has long gates for client and bridge, frontend-* gates are all quick, and --lista exits 0', () => {
  const map = loadMap(MAP_PATH);
  const names = selectLongGates(map, { prefiksy: ['client', 'bridge', 'frontend'] }).map((g) => g.nazwa);
  assert.ok(names.some((n) => n.startsWith('client-')), 'client group');
  assert.ok(names.some((n) => n.startsWith('bridge-')), 'bridge group');
  // D5-165: frontend-v2 gates are quick (szybka: true), except the one accepted long gate below (full name only).
  assert.deepEqual(longFrontendOutsideException(map), [], 'no long frontend group');
  assert.equal(map.bramki['frontend-v2-testy-node'].szybka, true, 'frontend node tests run in the quick gate');
  assert.equal(main(['--lista', '--tylko', 'client,bridge,frontend'], { map }), 0);
});

test('repository exception: only frontend-v2-harnesy-repin may be long; a negative control with another long frontend gate turns red', () => {
  const map = loadMap(MAP_PATH);
  assert.deepEqual(longFrontendOutsideException(map), []);
  // Negative control: a second long frontend-* gate (not the accepted one) must be reported.
  const mutant = structuredClone(map);
  mutant.bramki['frontend-v2-kontrola-dluga'] = { opis: 'k', szybka: false, polecenia: [['node', '-e', '0']] };
  assert.deepEqual(longFrontendOutsideException(mutant), ['frontend-v2-kontrola-dluga']);
  // Exception is by full name: a fixture with only the accepted gate long passes the check.
  const onlyAccepted = {
    bramki: {
      'frontend-v2-szybkie': { opis: 'f', szybka: true, polecenia: [['node', '-e', '0']] },
      'frontend-v2-harnesy-repin': { opis: 'f', szybka: false, polecenia: [['node', '-e', '0']] },
    },
  };
  assert.deepEqual(longFrontendOutsideException(onlyAccepted), []);
});
