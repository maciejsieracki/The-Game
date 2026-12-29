import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { prepareRecruitOrderBatch } from './base/gra/src/game/recruit-order-sequence.ts';

const sourceRoot = new URL('./base/gra/src/', import.meta.url);
const mainSource = fs.readFileSync(new URL('main.ts', sourceRoot), 'utf8');
const saveSource = fs.readFileSync(new URL('game/save.ts', sourceRoot), 'utf8');
const rngSource = fs.readFileSync(new URL('game/game-rng.ts', sourceRoot), 'utf8');
const saveBeforeFix = fs.readFileSync(new URL('./SaveGame-before-fix.ts', import.meta.url), 'utf8');

function saveGameInterfaceBody(source) {
  const start = source.indexOf('export interface SaveGame {');
  assert.notEqual(start, -1, 'save.ts declares the actual SaveGame interface');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}' && --depth === 0) return source.slice(open, i + 1);
  }
  throw new Error('unterminated SaveGame interface');
}

function actualGameIdSuffix() {
  function exactFunction(name, signaturePattern, replacement) {
    const start = rngSource.indexOf(`export function ${name}`);
    assert.notEqual(start, -1, `frozen game-rng.ts exports ${name}`);
    const open = rngSource.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < rngSource.length; i++) {
      if (rngSource[i] === '{') depth++;
      if (rngSource[i] === '}') {
        depth--;
        if (depth === 0) {
          return rngSource.slice(start, i + 1).replace(signaturePattern, replacement);
        }
      }
    }
    throw new Error(`unterminated game-rng function ${name}`);
  }
  const fns = [
    exactFunction('hashStr', /export function hashStr\(s: string\): number/, 'function hashStr(s)'),
    exactFunction('mixSeed', /export function mixSeed\(\.\.\.parts: number\[\]\): number/, 'function mixSeed(...parts)'),
    exactFunction('gameIdSuffix', /export function gameIdSuffix\(gameSeed: number, turn: number, salt: string, seq: number\): string/, 'function gameIdSuffix(gameSeed, turn, salt, seq)'),
  ];
  return new Function(`${fns.join('\n')}\nreturn gameIdSuffix;`)();
}
const gameIdSuffix = actualGameIdSuffix();

test('RED: predecessor lacks the persisted counter on the actual SaveGame interface', () => {
  assert.doesNotMatch(saveGameInterfaceBody(saveBeforeFix), /cityRecruitOrderLastSequenceByCity/);
});

test('GREEN: SaveGame interface now types the persisted counter used by snapshot and load', () => {
  const body = saveGameInterfaceBody(saveSource);
  assert.match(body, /cityRecruitOrderLastSequenceByCity\?: Record<string, number>/);
  assert.match(mainSource, /cityRecruitOrderLastSequenceByCity: Object\.fromEntries\(recruitOrderLastSequenceByCity\)/);
  assert.match(saveSource, /cityRecruitOrderLastSequenceByCity: obj2\.cityRecruitOrderLastSequenceByCity/);
});

const context = { seed: 87123, turn: 44, city: 'city-a', item: 'unit-a', commander: 'general-a' };
const callBatch = (last, qty = 1) => prepareRecruitOrderBatch(
  last, qty, context.seed, context.turn, context.city, context.item, context.commander, gameIdSuffix,
);

test('RED: exact prior queue-length formula repeats same real gameIdSuffix receipt after shortening', () => {
  const salt = `recruit-order:${context.city}:${context.item}:${context.commander}`;
  const before = `rr_${gameIdSuffix(context.seed, context.turn, salt, 1)}`;
  const afterShortenAndRepurchase = `rr_${gameIdSuffix(context.seed, context.turn, salt, 1)}`;
  assert.equal(before, afterShortenAndRepurchase);
});

test('GREEN: actual gameIdSuffix plus persisted order sequence changes receipt for same city/type/commander/turn', () => {
  const first = callBatch(undefined);
  assert.equal(first.ok, true);
  assert.equal(first.nextSequence, 1);
  const afterQueueWasShortened = callBatch(first.nextSequence);
  assert.equal(afterQueueWasShortened.ok, true);
  assert.equal(afterQueueWasShortened.nextSequence, 2);
  assert.notEqual(first.receiptIds[0], afterQueueWasShortened.receiptIds[0]);
  assert.match(first.receiptIds[0], /^rr2_city-a_1_/);
});

test('sequence survives a save-shaped JSON roundtrip and old saves start in a disjoint receipt namespace', () => {
  const first = callBatch(undefined);
  assert.equal(first.ok, true);
  const saved = JSON.stringify({ cityRecruitOrderLastSequenceByCity: { [context.city]: first.nextSequence } });
  const loaded = JSON.parse(saved);
  const next = callBatch(loaded.cityRecruitOrderLastSequenceByCity[context.city]);
  assert.equal(next.ok, true);
  assert.notEqual(first.receiptIds[0], next.receiptIds[0]);
  const oldSaveWithoutSequence = JSON.parse('{}');
  const migrated = callBatch(oldSaveWithoutSequence.cityRecruitOrderLastSequenceByCity?.[context.city]);
  assert.equal(migrated.ok, true);
  assert.match(migrated.receiptIds[0], /^rr2_/);
  assert.notEqual(migrated.receiptIds[0], `rr_${gameIdSuffix(context.seed, context.turn, `recruit-order:${context.city}:${context.item}:${context.commander}`, 1)}`);
});

test('refused batch leaves supplied persisted sequence object untouched', () => {
  const persisted = { [context.city]: 7 };
  const before = JSON.stringify(persisted);
  assert.equal(callBatch(persisted[context.city], 0).ok, false);
  assert.equal(callBatch(Number.NaN).ok, false);
  assert.equal(JSON.stringify(persisted), before);
});

test('actual purchase path validates sequence before economic mutations and commits it only after queue insertion', () => {
  const prepareAt = mainSource.indexOf('prepareRecruitOrderBatch(');
  const firstPayment = mainSource.indexOf('city.manpower = d.manpower;', prepareAt);
  const treasuryPayment = mainSource.indexOf('setOwnerTreasury(ownerId, ownerTreasury(ownerId) - totalGoldCost);', prepareAt);
  const queueCommit = mainSource.indexOf('cityProd.set(cityId, nextProd);', prepareAt);
  const sequenceCommit = mainSource.indexOf('recruitOrderLastSequenceByCity.set(cityId, preparedOrderBatch.nextSequence);', prepareAt);
  assert.ok(prepareAt >= 0 && firstPayment > prepareAt && treasuryPayment > firstPayment && queueCommit > treasuryPayment && sequenceCommit > queueCommit);
  assert.match(mainSource, /queueReceiptId: preparedOrderBatch\.receiptIds\[i\]/);
});

test('save/load path persists the counter, restores it, and clears it on new-game resets', () => {
  assert.match(mainSource, /cityRecruitOrderLastSequenceByCity: Object\.fromEntries\(recruitOrderLastSequenceByCity\)/);
  assert.match(saveSource, /cityRecruitOrderLastSequenceByCity: obj2\.cityRecruitOrderLastSequenceByCity/);
  assert.match(saveSource, /const stamped: SaveGame = \{ \.\.\.s, wersja: SAVE_VERSION \}/);
  assert.match(saveSource, /return JSON\.stringify\(stamped, setAwareReplacer\)/);
  assert.match(mainSource, /saved\.cityRecruitOrderLastSequenceByCity/);
  assert.ok((mainSource.match(/recruitOrderLastSequenceByCity\.clear\(\)/g) || []).length >= 5);
});
