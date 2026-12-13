'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
const OUT = path.join(os.tmpdir(), `battle-length-hp-${process.pid}.cjs`);

async function main() {
  await esbuild.build({
    stdin: {
      contents: `export { battleLengthMultiplier } from ${JSON.stringify(path.join(GRA, 'src/game/battle-length.ts'))};\nexport { effectiveMaxHp } from ${JSON.stringify(path.join(GRA, 'src/game/unit-card-stats.ts'))};`,
      resolveDir: GRA,
      sourcefile: 'battle-length-hp-contract-entry.ts',
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: OUT,
    logLevel: 'silent',
  });

  try {
    const { battleLengthMultiplier, effectiveMaxHp } = require(OUT);
    assert.equal(battleLengthMultiplier('krotka'), 1);
    assert.equal(battleLengthMultiplier('normalna'), 2);
    assert.equal(battleLengthMultiplier('dluga'), 4);
    assert.equal(battleLengthMultiplier(undefined), 1, 'legacy saves without the option keep ×1');
    assert.equal(battleLengthMultiplier('unknown'), 1, 'invalid values fail closed to ×1');

    const results = [1, 2, 4].map(mult => effectiveMaxHp(22, 0.1, 0.2, mult));
    assert.deepEqual(results, [28.6, 57.2, 114.4], 'campaign HP multiplier is applied once before retained percentage bonuses');

    const main = fs.readFileSync(path.join(GRA, 'src/main.ts'), 'utf8');
    const mainCard = fs.readFileSync(path.join(GRA, 'src/ui/newGameFlow.ts'), 'utf8');
    const mapBattle = fs.readFileSync(path.join(GRA, 'src/battle/mapFieldBattle.ts'), 'utf8');
    const ai = fs.readFileSync(path.join(GRA, 'src/game/ai.ts'), 'utf8');
    assert.match(main, /function unitHealth\(def: any\): number \{\s*return normFieldVal\(def\['health'\], 30\);/,
      'raw unitHealth stays unscaled');
    assert.match(main, /function effectiveRuntimeUnitMaxHp[\s\S]{0,300}activeBattleHpMultiplier\(\)/,
      'the canonical runtime max-HP resolver applies campaign pace once');
    assert.match(main, /__canonicalEffectiveMaxHp: maxHp,[\s\S]{0,100}__canonicalCurrentHp: hp,/,
      'manual battle receives canonical max and current HP');
    assert.match(main, /def: \{ \.\.\.unitDefFor\(m\), health: effectiveRuntimeUnitMaxHp\(m\) \}/,
      'virtual militia auto-loss thresholds use the same effective max HP');
    assert.match(mapBattle, /maxHpForRuntime\?\.\(u\)[\s\S]{0,120}u\.hp == null \? maxHp/,
      'map pre-battle shows effective maximum and preserves current wounds');
    assert.match(ai, /const runtimeMax = Number\(unit\.hpMax\);[\s\S]{0,160}return runtimeMax;/,
      'AI prefers synchronized effective runtime maximum HP');
    assert.match(mainCard, /battleLengthPace: 'normalna'/,
      'new games default to Normalna ×2 as approved');
    assert.match(mainCard, /Skaluje maksymalne PŻ obu stron\.[\s\S]*procentowego tempa leczenia; liczba leczonych HP\/turę rośnie proporcjonalnie do maksymalnego PŻ\./,
      'visible copy distinguishes unchanged healing percentage from proportionally larger absolute HP');
    console.log('PASS battle-length-hp-contract-test (matrix 1/2/4, legacy fallback, source-flow guards)');
  } finally {
    try { fs.unlinkSync(OUT); } catch (_) { /* best effort */ }
  }
}

main().catch(error => {
  console.error(`FAIL battle-length-hp-contract-test: ${error.message}`);
  process.exitCode = 1;
});
