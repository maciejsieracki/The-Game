import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const tmp = mkdtempSync(join(tmpdir(), 'w7-weariness-pin-'));
const sources = [
  'gra/src/game/war-weariness.ts',
  'gra/src/game/diplomacy-ai-forced-peace.ts',
  'gra/src/game/diplomacy-peace-proposal-timing.ts',
  'gra/data/ai-params.json',
  'gra/data/diplomacy-war-peace-params.json',
  'gra/data/war-weariness-params.json',
];

const prior = { warStart: 7, peak: 1, stage: 3, rejectedOffers: 6, lastOfferTurn: 139 };
const offered = { turns: 10, share: 0.1, lostA: 1, winner0: -4, loser0: 4, required: 2, gold: 20 };
const exhausted = {
  turns: 199, share: 0.1, cities: 8, warStart: 1,
  prior: { ...prior, warStart: 1, rejectedOffers: 10 },
};
const cases = [
  { ...offered, id: 'protected-9', turns: 9, winner0: 0, loser0: 0, required: 0 },
  { ...offered, id: 'protected-10', winner0: 0, loser0: 0, required: 0 },
  { id: 'mutual-loser-negative', loser0: -1 },
  { id: 'mutual-winner-negative', winner0: -1 },
  { id: 'mutual-both-zero' },
  { ...offered, id: 'protected-payment-loser-negative', loser0: 2, winner0: 0 },
  { ...offered, id: 'protected-payment-winner-negative', winner0: -5 },
  { ...offered, id: 'protected-payment-both-zero' },
  { ...offered, id: 'protected-B-loser', share: 0.9, lostA: 0, lostB: 1 },
  { ...offered, id: 'protected-payment-loser-NaN', loser0: 'NaN' },
  { ...offered, id: 'protected-payment-winner-NaN', winner0: 'NaN' },
  { id: 'mutual-loser-NaN', loser0: 'NaN' },
  { id: 'mutual-winner-NaN', winner0: 'NaN' },
  { id: 'mutual-just-below', turns: 9.999999999999998, prior },
  { id: 'mutual-exactly-ten', turns: 10, prior },
  { id: 'age-NaN', turns: 'NaN', prior },
  { id: 'changed-war-start', turns: 9, share: 0.1, lostA: 1, warStart: 8, prior },
  { ...exhausted, id: 'exhausted-loser-negative', loser0: -1 },
  { ...exhausted, id: 'exhausted-winner-negative', winner0: -1 },
  { ...exhausted, id: 'exhausted-both-zero' },
];

try {
  for (const path of sources) {
    const target = join(tmp, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, execFileSync('git', ['show', `${pin}:${path}`], {
      cwd: dirname(fileURLToPath(import.meta.url)),
    }));
  }
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('./') && !/\.[a-z]+$/i.test(specifier)) {
        return nextResolve(specifier + '.ts', context);
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url.startsWith(pathToFileURL(tmp).href + '/') && url.endsWith('.json')) {
        return { format: 'module', source: 'export default ' + readFileSync(new URL(url), 'utf8'), shortCircuit: true };
      }
      return nextLoad(url, context);
    },
  });
  const { runWarWearinessTick } = await import(pathToFileURL(join(tmp, sources[0])).href);
  const vectors = cases.map(({ id, ...overrides }) => {
    const input = {
      turns: 180, share: 0.5, lostA: 0, lostB: 0, warStart: 7,
      cities: 3, required: 0, gold: 0, winner0: 0, loser0: 0, ...overrides,
    };
    const store = new Map([['stale', { ...prior }]]);
    if (input.prior) store.set('2-3', { ...input.prior });
    const calls = { shares: 0, prices: [], giver: [], paid: [], finalized: [] };
    const [out] = runWarWearinessTick({
      store, turn: 200, pairs: [{ a: 2, b: 3 }],
      pairKey: (a, b) => `${a}-${b}`,
      warInfo: () => ({
        warStart: input.warStart, turnsAtWar: Number(input.turns), lostA: input.lostA,
        lostB: input.lostB, turnsSinceCityChange: Number(input.turns),
      }),
      shareOf: () => { calls.shares++; return input.share; },
      cityCountOf: () => input.cities,
      price: (winner, loser) => {
        calls.prices.push([winner, loser]);
        return {
          requiredPn: input.required,
          tolerancePn: 5,
          balanceFor: covered => Number(input.winner0) + covered,
          loserBalanceFor: covered => { calls.giver.push(covered); return Number(input.loser0) - covered; },
        };
      },
      assets: () => [{ kind: 'zloto', id: 'zloto', amount: input.gold, pn: input.gold }],
      cityCessionOk: () => { throw Error('nieoczekiwana cesja'); },
      battlePending: false,
      pay: (loser, winner, plan) => calls.paid.push([loser, winner, plan.coveredPn]),
      finalize: (loser, winner, lock) => calls.finalized.push([loser, winner, lock]),
    });
    return {
      id,
      input,
      expected: { action: out.action, level: out.level, stage: out.stage, covered: out.plan?.coveredPn ?? null,
        state: store.get('2-3') ?? null, stalePurged: !store.has('stale'), calls },
    };
  });
  const json = JSON.stringify({ pin, vectors }, (_, value) => Number.isNaN(value) ? 'NaN' : value, 2) + '\n';
  const fixture = join(dirname(fileURLToPath(import.meta.url)), 'p6_wire_w7_weariness_vectors.json');
  if (process.argv.includes('--check')) {
    if (readFileSync(fixture, 'utf8') !== json) throw Error(`dryf wektorów ${relative(process.cwd(), fixture)}`);
  } else {
    process.stdout.write(json);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
