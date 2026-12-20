import assert from 'node:assert/strict';
import test from 'node:test';
import {
  asCityK06,
  asCityK07List,
  asGameDataK05b,
  asGameDataK05bOrNull,
  asPanelCity,
  readStoredPodzialPracy,
} from './cityPanelGuards.ts';

const city = { id: 7, ownerId: 1, population: 4, q: 2, r: 3, name: 'Roma' };

test('asPanelCity: poprawny kształt zwraca ten sam obiekt', () => {
  assert.equal(asPanelCity(city, 't'), city);
});

test('asPanelCity: zły kształt = kontrolowany błąd kontraktu', () => {
  assert.throws(() => asPanelCity({ ...city, ownerId: '1' }, 'x'), /nieprawidłowy kształt City \(x\)/);
  assert.throws(() => asPanelCity(null, 'x'), /City/);
  assert.throws(() => asPanelCity({ id: 1 }, 'x'), /City/);
});

test('asCityK06: wymaga name/q/r; zły kształt rzuca', () => {
  assert.equal(asCityK06(city, 't'), city);
  assert.throws(() => asCityK06({ ...city, name: undefined }, 'x'), /CityK06/);
  assert.throws(() => asCityK06({ ...city, q: 'a' }, 'x'), /CityK06/);
});

test('asCityK07List: lista poprawna / zły element / nie-tablica', () => {
  const list = [city, { ...city, id: 8, oblegane: true }];
  assert.equal(asCityK07List(list, 't'), list);
  assert.throws(() => asCityK07List([city, { ...city, population: null }], 'x'), /CityK07\[\]/);
  assert.throws(() => asCityK07List({}, 'x'), /CityK07\[\]/);
});

test('asGameDataK05b: poprawny, null, zły', () => {
  const data = { buildings: [], units: [] };
  assert.equal(asGameDataK05b(data, 't'), data);
  assert.equal(asGameDataK05bOrNull(null, 't'), null);
  assert.equal(asGameDataK05bOrNull(data, 't'), data);
  assert.throws(() => asGameDataK05b({ buildings: [] }, 'x'), /GameData/);
  assert.throws(() => asGameDataK05bOrNull({ units: 1 }, 'x'), /GameData/);
});

test('readStoredPodzialPracy: kolejność podzialPracy -> podziałPracy -> null; zły kształt rzuca', () => {
  assert.deepEqual(readStoredPodzialPracy({ podzialPracy: { procentBudynki: 30 } }), { procentBudynki: 30 });
  assert.deepEqual(readStoredPodzialPracy({ 'podziałPracy': { procentBudynki: 10 } }), { procentBudynki: 10 });
  assert.equal(readStoredPodzialPracy({}), null);
  assert.equal(readStoredPodzialPracy({ podzialPracy: null }), null);
  assert.throws(() => readStoredPodzialPracy({ podzialPracy: { procentBudynki: 'x' } }), /podzialPracy/);
});
