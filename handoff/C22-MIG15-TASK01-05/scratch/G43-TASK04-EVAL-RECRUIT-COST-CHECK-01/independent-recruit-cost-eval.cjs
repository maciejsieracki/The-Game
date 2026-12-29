'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const runtime = require('./runtime.cjs');

const evidence = runtime.sourceEvidence();
const expectedBodyPins = {
  purchaseRecruitmentUnit: '8b468b49c86af3c62f3dbf8bc54f8c5ed6d5e1850c568ff6df9d9259500d6fe9',
  empireRecruitCityInputs: '4c1b3e82d304734389f2b081c1d28b5c545dffbf5dcd5cdf837047601d496ed1',
  empireRecruitCityKoszt: '6bb9715e24e4867e659e13b22b0f2cd8a5f447cd1a91ea2f81c40397a514915f',
  orderEmpireRecruitment: '5d463b2bc9efd6140f41053fc2b5e6a5d4a197b6c6de124e4992c34127b95989',
  toCount: 'b84bd6b63167ed597bf9cda82ef168c183bbe74b0f99748d7433fe2c1bf7bb24',
  planEmpireRecruitment: '612a88a8aba661246ab48ca4b4139c1ffbee57e7327a1cf9e348ace69485b5cf',
  maxAffordableEmpireRecruits: '4028c76f371ab56e754ddd4c5accd16164569ea95fdf694eec2f236c0b82f5fe',
  executeEmpireRecruitment: '42de64c13dd6fbdc81403473ff7aebde746c9df4f5e6f032548f2821519a58fd',
};
assert.deepEqual(evidence.bodySha256, expectedBodyPins, 'extracted source bodies match independent fixed digest pins');
assert.equal(evidence.main.gitBlob, 'ccdd8a34a461ae14804a1750eff933bb06b64bc3');
assert.equal(evidence.planner.gitBlob, 'e2770d1d36ca391ac9959124d47884b280e2af04');
assert.equal(evidence.frozenIndex.sha256, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');

function exactRepeat(cityCount, repeatCount) {
  const game = runtime.createRuntime(cityCount, { baseCost: 10, unitManpower: 2, initialGold: 100000, initialManpowerPerCity: 1000 });
  const before = { gold: game.gold, manpower: game.manpower };
  const first = game.order(3);
  assert.equal(first.accepted, 3);
  assert.equal(game.gold, before.gold - 30, 'first order charges 3 × exact base gold cost');
  assert.equal(game.manpower, before.manpower - 6, 'first order charges 3 × exact manpower cost');
  const repeat = game.order(repeatCount);
  assert.equal(repeat.accepted, repeatCount, 'repeat accepts exact remainder');
  const queues = game.queues();
  assert.equal(queues.length, cityCount);
  assert.equal(queues.reduce((sum, city) => sum + city.items.length, 0), cityCount);
  assert(queues.every(city => city.items.length === 1), 'no city received a duplicate order');
  assert(queues.every(city => city.items[0].id === 'Warrior' && city.items[0].koszt === 10), 'every queue preserves exact unit and base cost');
  assert.equal(game.gold, before.gold - cityCount * 10);
  assert.equal(game.manpower, before.manpower - cityCount * 2);
  return { cityCount, firstAccepted: first.accepted, repeatRequested: repeatCount, repeatAccepted: repeat.accepted,
    baseUnitGoldCost: 10, unitManpowerCost: 2, goldBefore: before.gold, goldAfter: game.gold,
    manpowerBefore: before.manpower, manpowerAfter: game.manpower, queueTotal: cityCount, onePerCity: true };
}

const twelveCities = exactRepeat(12, 9);
const fortyTwoCities = exactRepeat(42, 39);

const goldBound = runtime.createRuntime(12, { baseCost: 10, unitManpower: 2, initialGold: 25, initialManpowerPerCity: 100 });
const goldBoundResult = goldBound.order(5);
assert.equal(goldBoundResult.accepted, 2, 'gold alone caps quantity at floor(25 / 10)');
assert.equal(goldBound.gold, 5);
assert.equal(goldBound.manpower, 1196, 'manpower is ample and charges 2 per accepted unit');
assert.equal(goldBound.queues().reduce((sum, city) => sum + city.items.length, 0), 2);

const manpowerBound = runtime.createRuntime(12, { baseCost: 10, unitManpower: 2, initialGold: 100000, initialManpowerPerCity: 2 });
const manpowerBoundResult = manpowerBound.order(17);
assert.equal(manpowerBoundResult.accepted, 12, 'manpower alone caps quantity at floor(24 / 2)');
assert.equal(manpowerBound.gold, 99880, 'gold is ample and charges 10 per accepted unit');
assert.equal(manpowerBound.manpower, 0);
assert.equal(manpowerBound.queues().reduce((sum, city) => sum + city.items.length, 0), 12);
assert(manpowerBound.queues().every(city => city.items.length === 1), 'manpower cap creates no duplicate city order');

const mainSource = fs.readFileSync(path.join(__dirname, 'main.pinned.ts'), 'utf8');
const directPurchaseBody = runtime.eraseKnownTypes('purchaseRecruitmentUnit',
  runtime.extractBody(mainSource, 'purchaseRecruitmentUnit', '): boolean {'));
function directPurchase({ ownerId, cityOwnerId, treasury }) {
  const state = { balance: treasury, setterCalls: 0, laterChecks: 0 };
  const context = {
    cities: [{ id: 'target-city', ownerId: cityOwnerId, q: 0, r: 0 }],
    cityProd: new Map(), units: [],
    ownerTreasury() { return state.balance; },
    setOwnerTreasury(_owner, value) { state.setterCalls++; state.balance = value; },
    isCityUnderSiege() { state.laterChecks++; throw new Error('purchase passed an early refusal gate'); },
  };
  vm.createContext(context);
  vm.runInContext(`function purchaseRecruitmentUnit(cityId,itemId,koszt,ownerId=0,quantity=1,opts={}) { ${directPurchaseBody} }`, context, { timeout: 1000 });
  const accepted = context.purchaseRecruitmentUnit('target-city', 'Warrior', 10, ownerId, 1, {});
  return { accepted, ...state };
}

const wrongOwner = directPurchase({ ownerId: 7, cityOwnerId: 0, treasury: 100 });
assert.equal(wrongOwner.accepted, false);
assert.equal(wrongOwner.balance, 100);
assert.equal(wrongOwner.setterCalls, 0);
assert.equal(wrongOwner.laterChecks, 0, 'owner mismatch refuses before later purchase gates');
const insufficientFunds = directPurchase({ ownerId: 0, cityOwnerId: 0, treasury: 5 });
assert.equal(insufficientFunds.accepted, false);
assert.equal(insufficientFunds.balance, 5);
assert.equal(insufficientFunds.setterCalls, 0);
assert.equal(insufficientFunds.laterChecks, 0, 'insufficient treasury refuses before later purchase gates');

const here = path.resolve(__dirname);
for (const [folder, result] of [
  ['wrong-owner-negative', { scenario: 'wrong-owner', inputOwner: 7, cityOwner: 0, ...wrongOwner, stateMutations: 0 }],
  ['insufficient-funds-negative', { scenario: 'insufficient-funds', owner: 0, treasury: 5, exactGoldCost: 10, ...insufficientFunds, stateMutations: 0 }],
]) {
  const outputDir = path.join(here, folder);
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, { flag: 'w' });
}

console.log(JSON.stringify({ ok: true, sourceBodiesPinned: Object.keys(expectedBodyPins), exactRepeat: [twelveCities, fortyTwoCities],
  goldBound: { requested: 5, accepted: goldBoundResult.accepted, goldAfter: goldBound.gold, manpowerAfter: goldBound.manpower },
  manpowerBound: { requested: 17, accepted: manpowerBoundResult.accepted, goldAfter: manpowerBound.gold, manpowerAfter: manpowerBound.manpower },
  wrongOwner: { accepted: wrongOwner.accepted, balanceUnchanged: wrongOwner.balance === 100, setterCalls: wrongOwner.setterCalls },
  insufficientFunds: { accepted: insufficientFunds.accepted, balanceUnchanged: insufficientFunds.balance === 5, setterCalls: insufficientFunds.setterCalls },
  uiQualification: 'NOT_TESTED', workflow: 'STOP', p8: 'HOLD', live: false, productEdits: 0, saveMutations: 0, clicks: 0, approval: false }, null, 2));
