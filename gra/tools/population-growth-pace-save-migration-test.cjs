'use strict';

/** v3 legacy pace migration plus real serialize/deserialize re-save roundtrip. */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA_ROOT = path.resolve(__dirname, '..');
const ENTRY = path.resolve(__dirname, '.population-growth-pace-save-migration-entry.ts');
const BUNDLE = path.resolve(__dirname, '.population-growth-pace-save-migration-bundle.cjs');
fs.writeFileSync(ENTRY, `
export { serializeGame, deserializeGame } from '../src/game/save';
export { resolvePopulationGrowthPaceFromSave } from '../src/game/population-growth-tempo';
`, 'utf8');
esbuild.buildSync({
  entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs',
  target: 'node18', outfile: BUNDLE, absWorkingDir: GRA_ROOT, logLevel: 'silent',
});
const { serializeGame, deserializeGame, resolvePopulationGrowthPaceFromSave } = require(BUNDLE);
fs.unlinkSync(ENTRY);
fs.unlinkSync(BUNDLE);

let passed = 0;
let failed = 0;
function ok(cond, label) {
  if (cond) passed++;
  else { failed++; console.error('FAIL:', label); }
}

const legacy = {
  wersja: 3,
  tura: 24,
  units: [{ id: 'legacy-unit', ownerId: 0 }],
  cities: [{ id: 'legacy-city', ownerId: 0, population: 4 }],
  exploredByHuman: [[0, ['0,0']]],
  gracze: [[0, {
    skarbiec: 50, nauka: 20, era: 1, zbadane: [], badana: null, researchQueue: [],
    tempoGry: 'standardowa', buildingCostPace: 'niski', kosztJednostekPace: 'niski',
    wzrostLudnosciPace: 'wysoki', ruchSwiataPace: 'krotki',
  }]],
  humanOwnerIds: [0],
  activeHumanOwnerId: 0,
  meta: { newGameParams: { advanced: { wzrostLudnosciPace: 'wysoki' } } },
};

const oldLoaded = deserializeGame(JSON.stringify(legacy));
ok(oldLoaded.wzrostLudnosciPaceV85 === undefined, 'old v3 save stays unmarked after deserialize');
const migratedPace = resolvePopulationGrowthPaceFromSave(oldLoaded.wzrostLudnosciPaceV85);
ok(migratedPace === 'normalny', 'legacy save migrates to 100% despite stored old pace=wysoki');

const resavedJson = serializeGame({ ...oldLoaded, wzrostLudnosciPaceV85: migratedPace });
const resaved = deserializeGame(resavedJson);
ok(resaved.wzrostLudnosciPaceV85 === 'normalny', 're-save writes explicit normalny V85 marker');
ok(resolvePopulationGrowthPaceFromSave(resaved.wzrostLudnosciPaceV85) === 'normalny',
  'reloaded migrated save continues at 100%');

const newSave = deserializeGame(serializeGame({
  ...legacy,
  wzrostLudnosciPaceV85: 'wolny',
}));
ok(newSave.wzrostLudnosciPaceV85 === 'wolny', 'new save retains explicit selected pace');
ok(resolvePopulationGrowthPaceFromSave(newSave.wzrostLudnosciPaceV85) === 'wolny',
  'reloaded new save applies selected pace');

const main = fs.readFileSync(path.resolve(GRA_ROOT, 'src/main.ts'), 'utf8');
ok(/gamePopulationGrowthPace\s*=\s*resolvePopulationGrowthPaceFromSave\(saved\.wzrostLudnosciPaceV85\)/.test(main),
  'real restore path resolves marker before game resumes');
ok(/wzrostLudnosciPaceV85:\s*gamePopulationGrowthPace/.test(main),
  'real save snapshot writes resolved global pace');
ok(/getWzrostLudnosciPace:\s*\(\)\s*=>\s*gamePopulationGrowthPace/.test(main),
  'city panel reads the same global pace as the save and turn engine');
ok(/growthPace:\s*gamePopulationGrowthPace/.test(main),
  'active V85 city growth reads the same global pace');

console.log(`population-growth-pace-save-migration-test: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
