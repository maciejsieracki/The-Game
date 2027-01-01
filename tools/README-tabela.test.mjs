// Tests that the table "job CI -> bramki lokalne" in tools/README.md matches
// tools/bramki-przed-push.map.json and the real .github/workflows files.
// Run: node --test tools/README-tabela.test.mjs
// Messages in this file are ASCII on purpose (code-language lint).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABLE_HEADING = '## Tabela: job CI -> bramki lokalne';

// Reads the rows of the table under TABLE_HEADING. Each row becomes
// { workflow, gates (sorted array), divergences (number), tylkoCI (boolean) }.
export function parseTable(readme) {
  const lines = readme.split('\n');
  const start = lines.findIndex((line) => line.startsWith(TABLE_HEADING));
  if (start < 0) throw new Error(`README has no section "${TABLE_HEADING}"`);
  const rows = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.startsWith('## ')) break;
    if (!line.startsWith('| `')) continue;
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (cells.length !== 4) throw new Error(`README table row has ${cells.length} cells, expected 4: ${line}`);
    const [workflowCell, gatesCell, divergenceCell, tylkoCell] = cells;
    const workflow = workflowCell.replace(/`/g, '');
    const gates = [...gatesCell.matchAll(/`([^`]+)`/g)].map((m) => m[1]).sort();
    const divergences = Number(divergenceCell);
    if (!Number.isInteger(divergences)) throw new Error(`README divergence count is not a number for ${workflow}: ${divergenceCell}`);
    if (!/^(tak|nie)\b/.test(tylkoCell)) throw new Error(`README "tylko CI" cell for ${workflow} must start with tak or nie: ${tylkoCell}`);
    rows.push({ workflow, gates, divergences, tylkoCI: tylkoCell.startsWith('tak') });
  }
  return rows;
}

// Builds the expected rows from the map; workflowFiles is the list of real workflow file names.
export function expectedFromMap(map, workflowFiles) {
  return workflowFiles.map((workflow) => {
    const entry = map.workflowy?.[workflow];
    if (!entry) return { workflow, missingMapEntry: true };
    return {
      workflow,
      gates: [...(entry.lokalne ?? [])].sort(),
      divergences: (entry.rozbieznosci ?? []).length,
      tylkoCI: typeof entry.tylkoCI === 'string' && entry.tylkoCI.length > 0,
    };
  });
}

// Returns a list of human-readable mismatches; an empty list means the table is consistent.
export function compareTable(rows, expected) {
  const problems = [];
  const byName = new Map(rows.map((row) => [row.workflow, row]));
  const expectedNames = new Set(expected.map((e) => e.workflow));
  for (const exp of expected) {
    if (exp.missingMapEntry) {
      problems.push(`${exp.workflow}: workflow file has no entry in the map (workflowy)`);
      continue;
    }
    const row = byName.get(exp.workflow);
    if (!row) {
      problems.push(`${exp.workflow}: no row in the README table`);
      continue;
    }
    if (row.gates.join(',') !== exp.gates.join(',')) {
      problems.push(`${exp.workflow}: gates in README [${row.gates.join(', ')}] differ from map [${exp.gates.join(', ')}]`);
    }
    if (row.divergences !== exp.divergences) {
      problems.push(`${exp.workflow}: divergences in README ${row.divergences}, map ${exp.divergences}`);
    }
    if (row.tylkoCI !== exp.tylkoCI) {
      problems.push(`${exp.workflow}: "tylko CI" in README ${row.tylkoCI}, map ${exp.tylkoCI}`);
    }
  }
  for (const row of rows) {
    if (!expectedNames.has(row.workflow)) problems.push(`${row.workflow}: README row without a workflow file`);
  }
  return problems;
}

function readReal() {
  const readme = readFileSync(path.join(REPO_ROOT, 'tools', 'README.md'), 'utf8');
  const map = JSON.parse(readFileSync(path.join(REPO_ROOT, 'tools', 'bramki-przed-push.map.json'), 'utf8'));
  const workflowFiles = readdirSync(path.join(REPO_ROOT, '.github', 'workflows'))
    .filter((name) => name.endsWith('.yml'))
    .sort();
  return { readme, map, workflowFiles };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('README table matches the map and the workflow files', () => {
  const { readme, map, workflowFiles } = readReal();
  const problems = compareTable(parseTable(readme), expectedFromMap(map, workflowFiles));
  assert.deepEqual(problems, []);
});

test('negative control: a new local gate in the map without a README row fails', () => {
  const { readme, map, workflowFiles } = readReal();
  const mutated = clone(map);
  mutated.workflowy['msrv.yml'].lokalne.push('nowa-bramka-testowa');
  const problems = compareTable(parseTable(readme), expectedFromMap(mutated, workflowFiles));
  assert.ok(problems.some((p) => p.startsWith('msrv.yml: gates in README')), problems.join('\n'));
});

test('negative control: a changed divergence count in the map fails', () => {
  const { readme, map, workflowFiles } = readReal();
  const mutated = clone(map);
  mutated.workflowy['tauri-gpu3d.yml'].rozbieznosci.push({ wzorzec: 'x', powod: 'y' });
  const problems = compareTable(parseTable(readme), expectedFromMap(mutated, workflowFiles));
  assert.ok(problems.some((p) => p.startsWith('tauri-gpu3d.yml: divergences')), problems.join('\n'));
});

test('negative control: a removed "tylko CI" text in the map fails', () => {
  const { readme, map, workflowFiles } = readReal();
  const mutated = clone(map);
  delete mutated.workflowy['msrv.yml'].tylkoCI;
  const problems = compareTable(parseTable(readme), expectedFromMap(mutated, workflowFiles));
  assert.ok(problems.some((p) => p.startsWith('msrv.yml: "tylko CI"')), problems.join('\n'));
});

test('negative control: a removed README row fails', () => {
  const { readme, map, workflowFiles } = readReal();
  const rows = parseTable(readme).filter((row) => row.workflow !== 'actionlint.yml');
  const problems = compareTable(rows, expectedFromMap(map, workflowFiles));
  assert.deepEqual(problems, ['actionlint.yml: no row in the README table']);
});

test('negative control: a workflow file without a map entry fails', () => {
  const { readme, map, workflowFiles } = readReal();
  const mutated = clone(map);
  delete mutated.workflowy['cargo-locked.yml'];
  const problems = compareTable(parseTable(readme), expectedFromMap(mutated, workflowFiles));
  assert.ok(problems.some((p) => p.startsWith('cargo-locked.yml: workflow file has no entry')), problems.join('\n'));
});

test('parser rejects a README without the table section', () => {
  assert.throws(() => parseTable('# no table here\n'), /has no section/);
});
