import assert from 'node:assert/strict';
import test from 'node:test';
import { translator } from '../i18n/testTranslator.mjs';
import { createUnplacedCivsNotice } from './unplacedCivsNotice.ts';

const city = { id: 1, ownerId: 1, name: 'Roma', position: { x: 4, y: 3 } };
const state = (cities, unplaced) => ({
  cities,
  startPlan: { playerStartHex: { x: 4, y: 3 }, ...(unplaced === undefined ? {} : { unplacedCivilizations: unplaced }) },
});

function observer() {
  const shown = [];
  return { shown, see: createUnplacedCivsNotice((count) => shown.push(count)) };
}

test('the count is shown once, when the first city appears', () => {
  const { shown, see } = observer();
  see(state([]), 1);
  see(state([{ ownerId: 2 }]), 1);
  assert.deepEqual(shown, []);
  see(state([city], 2), 1);
  see(state([city], 2), 1);
  assert.deepEqual(shown, [2]);
  // Losing every city and founding again in the same session stays silent.
  see(state([], 2), 1);
  see(state([city], 2), 1);
  assert.deepEqual(shown, [2]);
});

test('nothing is shown when everybody fits', () => {
  for (const unplaced of [undefined, 0, '2', 1.5]) {
    const { shown, see } = observer();
    see(state([]), 1);
    see(state([city], unplaced), 1);
    assert.deepEqual(shown, [], String(unplaced));
  }
});

test('a loaded game with a city says nothing; one saved before the city does after founding', () => {
  const { shown, see } = observer();
  see(state([]), 1);
  see(state([city], 1), 1);
  see(state([city], 1), 2); // load of a save made after the city
  assert.deepEqual(shown, [1]);
  see(state([]), 3); // load of a save made before the city
  see(state([city], 3), 3);
  assert.deepEqual(shown, [1, 3]);
  // A new game seen only without a city does not speak for the next session.
  see(state([]), 4);
  see(state([city], 5), 5);
  assert.deepEqual(shown, [1, 3]);
});

test('the message has pl and en texts with plural forms', () => {
  const text = (language, count) => translator(language)('session-unplaced-civs', { count: String(count), countNum: count });
  assert.equal(text('pl', 1), '1 cywilizacja nie zmieściła się na mapie.'); // i18n-allow: expected Polish Fluent text
  assert.equal(text('pl', 3), '3 cywilizacje nie zmieściły się na mapie.'); // i18n-allow: expected Polish Fluent text
  assert.equal(text('pl', 5), '5 cywilizacji nie zmieściło się na mapie.'); // i18n-allow: expected Polish Fluent text
  assert.equal(text('en', 1), '1 civilisation did not fit on the map.');
  assert.equal(text('en', 2), '2 civilisations did not fit on the map.');
});
