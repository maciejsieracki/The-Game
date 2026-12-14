'use strict';

// Source-extracted production-function test. All save objects and battle results below are synthetic fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const GRA = path.resolve(__dirname, '..');
const OUT = path.join(require('node:os').tmpdir(), `battle-length-save-load-${process.pid}.cjs`);
const esbuild = require(path.join(GRA, 'node_modules', 'esbuild'));
const ts = require(path.join(GRA, 'node_modules', 'typescript'));

function findFunction(sourceFile, name) {
  let found;
  const visit = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) found = node;
    if (!found) ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  assert.ok(found, `production function ${name} exists in main.ts`);
  return found;
}

function actualFunction(source, name) {
  const file = ts.createSourceFile('main.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  return ts.transpileModule(findFunction(file, name).getText(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
}

async function main() {
  const mainPath = path.join(GRA, 'src', 'main.ts');
  const main = fs.readFileSync(mainPath, 'utf8');
  const ng = fs.readFileSync(path.join(GRA, 'src', 'ui', 'newGameFlow.ts'), 'utf8');

  await esbuild.build({
    stdin: {
      contents: `export { battleLengthMultiplier } from ${JSON.stringify(path.join(GRA, 'src/game/battle-length.ts'))};\nexport { effectiveMaxHp } from ${JSON.stringify(path.join(GRA, 'src/game/unit-card-stats.ts'))};`,
      resolveDir: GRA,
      sourcefile: 'battle-length-save-load-entry.ts',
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
    const fallbackGlobals = {
      DEFAULT_WORLD_DENSITY: { resources: 'medium', rivers: 'medium' },
      HUMAN_OWNER_PRIMARY: 0,
      mapQualityTierFromSave: () => 'medium',
      bundledMapQualityPreset: () => ({ renderQuality: 'medium', mapDetailQuality: 'medium' }),
      defaultMiastaPanstwaFromMapLabel: () => 6,
      defaultCivTypesFromMapLabel: () => 4,
      qualityTierToLabel: (value) => String(value),
      defaultLandFractionPercentForTyp: () => 30,
    };
    const context = vm.createContext({ ...fallbackGlobals, battleLengthMultiplier, effectiveMaxHp, Math, Number });
    for (const name of [
      'newGameParamsForLoad', 'unitHealth', 'activeBattleHpMultiplier',
      'effectiveRuntimeUnitMaxHp', 'syncRuntimeUnitHpState', 'syncAllRuntimeUnitHpState',
    ]) {
      vm.runInContext(actualFunction(main, name) + `\n;globalThis.__fn_${name} = ${name};`, context);
    }

    context.normFieldVal = (v, fallback) => Number.isFinite(Number(v)) ? Number(v) : fallback;
    context.unitDefFor = () => ({ health: 30 });
    context.unitParametryBonusFrac = () => 0;
    context.veteranCombatBonusFrac = () => 0;
    const loadParams = context.__fn_newGameParamsForLoad;
    const syncAll = context.__fn_syncAllRuntimeUnitHpState;

    // Exercise the production snapshot metadata shape with synthetic fixture data.
    assert.match(main, /newGameParams: _lastNewGameParams\s*\?\s*\{\s*\.\.\._lastNewGameParams,\s*seed: _gameSeed\s*\}\s*:\s*undefined/,
      'production save snapshot persists new-game params');
    assert.match(main, /_menuAdvanced = params\.advanced \? \{ \.\.\.params\.advanced \} : undefined/,
      'load replay does not silently inject the new-game default into old saves');
    assert.match(main, /for \(const u of saved\.units\) units\.push\(u\);[\s\S]{0,1200}syncAllRuntimeUnitHpState\(\)/,
      'production load path restores and re-synchronizes runtime units');
    assert.match(main, /function syncUnitsRender\([\s\S]*?syncAllRuntimeUnitHpState\(\)/,
      'map render path synchronizes HP after manual/automatic battle return');
    assert.match(main, /function finishIncomingBattleUi\(\): void \{\s*syncUnitsRender\(\);/,
      'manual battle completion enters the shared HP synchronization path');
    assert.match(main, /function applyMapBattleOutcome\([\s\S]{0,30000}syncUnitsRender\(\);/,
      'automatic map battle completion enters the shared HP synchronization path');
    assert.match(ng, /Skaluje maksymalne PŻ obu stron\.[\s\S]*procentowego tempa leczenia; liczba leczonych HP\/turę rośnie proporcjonalnie do maksymalnego PŻ\./,
      'visible advanced-option copy accurately states the healing-rate relationship');

    function restoreFixture(saved) {
      const params = loadParams(saved);
      context._menuAdvanced = params?.advanced ? { ...params.advanced } : undefined;
      context.units = saved.units.map((unit) => ({ ...unit }));
      syncAll();
      return { params, units: context.units };
    }

    // Legacy fixture represents an old save without the option (even if it carries a stale ×4 cache).
    const legacy = restoreFixture({
      seed: 9,
      units: [{ id: 'legacy', typeId: 'Wojownik', hp: 48, hpMax: 120 }],
      meta: { loadMapSize: 'Standardowy' },
    });
    assert.equal(battleLengthMultiplier(legacy.params?.advanced?.battleLengthPace), 1);
    assert.equal(legacy.units[0].hpMax, 30, 'legacy missing option restores at ×1');
    assert.equal(legacy.units[0].hp, 30, 'legacy stale max is clamped, not healed');

    for (const [pace, multiplier] of [['normalna', 2], ['dluga', 4]]) {
      const params = { civId: 'grecy', seed: 11, advanced: { battleLengthPace: pace } };
      const syntheticSnapshot = JSON.parse(JSON.stringify({
        seed: 11,
        units: [{ id: pace, typeId: 'Wojownik', hp: 19, hpMax: 30 * multiplier }],
        meta: { newGameParams: { ...params, seed: 11 } },
      }));
      const restored = restoreFixture(syntheticSnapshot);
      assert.equal(restored.params.advanced.battleLengthPace, pace, `${pace} survives save/load replay`);
      assert.equal(restored.units[0].hpMax, 30 * multiplier, `${pace} max is not multiplied twice`);
      assert.equal(restored.units[0].hp, 19, `${pace} preserves wounded absolute HP on load`);

      // Synthetic post-battle result: call the production sync function used by the shared render path.
      const returned = { id: 'post-battle', typeId: 'Wojownik', hp: 30 * multiplier + 7, hpMax: 30 * multiplier };
      context.units = [returned];
      syncAll();
      assert.equal(returned.hpMax, 30 * multiplier, `${pace} post-battle cache remains single-scaled`);
      assert.equal(returned.hp, 30 * multiplier, `${pace} out-of-range battle HP clamps to max`);
      const woundedReturn = { id: 'wounded-return', typeId: 'Wojownik', hp: 17, hpMax: 30 * multiplier };
      context.units = [woundedReturn];
      syncAll();
      assert.equal(woundedReturn.hp, 17, `${pace} post-battle wounded HP is not refilled`);
    }

    console.log('PASS battle-length-save-load-test (source-extracted production load/HP sync; synthetic save and post-battle fixtures; legacy ×1; ×2/×4 no double scale; wounded/clamped HP)');
  } finally {
    try { fs.unlinkSync(OUT); } catch (_) { /* best effort */ }
  }
}

main().catch((error) => {
  console.error(`FAIL battle-length-save-load-test: ${error.message}`);
  process.exitCode = 1;
});
