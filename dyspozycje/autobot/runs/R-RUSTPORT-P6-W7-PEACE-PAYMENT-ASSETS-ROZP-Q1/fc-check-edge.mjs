import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const original = readFileSync(new URL('./from-git/probe-payment-assets.mjs', import.meta.url), 'utf8');
const parts = original.split('\nconst web = makeWeb(inputs[0]);');
assert.equal(parts.length, 2);
const setup = Buffer.from(parts[0] + '\nexport { makeWeb };\n').toString('base64');
const { makeWeb } = await import('data:text/javascript;base64,' + setup);
const stocks = [
  { kamien: 7.875, wegiel: 0.75, drewno: 9.25, zloto: 0.875 },
  { kamien: 12.125, wegiel: 0.5, drewno: 1.25 },
];
const pay = (amount) => ['zloto', 'zloto', amount, amount];
const goods = (id, amount, pn) => ['surowiec_ilosc', id, amount, pn];
const stone = goods('kamien', 20, 6);
const stoneLow = goods('kamien', 10, 3);
const coal = goods('wegiel', 1, 20);
const wood = goods('drewno', 10, 1);
const compact = (items) => items.map(({ kind, id, amount, pn }) => [kind, id, amount, pn]);

function measure(name, treasury, stocks, expectedAssets, expectedBasket, expectedBalances, missing) {
  const demand = 449;
  const web = makeWeb({ treasury, stocks });
  const receiver = 2;
  const payer = 3;
  const raw = [
    web.buildDiploTreasury().getPieniadze(payer),
    ...[' kamien ', 'wegiel', 'drewno', 'zloto'].map((key) => web.ownerResourceStock(payer, key)),
  ];
  assert.deepEqual(raw, [treasury, stocks[0].kamien + stocks[1].kamien, 1.25, 10.5, 0.875]);
  const assets = web.aiPeacePaymentAssets(payer, receiver, new Set());
  assert.deepEqual(compact(assets), expectedAssets);
  const request = web.quoteRequest(receiver, payer, 'pokoj');
  const weariness = web.quoteWeariness(receiver, payer);
  const planners = [web.planPeacePayment, (due, assets) => web.planEscalatedPeacePayment(due, assets, 0)];
  function bilateral(quote, covered) {
    const netReceiver = quote.balanceFor(covered);
    const netPayer = quote.loserBalanceFor(covered);
    return [netReceiver, netPayer, web.isAiAiPeaceBalanceAllowed(netReceiver, netPayer)];
  }
  const diagnostics = [request, weariness].map((quote, index) => {
    const plan = planners[index](demand, assets);
    assert.deepEqual(compact(plan.items), expectedBasket);
    assert.equal(plan.shortfallPn, missing);
    assert.deepEqual(bilateral(quote, plan.coveredPn), expectedBalances);
    return { covered: plan.coveredPn, missing, balances: bilateral(quote, plan.coveredPn) };
  });
  const actual = [request, weariness].map((quote, index) => {
    assert.equal(quote.requiredPn, 0);
    const plan = planners[index](quote.requiredPn, assets);
    assert.deepEqual(plan.items, []);
    assert.equal(plan.coveredPn, 0);
    assert.deepEqual(bilateral(quote, plan.coveredPn), [449, 449, true]);
    return { required: quote.requiredPn, covered: plan.coveredPn, balances: bilateral(quote, plan.coveredPn) };
  });
  console.log(JSON.stringify({ case: name, raw, assets: compact(assets), basket: expectedBasket, diagnostics, actual }));
}
measure('coal-stone-payer-zero', 423.99, stocks, [pay(423), wood, stone, coal],
  [pay(423), coal, stone], [898, 0, true], 0);
measure('coal-stone-payer-minus-one', 424.25, stocks, [pay(424), wood, stone, coal],
  [pay(424), coal, stone], [899, -1, false], 0);
const lowerStocks = [stocks[0], { ...stocks[1], kamien: 12 }];
measure('aggregate-stone-below-20', 423.99, lowerStocks, [pay(423), wood, stoneLow, coal],
  [pay(423), coal, stoneLow, wood], [896, 2, true], 2);
