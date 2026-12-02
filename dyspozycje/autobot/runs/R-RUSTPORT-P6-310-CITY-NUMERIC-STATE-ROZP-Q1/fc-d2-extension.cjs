'use strict';

const { readFileSync } = require('node:fs');

// argv[2] is the checkout, argv[3] the published Operator probe and argv[4]
// the published Evaluator's fog/legacy additions. No source file is modified.
const probe = readFileSync(process.argv[3], 'utf8');
const evaluatorFog = readFileSync(process.argv[4], 'utf8');
const extension = String.raw`
const nearThreshold = Object.assign(found(), { kultura: cp.progZasieg1 - 1, kulturaSkumulowana: 777 });
const unroundedTick = accrue(nearThreshold, unrest);
assert.equal(unroundedTick.total, 99.9);
function saveAndReadCity(entry) {
  const json = save.serializeGame({ ...snapshot([entry]), units: [], seed: map.seed, tura: 5 });
  const decoded = save.deserializeGame(json);
  return { wire: JSON.parse(json).cities[0], loaded: restore(decoded, cityApi.ensureCitySaveDefaults, 'auto')[0] };
}
const trueBeforeRefresh = saveAndReadCity(nearThreshold);
const roundedBeforeRefresh = saveAndReadCity({ ...nearThreshold, kultura: Math.round(nearThreshold.kultura) });
assert.equal(trueBeforeRefresh.wire.kultura, 99.9);
assert.equal(roundedBeforeRefresh.wire.kultura, 100);
const exactSight = inspect(trueBeforeRefresh.loaded);
const earlySight = inspect(roundedBeforeRefresh.loaded);
assert.equal(exactSight.alias, earlySight.alias);
assert.equal(exactSight.boundaryHex, false);
assert.equal(earlySight.boundaryHex, true);
assert.deepEqual([exactSight.rings, earlySight.rings], [0, 1]);
assert.equal(exactSight.ownsBoundaryHex, false);
assert.equal(earlySight.ownsBoundaryHex, false);
log('fc-round-early-visibility', { exact: exactSight, roundAtSnapshot: earlySight });

const authorForeignCity = JSON.parse(oldJson);
authorForeignCity.cities[0].ownerId = 1;
authorForeignCity.cities[0].maMur = false;
authorForeignCity.cities[0].garnizon = 0;
const foreignSave = save.deserializeGame(JSON.stringify(authorForeignCity));
const restoredForeign = restore(foreignSave, cityApi.ensureCitySaveDefaults, 'auto')[0];
const offeredPopulation = restoredForeign.population;
assert.equal(offeredPopulation, 3.5);
postBattle.applyCityCaptureAfterBattle(restoredForeign, [], 0, [], '', {});
assert.equal(restoredForeign.population, 2.5);
assert.equal(restoredForeign.ownerId, 0);
const captured = saveAndReadCity(restoredForeign);
assert.equal(captured.wire.population, 2.5);
assert.equal(captured.loaded.population, 2.5);
log('fc-legacy-fractional-capture', { input: offeredPopulation, after: restoredForeign.population,
  owner: restoredForeign.ownerId, saved: captured.wire.population, loaded: captured.loaded.population });
console.log('D2 FINAL CONTROL EXTENSION PASS');
`;

new Function('require', 'process', `${probe}\n${evaluatorFog}\n${extension}`)(require, process);
