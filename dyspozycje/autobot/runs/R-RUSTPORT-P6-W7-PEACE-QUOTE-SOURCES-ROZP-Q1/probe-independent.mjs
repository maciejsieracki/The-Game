import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';

const repo = process.argv[2] ?? 'the-game';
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
  slice('truce', 71, 71),
  slice('difficulty', 8, 15),
  slice('main', 9557, 9564),
  slice('main', 10312, 10335),
  priceCallback(35866, 35883, 'quoteRequest'),
  priceCallback(35937, 35951, 'quoteWeariness'),
].join('\n').replace(/^export /gm, '');

const pinned = new Function(
  'acceptancePointsJson', 'warPeaceParamsRaw',
  'diplomacyRelations', 'isBarbarian', 'defaultNeutralRelation',
  '_menuDifficulty', '_menuCityStateDifficulty', 'typCityCopyOwners',
  `${stripTypeScriptTypes(pinnedSource, { mode: 'strip' })}
return { quoteRequest, quoteWeariness, getDiploRelation, relationTotal, relationSignedFromTotal,
  relationPnModPct, treatyEvalRelationTotal, clampRelationForWar,
  treatyBasePnFromConfig, effectiveTreatyPnRequired, peaceOfferAiRequestPn,
  isAiAiPeaceBalanceAllowed, effectiveGameDifficultyForOwner,
  TRUCE_DEFAULT_TURNS, WAR_RELATION_SCORE_CAP, AI_AI_PEACE_MIN_BALANCE };`,
);

function toBinary64(value) {
  const bytes = Buffer.alloc(8);
  bytes.writeDoubleBE(value);
  return bytes.toString('hex');
}

// Comparison-only formulas transcribed from the cited Rust lines. This is
// a comparison of evaluation order in Number arithmetic, not a Rust execution.
function rustModelModifier(total) {
  const signed = Math.max(-100, Math.min(100, total - 100));
  const clamped = Math.max(-90, Math.min(90, signed));
  if (Number.isNaN(clamped)) return NaN;
  const rounded = Math.floor(Math.abs(clamped) * 10 + 0.5) / 10;
  return clamped < 0 ? -rounded : rounded;
}

function quoteCase({ id, status = 'wojna', trust, respect, difficulty = 'normal', copy = false, cover, truce = false }) {
  const relation = { status, zaufanie: trust, respekt: respect };
  // A registered non-barbarian pair is the explicit fixture contract.
  const relations = new Map([['2_3', relation]]);
  const absentPair = () => { throw new Error('fixture requires already-registered pair'); };
  const web = pinned(JSON.parse(source.acceptance), JSON.parse(source.params), relations,
    () => false, absentPair, difficulty, 'hard', new Set(copy ? [2] : []));
  const receiverRelation = web.getDiploRelation(2, 3);
  const payerRelation = web.getDiploRelation(3, 2);
  assert.strictEqual(receiverRelation, payerRelation);
  const total = web.treatyEvalRelationTotal(receiverRelation);
  const effectiveDifficulty = web.effectiveGameDifficultyForOwner(2);
  const kind = truce ? 'rozejm' : 'pokoj';
  const base = web.treatyBasePnFromConfig(kind, truce ? { turns: web.TRUCE_DEFAULT_TURNS } : undefined);
  const quote = web.quoteRequest(2, 3, kind);
  const weariness = truce ? undefined : web.quoteWeariness(2, 3);
  const modifier = web.relationPnModPct(web.relationSignedFromTotal(total));
  const effective = web.effectiveTreatyPnRequired(base, total);
  const modeledModifier = rustModelModifier(total);
  const modeledEffective = Math.max(0, Math.floor(base * (1 + modeledModifier / 100) + 0.5));
  const points = cover.map((covered) => {
    const receiver = quote.balanceFor(covered);
    const payer = quote.loserBalanceFor(covered);
    const linearReceiver = quote.balanceFor(0) + covered;
    const linearPayer = quote.loserBalanceFor(0) - covered;
    if (weariness) {
      assert.equal(weariness.requiredPn, quote.requiredPn);
      assert.equal(weariness.tolerancePn, quote.tolerancePn);
      assert.equal(weariness.balanceFor(covered), receiver);
      assert.equal(weariness.loserBalanceFor(covered), payer);
    }
    return {
      covered, receiver, payer, allowed: web.isAiAiPeaceBalanceAllowed(receiver, payer),
      ...(Number.isFinite(receiver) && !Object.is(receiver, linearReceiver) ? {
        linearReceiver, receiverBits: toBinary64(receiver), linearReceiverBits: toBinary64(linearReceiver),
      } : {}),
      ...(Number.isFinite(payer) && !Object.is(payer, linearPayer) ? {
        linearPayer, payerBits: toBinary64(payer), linearPayerBits: toBinary64(linearPayer),
      } : {}),
    };
  });
  return {
    id, kind, status, trust, respect, copy, effectiveDifficulty, base,
    samePair: receiverRelation === payerRelation, cap: web.WAR_RELATION_SCORE_CAP,
    raw: web.relationTotal(receiverRelation), total, clamp: web.clampRelationForWar(receiverRelation),
    modifier, effective,
    ...(!Object.is(modeledModifier, modifier) || !Object.is(modeledEffective, effective) ? {
      modeledModifier, modeledEffective,
    } : {}),
    ...(truce ? {
      truceTurns: web.TRUCE_DEFAULT_TURNS,
      truceBasesAt5And15: [5, 15].map((turns) => web.treatyBasePnFromConfig('rozejm', { turns })),
    } : {}),
    minBalance: web.AI_AI_PEACE_MIN_BALANCE,
    baseRequired: web.peaceOfferAiRequestPn(0, 0, total, base, effectiveDifficulty),
    required: quote.requiredPn, tolerance: quote.tolerancePn, points,
  };
}

const encode = (_, value) => (typeof value === 'number' && !Number.isFinite(value)) ? String(value) : value;
const inputs = [
  { id: 'tofixed-below', trust: 10.149999999999999, respect: 0, cover: [449,450] },
  { id: 'tofixed-edge', trust: 10.15, respect: 0, cover: [449,450] },
  { id: 'tofixed-above', trust: 10.15000000000001, respect: 0, cover: [449,450] },
  { id: 'cap-just-over', trust: 20.000000000000007, respect: 9, cover: [355,356] },
];
for (const input of inputs) console.log(JSON.stringify(quoteCase(input), encode));
const relation = { status: 'wojna', zaufanie: 60, respekt: 20 };
const relationMap = new Map([['2_3', relation]]);
const web = pinned(JSON.parse(source.acceptance), JSON.parse(source.params), relationMap,
  () => false, () => { throw Error('already registered'); }, 'easy', 'hard', new Set([2]));
assert.strictEqual(web.getDiploRelation(2, 3), web.getDiploRelation(3, 2));
for (const [receiver, payer] of [[2,3],[3,2]]) {
  const request = web.quoteRequest(receiver,payer,'rozejm');
  const weariness = web.quoteWeariness(receiver,payer);
  console.log(JSON.stringify({id:'reversed-roles-diagnostic',receiver,payer,
    difficulty:web.effectiveGameDifficultyForOwner(receiver), relation:web.treatyEvalRelationTotal(web.getDiploRelation(receiver,payer)),
    request:{required:request.requiredPn,tolerance:request.tolerancePn,receives:request.balanceFor(1),pays:request.loserBalanceFor(1)},
    weariness:{required:weariness.requiredPn,tolerance:weariness.tolerancePn,receives:weariness.balanceFor(1),pays:weariness.loserBalanceFor(1)}},encode));
}
