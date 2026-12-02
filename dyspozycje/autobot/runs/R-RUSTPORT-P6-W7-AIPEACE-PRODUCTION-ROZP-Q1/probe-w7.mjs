import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('./') && !/\.[a-z]+$/i.test(specifier)) {
      return nextResolve(specifier + '.ts', context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith('.json')) {
      const parsed = JSON.parse(readFileSync(new URL(url), 'utf8'));
      return { format: 'module', source: 'export default ' + JSON.stringify(parsed), shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const { runWarWearinessTick } = await import('./pin/gra/src/game/war-weariness.ts');
const cases = [
  { id: 'protected-9', turns: 9, share: 0.1, lostA: 1, loser0: 0 },
  { id: 'protected-10', turns: 10, share: 0.1, lostA: 1, loser0: 0 },
  { id: 'mutual-loser-negative', turns: 180, share: 0.5, lostA: 0, loser0: -1 },
  { id: 'mutual-winner-negative', turns: 180, share: 0.5, lostA: 0, loser0: 0, winner0: -1 },
  { id: 'mutual-both-zero', turns: 180, share: 0.5, lostA: 0, loser0: 0 },
  { id: 'protected-payment-loser-negative', turns: 10, share: 0.1, lostA: 1, loser0: 2, required: 2 },
  { id: 'protected-payment-winner-negative', turns: 10, share: 0.1, lostA: 1, loser0: 4, required: 2, winner0: -5 },
  { id: 'protected-payment-both-zero', turns: 10, share: 0.1, lostA: 1, loser0: 4, required: 2, winner0: -4 },
];
for (const c of cases) {
  const turn = 200;
  const store = new Map();
  let prices = 0;
  let shares = 0;
  const paid = [];
  const finalized = [];
  const [out] = runWarWearinessTick({
    turn,
    store,
    pairs: [{a: 2, b: 3}],
    pairKey: (a, b) => [a,b].sort((x,y)=>x-y).join('-'),
    warInfo: () => ({ warStart: turn-c.turns, turnsAtWar: c.turns, lostA: c.lostA, lostB: 0, turnsSinceCityChange: c.turns }),
    shareOf: () => {shares++; return c.share;},
    cityCountOf: () => 3,
    price: () => {
      prices++;
      return {
        requiredPn: c.required ?? 0,
        tolerancePn: 5,
        balanceFor: covered => (c.winner0 ?? 0) + covered,
        loserBalanceFor: covered => c.loser0-covered,
      };
    },
    assets: () => [{kind:'zloto', id:'zloto', amount:20, pn:20}],
    cityCessionOk: () => {throw Error('probe must not evaluate cession');},
    battlePending: false,
    pay: (loser,winner,plan) => paid.push([loser,winner,plan.coveredPn]),
    finalize: (loser,winner,lock) => finalized.push([loser,winner,lock]),
  });
  const persisted = store.get('2-3');
  console.log(JSON.stringify({id:c.id, action:out.action, peak:out.level, stage:out.stage, covered:out.plan?.coveredPn ?? null, prices, shares, stored:store.has('2-3'), lastOffer:persisted?.lastOfferTurn ?? null, rejects:persisted?.rejectedOffers ?? null, paid, finalized}));
}
