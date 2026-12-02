import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';

const repo = process.argv[2] ?? 'the-game';
const mode = process.argv[3] ?? 'pin';
assert.ok(['pin', 'pieces', 'no-floor'].includes(mode), `unknown mode ${mode}`);
const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const sources = {
  relation: ['gra/src/game/diplomacy.ts', 'cdf34ef8e5b67b0454874eebb08edec7a6c2c2510fa97c92d1388b7ea0f88216'],
  pn: ['gra/src/game/diplomacy-pn-engine.ts', 'ee1b1aabffd4fdf906ce260084f80ad5da055c64912b6eda86306ba261d89257'],
  proposal: ['gra/src/game/diplomacy-proposals.ts', 'c3152324e21f9e2fa473d1d8099f64b75be1badf4800089409a7182f4ad84b48'],
  offer: ['gra/src/game/diplomacy-ai-offer-balance.ts', '4c550f567e39aa704fc0e47f97ec8ab66c51b30bed0ef052a4a9b26145e9de30'],
  forced: ['gra/src/game/diplomacy-ai-forced-peace.ts', '9e3aa520233d12ac3158e9b34c54c19360f3b18bdbab570efc06cf9a0eec9822'],
  truce: ['gra/src/game/diplomacy-peace-lock.ts', 'ab8e6b08b0baab9ed1ee073cd66929c53494ec61214f797238b76d13ffef4771'],
  difficulty: ['gra/src/game/effective-difficulty-for-owner.ts', 'ba5e49a57a4d4cd7790799891c9450943ffb5aa78aa15fab2304c47befd75334'],
  main: ['gra/src/main.ts', 'e80f9cb41d513b92846972a19f2760e08eb4247d6a9b344526d8bc71bd7d5f19'],
  catalog: ['gra/src/game/diplomacy-value-catalog.ts', 'e02be22a57284b7cc5aeb59e8116ba3f403d787e15d3e0c3604689ef9245449c'],
  weariness: ['gra/src/game/war-weariness.ts', 'f0de3d9038da9dcecb18ac45eba5edfd695ec9ed6542119a24f9872aa273b8e1'],
  economy: ['gra/data/econ-params.json', '2cc4f89c7c34114782b41c497940b81c6c0a5e434f00143f8be5c1a068c7bd6e'],
  rules: ['gra/data/diplomacy.json', '836098deb6aedd5c0230c47cd6c5da5691f5b7e6891bb6ceda02b94f2b21eb6e'],
  acceptance: ['gra/data/diplomacy-acceptance-points.json', 'a8f34b03f0daa2dec1fb6f2579c77751db41c38b327a6985ea0c9c41f04202d5'],
  params: ['gra/data/diplomacy-war-peace-params.json', '73676fbc631d79f704d7f9c999c1b69e78b0ff901934166f145e669e66732f1c'],
};

const source = Object.fromEntries(Object.entries(sources).map(([key, [path, checksum]]) => {
  const bytes = execFileSync('git', ['-C', repo, 'show', `${pin}:${path}`], { maxBuffer: 8 * 1024 * 1024 });
  assert.equal(createHash('sha256').update(bytes).digest('hex'), checksum, path);
  return [key, bytes.toString('utf8')];
}));

function slice(name, first, last) {
  return source[name].split('\n').slice(first - 1, last).join('\n');
}

function priceCallback(first, last, name) {
  const lines = slice('main', first, last).split('\n');
  assert.match(lines[0], /^\s*price:/);
  assert.equal(lines.at(-1).trim(), '},');
  return [
    lines[0].replace(/^\s*price:\s*/, `const ${name} = `),
    ...lines.slice(1, -1),
    '};',
  ].join('\n');
}

// Keep the pinned function bodies unchanged. The only adaptations are removal
// of module exports, TS type stripping and assigning names to the two callbacks.
// Both pinned clamp helpers implement Math.max(lo, Math.min(hi, n)).
const pinnedSource = [
  slice('relation', 105, 445),
  slice('relation', 825, 827),
  slice('relation', 839, 846),
  slice('relation', 1105, 1105),
  slice('relation', 1121, 1133),
  slice('pn', 147, 160),
  slice('pn', 174, 178),
  slice('pn', 184, 186),
  slice('proposal', 662, 666),
  slice('proposal', 680, 691),
  slice('proposal', 701, 715),
  slice('proposal', 877, 888),
  slice('offer', 74, 78),
  slice('offer', 87, 89),
  slice('offer', 119, 121),
  slice('offer', 549, 557),
  slice('offer', 566, 578),
  slice('forced', 34, 60),
  slice('forced', 164, 215),
  slice('truce', 71, 71),
  slice('difficulty', 8, 15),
  slice('weariness', 123, 144),
  slice('main', 9557, 9564),
  slice('main', 10312, 10335),
  slice('main', 22618, 22646),
  slice('main', 23968, 23976),
  slice('main', 34864, 34866),
  slice('main', 35821, 35837),
  priceCallback(35866, 35883, 'quoteRequest'),
  priceCallback(35937, 35951, 'quoteWeariness'),
  slice('catalog', 59, 64),
  slice('catalog', 104, 107),
  slice('catalog', 246, 282),
  slice('catalog', 309, 323),
  slice('catalog', 344, 355),
  slice('catalog', 380, 385),
  slice('catalog', 414, 432),
].join('\n').replace(/^export /gm, '');

const mutations = {
  pieces: ['const bloki = krok <= 1 ? sztuki : sztuki / krok;', 'const bloki = sztuki;'],
  'no-floor': ['Math.floor(buildDiploTreasury().getPieniadze(loserId))', 'buildDiploTreasury().getPieniadze(loserId)'],
};
let code = pinnedSource;
if (mode !== 'pin') {
  const [before, after] = mutations[mode];
  assert.equal(code.split(before).length, 2, 'one exact mutation site');
  code = code.replace(before, after);
}

const instantiate = new Function(
  'acceptancePointsJson', 'warPeaceParamsRaw', 'diplomacyJson', 'econParamsJson',
  'diplomacyRelations', 'isBarbarian', 'defaultNeutralRelation',
  '_menuDifficulty', '_menuCityStateDifficulty', 'typCityCopyOwners',
  'cities', 'aiSkarbiecByOwner', 'isHuman', 'playerStateByHuman',
  'diploMiastaWycenaDla', 'cityCessionPlanFor',
  `${stripTypeScriptTypes(code, { mode: 'strip' })}
return { aiPeacePaymentAssets, buildDiploTreasury, ownerResourceStock,
  diplomacyHandelSurowceCatalog, diplomacyHandelSurowiecKrok, planPeacePayment,
  planEscalatedPeacePayment, quoteRequest, quoteWeariness, isAiAiPeaceBalanceAllowed };`,
);

const inputs = [
  { id: 'under-step', treasury: 0.9, stocks: [{ glina: 4.5, zloto: 0.9 }, { glina: 5.25 }], demand: 1 },
  { id: 'at-step', treasury: 3.9, stocks: [{ glina: 4.5 }, { glina: 5.5 }], demand: 4 },
  { id: 'step-and-unit', treasury: 2.9, stocks: [{ glina: 5.25, zloto: 1.8 }, { glina: 5.25 }], demand: 53 },
  { id: 'balance-edge', treasury: 397.9, stocks: [{ glina: 5.25, zloto: 1.8 }, { glina: 5.25 }], demand: 449 },
];
const winner = 2;
const loser = 3;
function makeWeb(input) {
  const fail = () => { throw new Error('fixture tried to enter an out-of-scope branch'); };
  const registeredRelation = { status: 'wojna', zaufanie: 10.15, respekt: 0 };
  const relations = new Map([['2_3', registeredRelation]]);
  const cities = [
    { ownerId: loser, surowce: input.stocks[0] },
    { ownerId: winner, surowce: { glina: 9999, zloto: 9999 } },
    { ownerId: loser, surowce: input.stocks[1] },
    { ownerId: loser },
  ];
  return instantiate(JSON.parse(source.acceptance), JSON.parse(source.params),
    JSON.parse(source.rules), JSON.parse(source.economy),
    relations, () => false, fail, 'normal', 'hard', new Set(),
    cities, new Map([[winner, 9999], [loser, input.treasury]]), () => false, new Map(),
    () => [], fail);
}

const web = makeWeb(inputs[0]);
const catalog = web.diplomacyHandelSurowceCatalog();
const catalogRows = Object.entries(catalog).map(([id, pn]) => ({ id, pn, step: web.diplomacyHandelSurowiecKrok(id) }));
console.log(JSON.stringify({ kind: 'source', pin, mode, catalog: catalogRows }));

function probe(input) {
  const web = makeWeb(input);
  const assets = web.aiPeacePaymentAssets(loser, winner, new Set());
  const quote = web.quoteRequest(winner, loser, 'pokoj');
  const wearinessQuote = web.quoteWeariness(winner, loser);
  const actualPlan = web.planPeacePayment(quote.requiredPn, assets);
  const plan = web.planPeacePayment(input.demand, assets);
  assert.deepEqual(web.planEscalatedPeacePayment(input.demand, assets, 0), plan);
  assert.equal(quote.requiredPn, wearinessQuote.requiredPn);
  function balances(covered) {
    const receiver = quote.balanceFor(covered);
    const payer = quote.loserBalanceFor(covered);
    assert.equal(wearinessQuote.balanceFor(covered), receiver);
    assert.equal(wearinessQuote.loserBalanceFor(covered), payer);
    return { receiver, payer, allowed: web.isAiAiPeaceBalanceAllowed(receiver, payer) };
  }
  return {
    ...input,
    raw: {
      treasury: web.buildDiploTreasury().getPieniadze(loser),
      glina: web.ownerResourceStock(loser, 'glina'),
      zloto: web.ownerResourceStock(loser, 'zloto'),
    },
    assets,
    diagnostic: { plan, balances: balances(plan.coveredPn) },
    actualQuote: { required: quote.requiredPn, plan: actualPlan, balances: balances(actualPlan.coveredPn) },
  };
}
const rows = inputs.map(probe);
for (const row of rows) console.log(JSON.stringify(row));

function compact(items) {
  return items.map(({ kind, id, amount, pn }) => [kind, id, amount, pn]);
}
const [under, at, above, edge] = rows;
assert.equal(under.raw.glina, 9.75);
assert.deepEqual(under.assets, [], 'under-step cash and resources must stay out');
assert.equal(under.diagnostic.plan.shortfallPn, 1);
assert.deepEqual(compact(at.assets), [['zloto', 'zloto', 3, 3], ['surowiec_ilosc', 'glina', 10, 2]]);
assert.deepEqual(compact(above.assets), [
  ['zloto', 'zloto', 2, 2], ['surowiec_ilosc', 'glina', 10, 2], ['surowiec_ilosc', 'zloto', 1, 50],
]);
assert.deepEqual(compact(above.diagnostic.plan.items), [
  ['zloto', 'zloto', 2, 2], ['surowiec_ilosc', 'zloto', 1, 50], ['surowiec_ilosc', 'glina', 10, 2],
]);
assert.equal(above.diagnostic.plan.coveredPn, 54);
assert.deepEqual(above.diagnostic.balances, { receiver: 503, payer: 395, allowed: true });
assert.equal(edge.diagnostic.plan.coveredPn, 449);
assert.deepEqual(edge.diagnostic.balances, { receiver: 898, payer: 0, allowed: true });
for (const row of rows) {
  assert.equal(row.actualQuote.required, 0);
  assert.deepEqual(row.actualQuote.plan.items, []);
  assert.equal(row.actualQuote.plan.coveredPn, 0);
  assert.deepEqual(row.actualQuote.balances, { receiver: 449, payer: 449, allowed: true });
}
