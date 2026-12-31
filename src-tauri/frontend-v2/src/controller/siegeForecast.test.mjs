import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeSiegeForecastResponse,
  GAP_CITY_GARRISON_COUNT,
  GAP_CITY_OWNER_DIFFICULTY,
  KNOWN_SIEGE_FORECAST_GAPS,
  pluralTurPl,
  SiegeForecastDecodeError,
  siegeSurrenderBadgeText,
} from './siegeForecast.ts';
import { getSiegeForecast } from './bridgeTypes.ts';

/** Badge texts from the real `siegeSurrenderBadgeText` @ pin 07d2fbd72 (esbuild, Node 22). Hand-written copy. */
const WEB_BADGE_TEXT = [
  [1, 'poddanie za 1 turę'],
  [2, 'poddanie za 2 tury'],
  [3, 'poddanie za 3 tury'],
  [4, 'poddanie za 4 tury'],
  [5, 'poddanie za 5 tur'],
  [6, 'poddanie za 6 tur'],
  [7, 'poddanie za 7 tur'],
  [8, 'poddanie za 8 tur'],
  [9, 'poddanie za 9 tur'],
  [10, 'poddanie za 10 tur'],
  [11, 'poddanie za 11 tur'],
  [12, 'poddanie za 12 tur'],
  [13, 'poddanie za 13 tur'],
  [14, 'poddanie za 14 tur'],
  [15, 'poddanie za 15 tur'],
  [21, 'poddanie za 21 tur'],
  [22, 'poddanie za 22 tury'],
  [24, 'poddanie za 24 tury'],
  [25, 'poddanie za 25 tur'],
  [99, 'poddanie za 99 tur'],
  [100, 'poddanie za 100 tur'],
  [101, 'poddanie za 101 tur'],
  [102, 'poddanie za 102 tury'],
  [111, 'poddanie za 111 tur'],
  [112, 'poddanie za 112 tur'],
  [113, 'poddanie za 113 tur'],
  [114, 'poddanie za 114 tur'],
  [115, 'poddanie za 115 tur'],
  [121, 'poddanie za 121 tur'],
  [122, 'poddanie za 122 tury'],
  [123, 'poddanie za 123 tury'],
  [124, 'poddanie za 124 tury'],
  [125, 'poddanie za 125 tur'],
  [1000, 'poddanie za 1000 tur'],
  [null, 'poddanie: —'],
];

const okDto = { cityId: 7, turns: 3, gaps: [GAP_CITY_GARRISON_COUNT, GAP_CITY_OWNER_DIFFICULTY] };

test('badge text matches the web function at the pin for every sampled count', () => {
  for (const [turns, text] of WEB_BADGE_TEXT) {
    assert.equal(siegeSurrenderBadgeText(turns), text, `turns=${turns}`);
  }
});

test('plural forms follow the web rule (1 tura, 2-4 tury, 5+ tur, 12-14 tur)', () => {
  assert.equal(pluralTurPl(1), 'tura');
  assert.equal(pluralTurPl(3), 'tury');
  assert.equal(pluralTurPl(12), 'tur');
  assert.equal(pluralTurPl(22), 'tury');
  assert.equal(pluralTurPl(5), 'tur');
});

test('decode accepts a null forecast and a positive forecast', () => {
  assert.deepEqual(decodeSiegeForecastResponse({ siegeForecast: { ...okDto, turns: null } }).turns, null);
  assert.deepEqual(decodeSiegeForecastResponse({ siegeForecast: okDto }), okDto);
});

test('decode refuses a missing answer instead of inventing a zero', () => {
  assert.throws(() => decodeSiegeForecastResponse({}), SiegeForecastDecodeError);
});

test('decode refuses zero, negative and fractional turns', () => {
  for (const turns of [0, -1, 2.5, '3', NaN]) {
    assert.throws(() => decodeSiegeForecastResponse({ siegeForecast: { ...okDto, turns } }), SiegeForecastDecodeError);
  }
});

test('decode refuses a gaps list that differs from the known list', () => {
  assert.throws(() => decodeSiegeForecastResponse({ siegeForecast: { ...okDto, gaps: [] } }), /gaps/);
  assert.throws(() => decodeSiegeForecastResponse({ siegeForecast: { ...okDto, gaps: ['x'] } }), /gaps/);
});

test('known gap list mirrors the Rust table', () => {
  assert.deepEqual([...KNOWN_SIEGE_FORECAST_GAPS], ['cityGarrisonCount', 'cityOwnerDifficulty']);
});

test('the command factory uses the snake_case wire shape of the Rust command', () => {
  assert.deepEqual(getSiegeForecast(900), { kind: 'get_siege_forecast', city_id: 900 });
});
