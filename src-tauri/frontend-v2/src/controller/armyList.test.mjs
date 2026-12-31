import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ArmyListDecodeError,
  decodeArmyListResponse,
  GAP_SORTOWANIE_NAZW,
  GAP_ZDROWIE_STOSU,
  KNOWN_ARMY_LIST_GAPS,
} from './armyList.ts';
import { getArmyList } from './bridgeTypes.ts';

/** Bridge answer shaped like `BridgeResponse.armyList` (camelCase), as Rust produces it for two stacks. */
function response(entries = [
  { id: 7, unitTypeIds: ['Wojownik'], unitCount: 2, hexX: 3, hexY: 4, ruchLeft: 0, ruchMax: 2 },
  { id: 9, unitTypeIds: ['Wojownik'], unitCount: 1, hexX: 5, hexY: 1, ruchLeft: 1, ruchMax: 1 },
]) {
  return { armyList: { viewerOwnerId: 1, entries, gaps: [...KNOWN_ARMY_LIST_GAPS] } };
}

test('getArmyList builds the wire command without parameters', () => {
  assert.deepEqual(getArmyList(), { kind: 'get_army_list' });
});

test('decodes a valid answer and keeps the engine order and the known gaps', () => {
  const list = decodeArmyListResponse(response());
  assert.equal(list.viewerOwnerId, 1);
  assert.deepEqual(list.entries.map(e => e.id), [7, 9]);
  assert.equal(list.entries[0].ruchLeft, 0, 'zero movement left is a real value, not a missing one');
  assert.deepEqual(list.gaps, [...KNOWN_ARMY_LIST_GAPS]);
});

test('an empty list keeps every gap, so it is never read as a complete proof of no armies', () => {
  const list = decodeArmyListResponse(response([]));
  assert.deepEqual(list.entries, []);
  assert.equal(list.gaps.includes(GAP_ZDROWIE_STOSU), true);
});

test('a missing armyList field is an error, not an empty list', () => {
  assert.throws(() => decodeArmyListResponse({}), ArmyListDecodeError);
});

test('an entry with an unknown field (for example hp) is rejected, never zeroed', () => {
  const bad = response();
  bad.armyList.entries[0].hp = 0;
  assert.throws(() => decodeArmyListResponse(bad), /exactly the fields/);
});

test('a missing entry field is rejected', () => {
  const bad = response();
  delete bad.armyList.entries[0].hexY;
  assert.throws(() => decodeArmyListResponse(bad), ArmyListDecodeError);
});

test('an empty stack, a duplicate unit id and ruchLeft above ruchMax are rejected', () => {
  const empty = response();
  empty.armyList.entries[0].unitCount = 0;
  assert.throws(() => decodeArmyListResponse(empty), /empty stack/);

  const dup = response();
  dup.armyList.entries[1].id = 7;
  assert.throws(() => decodeArmyListResponse(dup), /listed twice/);

  const over = response();
  over.armyList.entries[1].ruchLeft = 2;
  assert.throws(() => decodeArmyListResponse(over), /above ruchMax/);
});

test('non-finite movement and more types than units are rejected', () => {
  const nan = response();
  nan.armyList.entries[0].ruchMax = Number.NaN;
  assert.throws(() => decodeArmyListResponse(nan), /finite non-negative/);

  const types = response();
  types.armyList.entries[1].unitTypeIds = ['Wojownik', 'Lucznik'];
  assert.throws(() => decodeArmyListResponse(types), /longer than unitCount/);
});

test('gaps must be exactly the known list in order', () => {
  const unknown = response();
  unknown.armyList.gaps = [...KNOWN_ARMY_LIST_GAPS, 'unknown'];
  assert.throws(() => decodeArmyListResponse(unknown), /exactly the known gap list/);

  const swapped = response();
  [swapped.armyList.gaps[0], swapped.armyList.gaps[1]] = [swapped.armyList.gaps[1], swapped.armyList.gaps[0]];
  assert.throws(() => decodeArmyListResponse(swapped), /exactly the known gap list/);

  const missing = response();
  missing.armyList.gaps = missing.armyList.gaps.filter(g => g !== GAP_SORTOWANIE_NAZW);
  assert.throws(() => decodeArmyListResponse(missing), /exactly the known gap list/);
});

test('the decoder returns a copy, not the input arrays', () => {
  const input = response();
  const list = decodeArmyListResponse(input);
  list.gaps.pop();
  assert.equal(input.armyList.gaps.length, KNOWN_ARMY_LIST_GAPS.length);
});
