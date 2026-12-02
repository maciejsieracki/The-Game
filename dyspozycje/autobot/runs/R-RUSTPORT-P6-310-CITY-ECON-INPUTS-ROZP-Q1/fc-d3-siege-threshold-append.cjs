
const thresholdCities = makePair().map(city => Object.assign(city, {
  oblegane: true,
  garnizon: 1,
  wzrostUlamkowy: 0.375,
}));
thresholdCities[0].magazynZywnosci = { aktualny: 4, pojemnosc: 100 };
thresholdCities[1].magazynZywnosci = 4.125;
const threshold = roundtrip(thresholdCities);
const beforeThresholdTick = threshold.loaded.cities.map(city => ({
  owner: city.ownerId,
  pop: city.population,
  garrison: city.garnizon,
  stock: city.magazynZywnosci,
  carry: city.wzrostUlamkowy,
}));
assert.deepEqual(beforeThresholdTick, [
  { owner: 0, pop: 3, garrison: 1, stock: 4, carry: 0.375 },
  { owner: 0, pop: 3, garrison: 1, stock: 4.125, carry: 0.375 },
]);

const thresholdTick = runEconomy(threshold.loaded).map(asRow);
assert.deepEqual(thresholdTick.map(row => [row.besieged, row.starving, row.bufferInTick]), [
  [true, true, 0],
  [true, false, 0.125],
]);
const afterThresholdTick = threshold.loaded.cities.map(city => ({
  stock: city.magazynZywnosci,
  carry: city.wzrostUlamkowy,
}));
assert.deepEqual(afterThresholdTick, [
  { stock: 0, carry: 0.375 },
  { stock: 0.125, carry: 0.375 },
]);

log('FC-D3-N4-SIEGE-EXACT-EXHAUSTION', {
  snapshotStock: threshold.raw.cities.map(city => city.magazynZywnosci),
  beforeThresholdTick,
  thresholdTick,
  afterThresholdTick,
});
