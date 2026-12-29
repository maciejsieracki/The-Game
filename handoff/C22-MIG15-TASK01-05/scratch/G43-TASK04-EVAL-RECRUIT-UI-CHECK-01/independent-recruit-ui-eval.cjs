'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const adapter = require('./read-only-adapter.cjs');
const { verifyBindings } = require('./verify-bindings.cjs');

const binding = verifyBindings();
assert.equal(binding.status, 'SOURCE_BINDING_VERIFIED');
assert.equal(binding.uiPatchNeeded, false);
const mainSource = fs.readFileSync(path.join(__dirname, 'main.pinned.ts'), 'utf8');
const adapterSource = fs.readFileSync(path.join(__dirname, 'read-only-adapter.cjs'), 'utf8');
assert.equal(/\.click\s*\(|\.mouse\b|\.keyboard\b|orderEmpireRecruitment|purchaseRecruitmentUnit|\.onOrder\s*\(/.test(adapterSource), false,
  'adapter has no input or order/purchase call path');

const cityInputsStart = mainSource.indexOf('function empireRecruitCityInputs(');
const cityInputsEnd = mainSource.indexOf('\n    function empireRecruitRows', cityInputsStart);
const cityInputsText = mainSource.slice(cityInputsStart, cityInputsEnd);
const cityInputsMarker = '): { inputs: RecruitCityInput[]; koszt: number } {';
const cityInputsMarkerAt = cityInputsText.indexOf(cityInputsMarker);
assert(cityInputsStart >= 0 && cityInputsEnd > cityInputsStart && cityInputsMarkerAt >= 0);
const cityInputsBodyOpen = cityInputsMarkerAt + cityInputsMarker.lastIndexOf('{');
const cityInputsBody = cityInputsText.slice(cityInputsBodyOpen + 1, cityInputsText.lastIndexOf('\n    }'))
  .replace('const inputs: RecruitCityInput[] = [];', 'const inputs = [];');
assert.notEqual(cityInputsBody, '');
const ownerContext = {
  ME: () => 0,
  cities: [...Array.from({ length: 12 }, (_, i) => ({ id: `c${String(i + 1).padStart(2, '0')}`, name: `City ${i + 1}`, ownerId: 0 })),
    { id: 'foreign-owner-city', name: 'Foreign', ownerId: 7 }],
  cityProd: new Map(), data: {}, CITY_SIEGE_RECRUIT_BLOCK_PL: 'siege',
  recruitPanelPurchasableUnits: () => [{ id: 'Warrior', kind: 'jednostka', koszt: 10, nazwa: 'Warrior' }],
  isCityUnderSiege: () => false,
};
vm.createContext(ownerContext);
vm.runInContext(`function empireRecruitCityInputs(unitId) { ${cityInputsBody} }`, ownerContext, { timeout: 1000 });
const sourceOwnedInputs = ownerContext.empireRecruitCityInputs('Warrior').inputs;
assert.equal(sourceOwnedInputs.length, 12);
assert.equal(sourceOwnedInputs.some(city => city.cityId === 'foreign-owner-city'), false,
  'the exact pinned source hook filters foreign-owned cities before returning cityInputs');

function fixture(cityCount, accepted, remaining, { goldAvailable = 100000, manpowerAvailable = 100000 } = {}) {
  const cityInputs = Array.from({ length: cityCount }, (_, index) => ({
    cityId: `c${String(index + 1).padStart(2, '0')}`,
    canRecruit: true,
    queuedOfType: index < accepted ? 1 : 0,
    queueLength: index < accepted ? 1 : 0,
  }));
  const unitId = 'Warrior';
  const message = `Rekrutacja wszystkich: przyjęto 1 z 1 pozycji. Nie przeszło — ${unitId}: Przyjęto ${accepted} z ${cityCount} × ${unitId} (odmowa miasta).`;
  return {
    url: 'file:///cfbe/index.html', rootPresent: true, hasAllGoControl: true, allGoDisabled: false,
    selectedGeneral: true, messageText: message,
    summaryText: `Już w kolejkach: ${accepted} · Wybrane w koszyku: ${remaining}\nKoszyk: ${remaining * 10} ¤ / ${goldAvailable} ¤ · ${remaining * 2} rekrutów / ${manpowerAvailable} dostępnych`,
    rows: [{ unitId, quantity: remaining, displayedSelected: remaining, hasQtyControl: true,
      hasRowGoControl: true, queued: accepted, metaText: `10 ¤ · miasta: ${cityCount}/${cityCount}`,
      goDisabled: false, shortfallText: '' }],
    debug: { rows: [{ id: unitId, koszt: 10, manpowerCost: 2, capableCities: cityCount,
      totalCities: cityCount, queued: accepted }], cityInputs,
      playerCityIds: cityInputs.map(city => city.cityId), gold: goldAvailable },
  };
}

function inspectPartial(cityCount, accepted, remaining) {
  const snapshot = fixture(cityCount, accepted, remaining);
  const out = adapter.summarizePublicSnapshot(snapshot, 'Warrior');
  assert.equal(out.status, 'READ_ONLY_SNAPSHOT_COMPLETE');
  assert.equal(out.selected.quantity, remaining);
  assert.equal(out.costs.unitGold, 10);
  assert.equal(out.costs.unitManpower, 2);
  assert.equal(out.costs.basketGold, remaining * 10);
  assert.equal(out.costs.goldAvailable, 100000);
  assert.equal(out.costs.basketManpower, remaining * 2);
  assert.equal(out.costs.manpowerAvailable, 100000);
  assert.equal(out.partialResult.accepted, accepted);
  assert.equal(out.partialResult.requested, cityCount);
  assert.equal(out.partialResult.remainingDraftQuantity, remaining);
  assert.equal(out.partialResult.remainingCityCount, remaining);
  assert.equal(out.partialResult.remainingCitiesForRetry.length, remaining);
  assert.equal(out.clickCount, 0);
  return out;
}

const partial12 = inspectPartial(12, 3, 9);
const partial42 = inspectPartial(42, 3, 39);

// Forecast totals are visible basket arithmetic. They are not the result of orderEmpireRecruitment.
const shortfallFixture = fixture(12, 3, 9, { goldAvailable: 50, manpowerAvailable: 10 });
const shortfall = adapter.summarizePublicSnapshot(shortfallFixture, 'Warrior');
assert.equal(shortfall.costs.basketGold, 90);
assert.equal(shortfall.costs.goldAvailable, 50);
assert.equal(shortfall.costs.basketManpower, 18);
assert.equal(shortfall.costs.manpowerAvailable, 10);
assert.equal(shortfall.purchaseAvailability.canQueueAny, true,
  'canQueueAny only checks capable cities and selected general; it is not an affordability or purchase guarantee');
assert.equal(shortfall.purchaseAvailability.allButtonEnabled, true,
  'DOM enabled state is reported separately from the forecast shortfall');

// Public draft/queued values disagree with each other and with the debug row, but current adapter reports complete.
const staleFixture = fixture(12, 3, 9);
staleFixture.rows[0].displayedSelected = 8;
staleFixture.rows[0].queued = 4;
staleFixture.debug.rows[0].queued = 3;
const stale = adapter.summarizePublicSnapshot(staleFixture, 'Warrior');
assert.equal(stale.status, 'READ_ONLY_SNAPSHOT_COMPLETE');
assert.equal(stale.selected.quantity, 9);
assert.equal(stale.selected.displayedSelected, 8);
assert.equal(stale.partialResult.eligibleCityInputs.filter(city => city.queuedOfType > 0).length, 3);

// The debug hook supplies a player-city allow-list, but adapter currently does not compare it to cityInputs.
const ownerFixture = fixture(12, 3, 9);
ownerFixture.debug.cityInputs[11].cityId = 'foreign-owner-city';
ownerFixture.debug.playerCityIds = ownerFixture.debug.playerCityIds.slice(0, 11);
const wrongOwner = adapter.summarizePublicSnapshot(ownerFixture, 'Warrior');
assert.equal(wrongOwner.status, 'READ_ONLY_SNAPSHOT_COMPLETE');
assert(wrongOwner.partialResult.remainingCitiesForRetry.includes('foreign-owner-city'));

// A public/debug unit-cost mismatch blocks, but basket arithmetic conflict is surfaced without block.
const publicDebugConflict = fixture(12, 3, 9);
publicDebugConflict.debug.rows[0].koszt = 11;
assert.equal(adapter.summarizePublicSnapshot(publicDebugConflict, 'Warrior').status, 'BLOCK_PUBLIC_DEBUG_MISMATCH');
const basketConflict = fixture(12, 3, 9);
basketConflict.summaryText = basketConflict.summaryText.replace('Koszyk: 90 ¤', 'Koszyk: 999 ¤');
const conflictingBasket = adapter.summarizePublicSnapshot(basketConflict, 'Warrior');
assert.equal(conflictingBasket.status, 'READ_ONLY_SNAPSHOT_COMPLETE');
assert.equal(conflictingBasket.costs.basketGold, 999, 'conflicting basket total is returned without arithmetic validation');
const missingBasket = fixture(12, 3, 9);
missingBasket.summaryText = '';
const missingBasketRead = adapter.summarizePublicSnapshot(missingBasket, 'Warrior');
assert.equal(missingBasketRead.status, 'READ_ONLY_SNAPSHOT_COMPLETE');
assert.equal(missingBasketRead.costs.visibleBasketParsed, false);
assert.equal(missingBasketRead.costs.basketGold, null, 'missing basket amount is null, not inferred');

const noControls = adapter.summarizePublicSnapshot({ ...fixture(12, 3, 9), hasAllGoControl: false }, 'Warrior');
assert.equal(noControls.status, 'BLOCK_CONTROLS_MISSING');
const noDebugCityInputs = fixture(12, 3, 9);
noDebugCityInputs.debug.cityInputs = null;
const uiOnly = adapter.summarizePublicSnapshot(noDebugCityInputs, 'Warrior');
assert.equal(uiOnly.status, 'READ_ONLY_PUBLIC_UI_ONLY');
assert.equal(uiOnly.partialResult.remainingCityCount, null);
assert.equal(uiOnly.partialResult.remainingCitiesForRetry, null, 'missing hook never infers remaining city IDs');

// Exercise the page wrapper with read-only APIs only; no input method is exposed or called.
const url = 'file:///cfbe/index.html';
const fakePage = {
  url: () => url,
  mainFrame: () => ({}),
  on() {},
  off() {},
  async evaluate(fn, unitId) {
    assert.equal(fn.name, 'collectPublicSnapshot');
    assert.equal(unitId, 'Warrior');
    return fixture(12, 3, 9);
  },
};
(async () => {
  const read = await adapter.readExistingPage({ existingPage: fakePage, unitId: 'Warrior', expectedUrl: url });
  assert.equal(read.status, 'READ_ONLY_SNAPSHOT_COMPLETE');
  assert.equal(read.readOnly, true);
  assert.equal(read.clickCount, 0);
  assert.equal(read.approvalPath, false);
  assert.equal(read.pointAuthorized, false);
  assert.equal(read.pointCommitAllowed, false);
  assert.equal('click' in fakePage, false);
  assert.equal('order' in fakePage, false);
  assert.equal('purchase' in fakePage, false);

  const report = {
    binding: binding.status,
    partial12: { selected: partial12.selected.quantity, accepted: partial12.partialResult.accepted,
      requested: partial12.partialResult.requested, remainingCities: partial12.partialResult.remainingCityCount,
      basketGold: partial12.costs.basketGold, goldAvailable: partial12.costs.goldAvailable,
      basketManpower: partial12.costs.basketManpower, manpowerAvailable: partial12.costs.manpowerAvailable },
    partial42: { selected: partial42.selected.quantity, accepted: partial42.partialResult.accepted,
      requested: partial42.partialResult.requested, remainingCities: partial42.partialResult.remainingCityCount,
      basketGold: partial42.costs.basketGold, goldAvailable: partial42.costs.goldAvailable,
      basketManpower: partial42.costs.basketManpower, manpowerAvailable: partial42.costs.manpowerAvailable },
    shortfallForecast: { basketGold: shortfall.costs.basketGold, goldAvailable: shortfall.costs.goldAvailable,
      basketManpower: shortfall.costs.basketManpower, manpowerAvailable: shortfall.costs.manpowerAvailable,
      canQueueAny: shortfall.purchaseAvailability.canQueueAny, allButtonEnabled: shortfall.purchaseAvailability.allButtonEnabled },
    stalePanel: { returnedComplete: stale.status, quantity: stale.selected.quantity, displayedSelected: stale.selected.displayedSelected,
      publicQueued: staleFixture.rows[0].queued, debugQueued: staleFixture.debug.rows[0].queued },
    wrongOwner: { returnedComplete: wrongOwner.status, playerCityCount: ownerFixture.debug.playerCityIds.length,
      cityInputCount: ownerFixture.debug.cityInputs.length, retryContainsForeign: wrongOwner.partialResult.remainingCitiesForRetry.includes('foreign-owner-city') },
    conflicts: { rowCostMismatch: 'BLOCK_PUBLIC_DEBUG_MISMATCH', basketConflictStatus: conflictingBasket.status,
      conflictingBasketGoldReturned: conflictingBasket.costs.basketGold,
      missingBasketStatus: missingBasketRead.status, missingBasketParsed: missingBasketRead.costs.visibleBasketParsed },
    wrongOwnerSourceHook: { returnedCityCount: sourceOwnedInputs.length,
      returnedForeignOwnerCity: sourceOwnedInputs.some(city => city.cityId === 'foreign-owner-city') },
    missing: { controls: noControls.status, retryCitiesWithoutHook: uiOnly.partialResult.remainingCitiesForRetry },
    actions: { readOnly: read.readOnly, clickCount: read.clickCount, approvalPath: read.approvalPath,
      pointAuthorized: read.pointAuthorized, pointCommitAllowed: read.pointCommitAllowed },
    uiQualification: 'NOT_TESTED', workflow: 'STOP', p8: 'HOLD', live: false,
  };
  const outPath = path.join(__dirname, 'independent-observations.json');
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ ok: true, result: 'READ_ONLY_BINDING_AND_FORECAST_CHECKED_WITH_DATA_INTEGRITY_GAPS', ...report }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
