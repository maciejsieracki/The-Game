const inputEdge = makePair();
inputEdge.push(foundAt(7, inputEdge));
const hydratedEdgeFields = [
  { ownerId: 0, poziomRacji: 2, podzialPracy: { procentBudynki: 60 },
    okolicaFocus: 'zywnosc', budowaFocus: 'zrownowazone', budowaTryb: 'reczny' },
  { ownerId: 0, poziomRacji: 4.5, podzialPracy: { procentBudynki: 100 },
    okolicaFocus: 'produkcja', budowaFocus: 'produkcja', budowaTryb: 'priorytet' },
  { ownerId: 1, poziomRacji: 3, podzialPracy: { procentBudynki: 70 },
    okolicaFocus: 'zywnosc', budowaFocus: 'zrownowazone', budowaTryb: 'reczny' },
];
for (const [i, city] of inputEdge.entries()) {
  Object.assign(city, { okolicaTryb: 'auto', budowaPriorytetTypow: ['produkcja'], budowaLista: ['stela'] }, hydratedEdgeFields[i]);
  for (const flag of ['poziomRacjiOverride', 'podzialPracyOverride', 'okolicaFocusOverride', 'budowaFocusOverride']) delete city[flag];
}
const edgeWire = save.serializeGame({
  ...snapshot(inputEdge, ...names.map(() => new Map())),
  units: [], seed: 1, tura: 5,
});
const edge = restore(save.deserializeGame(edgeWire), ...Object.values(helpers));
assert.deepEqual([...edge.ownerDefaultPoziomRacji], [[0, 2], [1, 3]]);
assert.deepEqual([...edge.ownerDefaultPodzialPracy].map(([owner, value]) => [owner, value.procentBudynki]), [[0, 60], [1, 70]]);
const edgeFlags = edge.cities.map(c => [
  c.poziomRacjiOverride, c.podzialPracyOverride, c.okolicaFocusOverride, c.budowaFocusOverride,
]);
assert.deepEqual(edgeFlags, [[false, false, false, false], [true, true, true, true], [false, false, false, false]]);
const buildBefore = edge.cities.map(c => [c.budowaFocus, c.budowaTryb]);
assert.deepEqual(buildBefore, [
  ['zrownowazone', 'reczny'], ['produkcja', 'priorytet'], ['zrownowazone', 'zrownowazone'],
]);
const edgeBefore = runEconomy(edge).map(asRow);
assert.deepEqual(edgeBefore.map(row => row.rationCost), [12, 27, 18]);
assert.ok(edgeBefore[0].toPool > 0);
assert.equal(edgeBefore[1].toBuild, edgeBefore[1].work);
assert.equal(edgeBefore[1].toPool, 0);

edge.ownerDefaultPoziomRacji.set(0, 2.5);
defaults.broadcastPoziomRacjiToOwnerCities(edge.cities, 0, 2.5);
defaults.broadcastOkolicaFocusToOwnerCities(edge.cities, 0, 'produkcja');
defaults.broadcastBudowaProfilToOwnerCities(edge.cities, 0, { budowaFocus: 'wzrost', budowaTryb: 'priorytet' });
const edgeAfter = runEconomy(edge).map(asRow);
assert.deepEqual(edgeAfter.map(row => row.rationCost), [15, 27, 18]);
assert.deepEqual(edgeBefore.map(row => [row.work, row.food]), [[5, 11], [11, 5], [8, 8]]);
assert.deepEqual(edgeAfter.map(row => [row.work, row.food]), [[11, 5], [11, 5], [8, 8]]);
assert.deepEqual(edgeAfter.slice(1), edgeBefore.slice(1));
assert.deepEqual(edge.cities.map(c => c.okolicaFocus), ['produkcja', 'produkcja', 'zywnosc']);
const buildAfter = edge.cities.map(c => [c.budowaFocus, c.budowaTryb]);
assert.deepEqual(buildAfter, [
  ['wzrost', 'priorytet'], ['produkcja', 'priorytet'], ['zrownowazone', 'zrownowazone'],
]);
assert.deepEqual(edge.cities.map(c => c.budowaLista), [['stela'], ['stela'], ['stela']]);
log('evaluator-legacy-owner-isolation', {
  owners: edge.cities.map(c => c.ownerId), flags: edgeFlags, before: edgeBefore, after: edgeAfter,
  focusAfter: edge.cities.map(c => c.okolicaFocus), buildBefore, buildAfter,
  buildListAfter: edge.cities.map(c => c.budowaLista),
});
