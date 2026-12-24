// i18n-dto-text-fields.test.mjs — guard for the K1/L1 tool (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224, round 2).
// Checks: (1) class f is assigned by reachability from src/main.ts, not by hand; (2) importing a panel from main.ts
// moves its field from f to e; (3) an entry for a missing field ends with an error (exit 1),
// so that entries cannot rot silently; (4) an entry with class f is rejected.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const V2 = resolve(fileURLToPath(new URL('../', import.meta.url)));
const TOOL = join(V2, 'tools/i18n-dto-text-fields.mjs');
const dir = mkdtempSync(join(tmpdir(), 'd5-reach-test-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));

const run = (args) => spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8', cwd: V2 });
const rowsOf = (tsv) => readFileSync(tsv, 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t'));
const rowOf = (rows, dto, pole) => {
  const hit = rows.find((r) => r[0] === dto && r[1] === pole);
  assert.ok(hit, `brak wiersza ${dto}.${pole}`);
  return hit;
};

// Fixed main.ts variants on a copy, without class files: the result does not depend on which panels the game mounts today.
const copy = join(dir, 'copy');
const classOf = (main, name) => {
  writeFileSync(join(copy, 'src/main.ts'), main);
  const none = join(dir, 'none.json');
  writeFileSync(none, JSON.stringify({ wpisy: [] }));
  const tsv = join(dir, `${name}.tsv`);
  const r = run(['--root', copy, '--klasy', none, '--spoza', none, '--tsv', tsv]);
  assert.equal(r.status, 0, `tool exit ${r.status}: ${r.stderr}`);
  return rowOf(rowsOf(tsv), 'StaticCatalogLabelsDto', 'stockResourceLabels')[5];
};
test.before(() => {
  mkdirSync(join(copy, 'tools'), { recursive: true });
  cpSync(join(V2, 'src'), join(copy, 'src'), { recursive: true });
  cpSync(join(V2, 'tsconfig.json'), join(copy, 'tsconfig.json'));
  symlinkSync(join(V2, 'node_modules'), join(copy, 'node_modules'));
});

test('real tree: the class files are consistent with the source (no stale entry)', () => {
  const tsv = join(dir, 'base.tsv');
  const r = run(['--tsv', tsv]);
  assert.equal(r.status, 0, `tool exit ${r.status}: ${r.stderr}`);
  const rows = rowsOf(tsv);
  assert.equal(rowOf(rows, 'CivDefDto', 'Cywilizacja')[5], 'd');
  assert.equal(rowOf(rows, 'HexYieldLineDto', 'key')[5], 'b');
  // Fields outside the inventory are reported, not pinned: any new panel changes the number.
  assert.match(r.stderr, /poza inwentarzem \(zakres wykluczony[^\n]*\): \d+\n/);
});

test('reachability: a panel not imported from main.ts gives class f, an imported one gives e', () => {
  assert.equal(classOf('export {};\n', 'off'), 'f');
  assert.equal(classOf("import './ui/empireDetailPanel';\n", 'on'), 'e');
});

test('an entry for a field missing from the inventory ends with an error (exit 1)', () => {
  const klasy = join(dir, 'stale.json');
  writeFileSync(klasy, JSON.stringify({ wpisy: [{ dto: 'NieMaTakiegoDto', pole: 'x', klasa: 'd', dowod: 'test' }] }));
  const r = run(['--klasy', klasy, '--tsv', join(dir, 'stale-out.tsv')]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /stale entry/);
});

test('an entry with class f is rejected (the tool assigns f)', () => {
  const klasy = join(dir, 'f.json');
  writeFileSync(klasy, JSON.stringify({ wpisy: [{ dto: 'CivDefDto', pole: 'Cywilizacja', klasa: 'f', dowod: 'test' }] }));
  const r = run(['--klasy', klasy, '--tsv', join(dir, 'f-out.tsv')]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not one of a-e/);
});
