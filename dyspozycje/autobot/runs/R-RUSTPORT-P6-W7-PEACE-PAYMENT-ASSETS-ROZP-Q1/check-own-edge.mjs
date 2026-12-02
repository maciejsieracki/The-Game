import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const probe = readFileSync(new URL('./from-git/probe-payment-assets.mjs', import.meta.url), 'utf8');
const boundary = '\nconst web = makeWeb(inputs[0]);';
assert.equal(probe.split(boundary).length, 2);
const setup = probe.split(boundary)[0] + '\nexport { makeWeb };\n';
const { makeWeb } = await import('data:text/javascript;base64,' + Buffer.from(setup).toString('base64'));

const due = 448.75;
const exactStock = [{ glina: 9.875, sol: 10, zloto: 0.875 }, { glina: 10.125, sol: 10 }];
const lowStock = [{ glina: 9.875, sol: 10, zloto: 0.875 }, { glina: 10, sol: 10 }];
const cash = (amount) => ['zloto', 'zloto', amount, amount];
const resource = (id, amount, pn) => ['surowiec_ilosc', id, amount, pn];
const clay20 = resource('glina', 20, 4);
const clay10 = resource('glina', 10, 2);
const salt20 = resource('sol', 20, 4);
const compact = (assets) => assets.map(({ kind, id, amount, pn }) => [kind, id, amount, pn]);

function check(input, expected) {
  const web = makeWeb(input);
  const assets = web.aiPeacePaymentAssets(3, 2, new Set());
  const raw = {
    treasury: web.buildDiploTreasury().getPieniadze(3),
    clay: web.ownerResourceStock(3, ' Glina '),
    salt: web.ownerResourceStock(3, 'sol'),
    stockGold: web.ownerResourceStock(3, 'zloto'),
  };
  assert.deepEqual(raw, expected.raw);
  assert.deepEqual(compact(assets), expected.assets);

  const plan = web.planPeacePayment(input.demand, assets);
  const escalation = web.planEscalatedPeacePayment(input.demand, assets, 0);
  assert.deepEqual(plan, escalation);
  assert.deepEqual(compact(plan.items), expected.items);
  assert.equal(plan.coveredPn, expected.covered);
  assert.equal(plan.shortfallPn, 0);
  assert.equal(plan.full, true);

  const request = web.quoteRequest(2, 3, 'pokoj');
  const weariness = web.quoteWeariness(2, 3);
  function balances(quote, covered) {
    const receiver = quote.balanceFor(covered);
    const payer = quote.loserBalanceFor(covered);
    return [receiver, payer, web.isAiAiPeaceBalanceAllowed(receiver, payer)];
  }
  for (const quote of [request, weariness]) {
    assert.equal(quote.requiredPn, 0);
    assert.deepEqual(balances(quote, plan.coveredPn), expected.balances);
    assert.deepEqual(balances(quote, 0), [449, 449, true]);
  }
  const realRequest = web.planPeacePayment(request.requiredPn, assets);
  const realWeariness = web.planEscalatedPeacePayment(weariness.requiredPn, assets, 0);
  for (const realPlan of [realRequest, realWeariness]) {
    assert.deepEqual(realPlan.items, []);
    assert.equal(realPlan.coveredPn, 0);
    assert.equal(realPlan.shortfallPn, 0);
  }
  console.log(JSON.stringify({ case: input.id, raw, assets: compact(assets),
    diagnostic: { required: input.demand, roundedUp: Math.ceil(input.demand), items: compact(plan.items),
      covered: plan.coveredPn, request: balances(request, plan.coveredPn), weariness: balances(weariness, plan.coveredPn) },
    actual: { request: request.requiredPn, weariness: weariness.requiredPn,
      covered: [realRequest.coveredPn, realWeariness.coveredPn], balances: balances(request, 0) } }));
}

check({ id: 'step-20-priority-tie-payer-zero', treasury: 445.999, stocks: exactStock, demand: due }, {
  raw: { treasury: 445.999, clay: 20, salt: 20, stockGold: 0.875 },
  assets: [cash(445), clay20, salt20],
  items: [cash(445), clay20], covered: 449, balances: [898, 0, true],
});
check({ id: 'step-20-priority-tie-payer-minus-one', treasury: 446.25, stocks: exactStock, demand: due }, {
  raw: { treasury: 446.25, clay: 20, salt: 20, stockGold: 0.875 },
  assets: [cash(446), clay20, salt20], items: [cash(446), clay20], covered: 450, balances: [899, -1, false],
});
check({ id: 'below-step-20-reorders-plan', treasury: 445.999, stocks: lowStock, demand: due }, {
  raw: { treasury: 445.999, clay: 19.875, salt: 20, stockGold: 0.875 },
  assets: [cash(445), clay10, salt20], items: [cash(445), salt20], covered: 449, balances: [898, 0, true],
});
check({ id: 'negative-treasury-omitted', treasury: -0.125, stocks: lowStock, demand: 1.125 }, {
  raw: { treasury: -0.125, clay: 19.875, salt: 20, stockGold: 0.875 },
  assets: [clay10, salt20], items: [salt20], covered: 4, balances: [453, 445, true],
});
check({ id: 'cash-can-be-partial', treasury: 445.999, stocks: exactStock, demand: 3.125 }, {
  raw: { treasury: 445.999, clay: 20, salt: 20, stockGold: 0.875 },
  assets: [cash(445), clay20, salt20], items: [cash(4)], covered: 4, balances: [453, 445, true],
});
