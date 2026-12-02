import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const repo = process.argv[2] ?? '.';
const audit = '368a1cb963ab0341b9379f2e283ca072a3d6949a';
const auditPath = 'dyspozycje/autobot/runs/R-RUSTPORT-P6-W7-PEACE-PAYMENT-ASSETS-ROZP-Q1/probe-payment-assets.mjs';
const script = execFileSync('git', ['-C', repo, 'show', `${audit}:${auditPath}`]);
const auditHash = '73df42e9a622aad1e07d98f24d490092536ada0bc79cc74513d6cd70ad74f26c';
assert.equal(createHash('sha256').update(script).digest('hex'), auditHash);

// Reuse the SHA-verified function extraction from the independent audit.
// Replace only its test setup so that the fixture can retain the exact inputs.
const sections = script.toString('utf8').split('\nconst inputs = [');
assert.equal(sections.length, 2);
const setup = Buffer.from(`${sections[0]}\nexport { instantiate, source, pin };`).toString('base64');
const { instantiate, source, pin } = await import(`data:text/javascript;base64,${setup}`);

const cases = [
  {
    id: 'sum-before-step', ownerId: 3, treasury: 397.9, demand: 449,
    cities: [
      { id: 'first', ownerId: 3, surowce: { glina: 5.25, zloto: 1.8 } },
      { id: 'other', ownerId: 2, surowce: { glina: 9999, zloto: 9999, stal: 9999 } },
      { id: 'second', ownerId: 3, surowce: { glina: 5.25 } },
      { id: 'no-stock', ownerId: 3 },
    ],
  },
  {
    id: 'known-stock-without-treasury', ownerId: 2, demand: 3,
    cities: [
      { id: 'no-stock', ownerId: 2 },
      { id: 'other', ownerId: 3, surowce: { zloto: 9999, drewno: 9999 } },
      { id: 'stock', ownerId: 2, surowce: { drewno: 12.5 } },
    ],
  },
  {
    id: 'under-step', ownerId: 2, treasury: 0.9, demand: 1,
    cities: [
      { id: 'first', ownerId: 2, surowce: { glina: 4.5, zloto: 0.9 } },
      { id: 'second', ownerId: 2, surowce: { glina: 5.25 } },
    ],
  },
  {
    id: 'catalog-order', ownerId: 3, treasury: 2.9, demand: 131,
    cities: [
      { id: 'first', ownerId: 3, surowce: { kamien: 7.875, wegiel: 0.625, drewno: 9.25, zloto: 2.2 } },
      { id: 'second', ownerId: 3, surowce: { kamien: 12.125, wegiel: 0.75, glina: 10.1, drewno: 1.25 } },
    ],
  },
];

function collect(input) {
  const { ownerId, treasury, cities, demand } = input;
  const other = ownerId === 2 ? 3 : 2;
  const treasuries = new Map([[other, 9999]]);
  if (treasury !== undefined) treasuries.set(ownerId, treasury);
  const outsideFixture = () => { throw new Error('an out-of-scope callback ran'); };
  const web = instantiate(JSON.parse(source.acceptance), JSON.parse(source.params),
    JSON.parse(source.rules), JSON.parse(source.economy),
    new Map(), () => false, outsideFixture, 'normal', 'normal', new Set(),
    cities, treasuries, () => false, new Map(), () => [], outsideFixture);
  const resolvedTreasury = web.buildDiploTreasury().getPieniadze(ownerId);
  const assets = web.aiPeacePaymentAssets(ownerId, other, new Set());
  const plan = web.planPeacePayment(demand, assets);
  assert.deepEqual(web.planEscalatedPeacePayment(demand, assets, 0), plan);
  const { items, coveredPn, shortfallPn, full, histogram: h } = plan;
  return { ...input, resolvedTreasury, assets, plan: {
    items, covered: coveredPn, shortfall: shortfallPn, full, hist: [h.zloto, h.surowiec_ilosc, h.miasto],
  } };
}

const vectors = cases.map(collect);
assert.deepEqual(vectors.map(({ resolvedTreasury }) => resolvedTreasury), [397.9, 0, 0.9, 2.9]);
assert.deepEqual(vectors.map(({ plan }) => plan.covered), [449, 1, 0, 131]);
console.log(`{\n  "pin": "${pin}",\n  "audit": "${audit}",\n  "cases": [\n${vectors.map((row) => `    ${JSON.stringify(row)}`).join(',\n')}\n  ]\n}`);
