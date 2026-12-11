/**
 * rear-penalty-explicit-six-units-test.cjs
 * R-WEB-DATA-REAR-PENALTY-SIX-UNITS-EXPLICIT-Q1 (decyzja Q105=A, 2026-12-07).
 *
 * Six units (Zwiadowca, Galera, Taran, Taran okuty, Katapulta, Wieża oblężnicza)
 * had "—" in "Kara obrony z tyłu (%)" in gra/data/units.json. combat.ts
 * (combatUnitFromDef) silently normalised that to the fallback 80. This test pins
 * the value 80 explicitly in the data and checks that the effective rear penalty
 * is unchanged (battle outcomes unchanged).
 *
 * Usage (from gra/):
 *   node tools/rear-penalty-explicit-six-units-test.cjs
 *
 * Checks:
 *   1. The six named units carry the explicit numeric value 80 in the rear field.
 *   2. Guard: none of the 75 units has a non-numeric value in that field.
 *   3. Mutation: on a COPY of units.json, turning one of the six back into "—"
 *      is detected by the guard (guard is not vacuous).
 *   4. Behaviour: flankRearDefensePenalty(combatUnitFromDef(row), 'rear') is 0.8
 *      for each of the six, both for the explicit row and for the old "—" row
 *      (same outcome before and after the data change).
 *   5. Comparison: a unit with an explicit rear value (30 and 80) keeps its value.
 *   6. Front position stays 0 for the six.
 */

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const GRA_DIR = path.resolve(__dirname, '..');
const UNITS_JSON = path.join(GRA_DIR, 'data', 'units.json');
const COMBAT_TS = path.join(GRA_DIR, 'src', 'game', 'combat.ts');
const ESBUILD_BIN = path.join(GRA_DIR, 'node_modules', '.bin', 'esbuild');
const FIELD = 'Kara obrony z tyłu (%)';
const SIX = ['Zwiadowca', 'Galera', 'Taran', 'Taran okuty', 'Katapulta', 'Wieża oblężnicza'];
const COMPARISON_UNITS = ['Wojownik', 'Rydwan'];

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

// Returns the names of units whose rear field is not a finite number.
function nonNumericRearUnits(units) {
  return units
    .filter((u) => typeof u[FIELD] !== 'number' || !Number.isFinite(u[FIELD]))
    .map((u) => u['Jednostka']);
}

const units = JSON.parse(fs.readFileSync(UNITS_JSON, 'utf8'));

check('units.json has 75 units', () => {
  assert.equal(units.length, 75);
});

check('the six named units carry explicit 80 in the rear field', () => {
  for (const name of SIX) {
    const row = units.find((u) => u['Jednostka'] === name);
    assert.ok(row, `unit not found: ${name}`);
    assert.equal(row[FIELD], 80, `${name}: expected explicit 80, got ${JSON.stringify(row[FIELD])}`);
  }
});

check('guard: no unit has a non-numeric rear field (75/75)', () => {
  assert.deepEqual(nonNumericRearUnits(units), []);
});

check('mutation: guard flags a copy where one of the six is "—"', () => {
  const mutated = JSON.parse(JSON.stringify(units));
  const row = mutated.find((u) => u['Jednostka'] === SIX[0]);
  row[FIELD] = '—';
  assert.deepEqual(nonNumericRearUnits(mutated), [SIX[0]]);
});

// --- behaviour through the real combat.ts -------------------------------------
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rear-six-'));
try {
  const bundlePath = path.join(tmpDir, 'combat-bundle.cjs');
  execFileSync(
    ESBUILD_BIN,
    [COMBAT_TS, '--bundle', '--platform=node', '--format=cjs', `--outfile=${bundlePath}`, '--log-level=error'],
    { cwd: GRA_DIR, stdio: 'pipe' },
  );
  const combat = require(bundlePath);

  check('rear penalty is 0.8 for each of the six, explicit row and old "—" row', () => {
    for (const name of SIX) {
      const explicit = units.find((u) => u['Jednostka'] === name);
      const legacy = { ...explicit, [FIELD]: '—' };
      const pExplicit = combat.flankRearDefensePenalty(
        combat.combatUnitFromDef(explicit, {}),
        'rear',
      );
      const pLegacy = combat.flankRearDefensePenalty(
        combat.combatUnitFromDef(legacy, {}),
        'rear',
      );
      assert.equal(pExplicit, 0.8, `${name} explicit`);
      assert.equal(pLegacy, pExplicit, `${name}: outcome changed vs legacy "—" row`);
    }
  });

  check('mutation: a copy with one of the six set to 50 changes the effective penalty (test is not vacuous)', () => {
    const row = units.find((u) => u['Jednostka'] === SIX[0]);
    const mutated = { ...row, [FIELD]: 50 };
    assert.notEqual(
      combat.flankRearDefensePenalty(combat.combatUnitFromDef(mutated, {}), 'rear'),
      0.8,
    );
  });

  check('comparison units keep their explicit rear value (no change in behaviour)', () => {
    for (const name of COMPARISON_UNITS) {
      const row = units.find((u) => u['Jednostka'] === name);
      if (!row) continue; // name absent in this roster: skip, guard above still covers all 75
      const expected = row[FIELD] / 100;
      assert.equal(
        combat.flankRearDefensePenalty(combat.combatUnitFromDef(row, {}), 'rear'),
        expected,
        `${name}: rear penalty changed`,
      );
    }
    const withThirty = units.find((u) => u[FIELD] === 30);
    assert.ok(withThirty, 'no unit with explicit 30 found');
    assert.equal(
      combat.flankRearDefensePenalty(combat.combatUnitFromDef(withThirty, {}), 'rear'),
      0.3,
    );
  });

  check('front position stays 0 for the six (no change in front attacks)', () => {
    for (const name of SIX) {
      const row = units.find((u) => u['Jednostka'] === name);
      assert.equal(combat.flankRearDefensePenalty(combat.combatUnitFromDef(row, {}), 'front'), 0);
    }
  });
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log(`\nrear-penalty-explicit-six-units-test: ${passed} passed, 0 failed`);
