// i18n-dto-text-fields.test.mjs — guard for the K1/L1 tool (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224, round 2).
// Checks: (1) class f is assigned by reachability from src/main.ts, not by hand; (2) a mutated main.ts (an added import
// of an unconnected panel) moves the field from f to e; (3) an entry for a missing field ends with an error (exit 1),
// so that entries cannot rot silently; (4) an entry with class f is rejected.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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

test('base: class f comes from reachability; unconnected panel (stockResourceLabels) = f', () => {
  const tsv = join(dir, 'base.tsv');
  const r = run(['--tsv', tsv]);
  assert.equal(r.status, 0, `tool exit ${r.status}: ${r.stderr}`);
  const rows = rowsOf(tsv);
  assert.equal(rowOf(rows, 'StaticCatalogLabelsDto', 'stockResourceLabels')[5], 'f');
  assert.equal(rowOf(rows, 'CivDefDto', 'Cywilizacja')[5], 'd');
  assert.equal(rowOf(rows, 'HexYieldLineDto', 'key')[5], 'b');
});

test('mutation: an added import of an unconnected panel in main.ts moves the class from f to e', () => {
  const copy = join(dir, 'copy');
  mkdirSync(join(copy, 'tools'), { recursive: true });
  cpSync(join(V2, 'src'), join(copy, 'src'), { recursive: true });
  cpSync(join(V2, 'tsconfig.json'), join(copy, 'tsconfig.json'));
  cpSync(join(V2, 'tools/i18n-dto-text-fields.klasy.json'), join(copy, 'tools/i18n-dto-text-fields.klasy.json'));
  symlinkSync(join(V2, 'node_modules'), join(copy, 'node_modules'));
  appendFileSync(join(copy, 'src/main.ts'), "\nimport './ui/empireDetailPanel';\n");
  const tsv = join(dir, 'mutant.tsv');
  const r = run(['--root', copy, '--tsv', tsv]);
  assert.equal(r.status, 0, `tool exit ${r.status}: ${r.stderr}`);
  assert.equal(rowOf(rowsOf(tsv), 'StaticCatalogLabelsDto', 'stockResourceLabels')[5], 'e');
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

test('excluded scope: the count of reads outside the Dto inventory is pinned (96, round 5 objection 1)', () => {
  const r = run(['--tsv', join(dir, 'zakres.tsv')]);
  assert.equal(r.status, 0, `tool exit ${r.status}: ${r.stderr}`);
  assert.match(r.stderr, /poza inwentarzem \(zakres wykluczony[^\n]*\): 96\n/);
});
