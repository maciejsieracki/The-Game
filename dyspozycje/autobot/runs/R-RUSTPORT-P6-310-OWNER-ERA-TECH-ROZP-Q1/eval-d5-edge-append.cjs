const edgeInitial = runtime();
edgeInitial.start({ ...startParams, epochId: 'braz' }, ai, aiCiv, structuredClone(inputCities), ['stela', 'mennica']);
assert.deepEqual(ownerFacts(edgeInitial).map(o => [o.start, o.current, o.technology.length]), [[2, 2, 12], [2, 2, 12]]);
assert.deepEqual(edgeInitial.advancePureResearchPrefix([[ai, ['Waluta']]], [], ai), [false, false]);
const edgeOriginalFacts = ownerFacts(edgeInitial);
assert.deepEqual(edgeOriginalFacts.map(o => [o.start, o.current, o.technology.includes('Waluta')]), [[2, 2, false], [2, 2, true]]);
const edgeBefore = runEconomy(edgeInitial, null);
assert.deepEqual(edgeBefore.map(row => [row.era, row.cost, row.goldAfter]), [[2, 36, 4], [2, 36, 3]]);
assert.ok(edgeBefore[1].grossMoney > edgeBefore[0].grossMoney);

const edgeWire = save.serializeGame(edgeInitial.snapshot());
const edgeRestored = runtime();
const edgeControl = edgeRestored.restore(save.deserializeGame(edgeWire));
const edgeAfter = runEconomy(edgeRestored, null);
assert.deepEqual(edgeControl, { cacheBeforeResearchCheck: [[ai, 2]], loadEraChanged: false });
assert.deepEqual(ownerFacts(edgeRestored), edgeOriginalFacts);
assert.deepEqual(edgeAfter, edgeBefore);

const excessiveAiEra = JSON.parse(edgeWire);
excessiveAiEra.meta.ownerEraByOwner = [[ai, 3]];
const excessiveEraWorld = runtime();
const excessiveEraControl = excessiveEraWorld.restore(save.deserializeGame(JSON.stringify(excessiveAiEra)));
assert.deepEqual(excessiveEraControl, { cacheBeforeResearchCheck: [[ai, 3]], loadEraChanged: true });
assert.deepEqual(ownerFacts(excessiveEraWorld), edgeOriginalFacts);
assert.deepEqual(runEconomy(excessiveEraWorld, null), edgeBefore);
log('evaluator-bronze-inverse-currency', {
  eraCreator: JSON.parse(edgeWire).meta.newGameParams.epochId, before: edgeBefore, after: edgeAfter,
  owners: edgeOriginalFacts.map(o => [o.owner, o.start, o.current, o.technology.length, o.technology.includes('Waluta')]),
  edgeControl, excessiveEraControl, afterExcessiveEra: runEconomy(excessiveEraWorld, null),
});
