import assert from 'node:assert/strict';
import test from 'node:test';
import { decodePowerRankingResponse, PowerRankingDecodeError, KNOWN_POWER_RANKING_GAPS } from './powerRanking.ts';

const gaps = [...KNOWN_POWER_RANKING_GAPS];
const valid = () => ({
  powerRanking: {
    viewerOwnerId: 0,
    power: 80,
    components: [{ key: 'armia', rawCount: 4, weight: 2, points: 8, military: true }, { key: 'miasta', rawCount: 3, weight: 2, points: 6 }],
    ranking: [
      { ownerId: 1, name: 'Rzym', power: 90, powerMilitary: 40, powerEconomic: 50, rank: 1 },
      { ownerId: 0, name: 'Ty', power: 80, powerMilitary: 30, powerEconomic: 50, rank: 2, isPlayer: true },
      { ownerId: 2, power: 10, powerMilitary: 0, powerEconomic: 10, rank: 3 },
    ],
    absoluteRank: { rank: 2, total: 3 },
    gaps,
  },
});

test('decodes a valid answer and returns the known gaps', () => {
  const dto = decodePowerRankingResponse(valid());
  assert.equal(dto.viewerOwnerId, 0);
  assert.equal(dto.ranking.length, 3);
  assert.deepEqual(dto.gaps, gaps);
  assert.deepEqual(dto.absoluteRank, { rank: 2, total: 3 });
  assert.equal(dto.components[0].military, true);
  assert.equal(dto.components[1].military, undefined);
});

test('optional fields stay absent when the engine omits them', () => {
  const raw = valid();
  delete raw.powerRanking.absoluteRank;
  delete raw.powerRanking.ranking[2].name;
  const dto = decodePowerRankingResponse(raw);
  assert.equal(dto.absoluteRank, undefined);
  assert.equal('name' in dto.ranking[2], false);
});

test('rejects a missing powerRanking field', () => {
  assert.throws(() => decodePowerRankingResponse({}), PowerRankingDecodeError);
});

test('rejects an unknown key in the answer', () => {
  const raw = valid();
  raw.powerRanking.extra = 1;
  assert.throws(() => decodePowerRankingResponse(raw), /unknown field "extra"/);
});

test('rejects a ranking that is not sorted by power', () => {
  const raw = valid();
  raw.powerRanking.ranking[0].power = 1;
  assert.throws(() => decodePowerRankingResponse(raw), /not sorted by power/);
});

test('rejects a wrong rank position', () => {
  const raw = valid();
  raw.powerRanking.ranking[1].rank = 5;
  assert.throws(() => decodePowerRankingResponse(raw), /does not have rank 2/);
});

test('rejects an absolute rank outside 1..total', () => {
  const raw = valid();
  raw.powerRanking.absoluteRank = { rank: 4, total: 3 };
  assert.throws(() => decodePowerRankingResponse(raw), /outside 1..total/);
});

test('rejects a non-finite component value', () => {
  const raw = valid();
  raw.powerRanking.components[0].points = Number.NaN;
  assert.throws(() => decodePowerRankingResponse(raw), /finite non-negative number/);
});

test('rejects gaps other than the known list', () => {
  const raw = valid();
  raw.powerRanking.gaps = gaps.slice(1);
  assert.throws(() => decodePowerRankingResponse(raw), /gaps must be exactly/);
});
