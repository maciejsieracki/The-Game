'use strict';
// Repro: run on a checkout whose gra/src and gra/data match
// 9b1d15444b0a08234eacdf72dfbc4eab0abd854f, then run:
// node dyspozycje/autobot/runs/R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1/egypt-early-population-audit.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.resolve(__dirname, '../../../../');
const expectedCommit = '9b1d15444b0a08234eacdf72dfbc4eab0abd854f';
const childProcess = require('node:child_process');
const actualCommit = childProcess.execFileSync('git', ['rev-parse', 'HEAD'], {
  cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
}).trim();
const sourceMatchesPin = childProcess.spawnSync('git', ['diff', '--quiet', expectedCommit, '--', 'gra/src', 'gra/data'], {
  cwd: root, stdio: 'ignore',
}).status === 0;
assert.ok(sourceMatchesPin, `gra/src and gra/data must match pinned source ${expectedCommit}`);

const esbuild = require(path.join(root, 'gra/node_modules/esbuild'));
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'egypt-pop-growth-audit-'));
const entry = path.join(tempRoot, 'entry.ts');
const bundle = path.join(tempRoot, 'bundle.cjs');
fs.writeFileSync(entry, `
  export { computeGrowthPercentV85, populationGrowthCivEraBonus, buildRationParams }
    from ${JSON.stringify(path.join(root, 'gra/src/game/population-growth-v85'))};
`, 'utf8');
try {
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs',
    target: 'node18', outfile: bundle, logLevel: 'silent' });
  const M = require(bundle);
  const bonusTable = JSON.parse(fs.readFileSync(path.join(root, 'gra/data/population-growth-civ-bonuses.json'), 'utf8'));
  const society = JSON.parse(fs.readFileSync(path.join(root, 'gra/data/society-params.json'), 'utf8'));
  let checks = 0;
  for (const [civ, values] of Object.entries(bonusTable.civilizations)) {
    assert.equal(values.length, 3, `${civ}: must cover Stone/Bronze/Iron`);
    for (let era = 1; era <= 3; era++) {
      assert.equal(M.populationGrowthCivEraBonus(civ, era), values[era - 1], `${civ} era ${era}`);
      checks++;
    }
  }
  assert.equal(checks, 45, '15 civilizations × 3 eras');

  const rationParams = M.buildRationParams(society, 'normal');
  const input = civKey => ({ population: 3, poziomRacji: 4, zdrowie: 20,
    szczescieNetto: 10, wealthPoziom: 1,
    spichlerzState: { ceramikaActive: false, solActive: false,
      maSpichlerzPop: false, maSpichlerzIIPop: false },
    civKey, ownerEra: 1, isHumanOwner: false, difficulty: 'normal', rationParams });
  const controlled = [];
  const humanVsEgypt = [];
  for (let era = 1; era <= 3; era++) {
    const egypt = M.computeGrowthPercentV85({ ...input('egipt'), ownerEra: era });
    const greece = M.computeGrowthPercentV85({ ...input('grecy'), ownerEra: era });
    assert.equal(egypt.total - greece.total, 1, `Egypt vs Greece era ${era}: +1 p.p.`);
    controlled.push({ era, egypt: egypt.total, greece: greece.total, delta: egypt.total - greece.total });

    for (const difficulty of ['easy', 'normal', 'hard']) {
      const egyptAi = M.computeGrowthPercentV85({ ...input('egipt'), ownerEra: era,
        isHumanOwner: false, difficulty });
      const romeHuman = M.computeGrowthPercentV85({ ...input('rzymianie'), ownerEra: era,
        isHumanOwner: true, difficulty });
      const delta = egyptAi.total - romeHuman.total;
      const expected = difficulty === 'easy' ? -1 : difficulty === 'normal' ? 0 : 1;
      assert.equal(delta, expected, `Egypt AI vs Roman human era ${era}, difficulty ${difficulty}`);
      humanVsEgypt.push({ era, difficulty, egyptAi: egyptAi.total, romeHuman: romeHuman.total, delta });
    }
  }
  console.log(JSON.stringify({ checkout: actualCommit, sourcePin: expectedCommit, checks, controlled, humanVsEgypt }, null, 2));
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
