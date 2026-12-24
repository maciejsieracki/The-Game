import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CityPanelDecodeError,
  decodeCityPanelResponse,
  GAP_BUDYNKI_BUDOWA,
  GAP_KOLEJKA_PRODUKCJI,
  GAP_KULTURA,
  KNOWN_CITY_PANEL_GAPS,
  GAP_PLONY_BILANS,
  GAP_POPULACJA_W_TURZE,
  GAP_RELIGIA,
  GAP_ZYWNOSC_WZROST,
} from './cityPanel.ts';
import { getCityPanel } from './bridgeTypes.ts';

/**
 * Odpowiedź mostu w kształcie `BridgeResponse.cityPanel` (camelCase). Wartości jak w teście Rust
 * `get_city_panel_dispatch_is_read_only_and_answers_the_panel`: populacja 4 daje zasięg 5 (web `cityRangeForPopulation(4)`,
 * `okolica.ts:46`, pin 07d2fbd72). Wszystkie siedem luk: plony, żywność, wzrost, kolejka, kultura, religia i budowa
 * budynków nie są w pełni w stanie silnika. Garnizon (2) jest policzony (web `unitsOnCityHexForLaw`, `armyMerge.ts:1207`).
 */
const ALL_GAPS = [
  GAP_KOLEJKA_PRODUKCJI,
  GAP_PLONY_BILANS,
  GAP_ZYWNOSC_WZROST,
  GAP_POPULACJA_W_TURZE,
  GAP_KULTURA,
  GAP_RELIGIA,
  GAP_BUDYNKI_BUDOWA,
];
const panel = (overrides = {}) => ({
  cityId: 5,
  ownerId: 1,
  name: 'Miasto',
  hex: { q: 2, r: -3 },
  population: 4,
  rangeRadius: 5,
  builtBuildingIds: ['koszary', 'mur'],
  garrisonCount: 2,
  gaps: [...ALL_GAPS],
  ...overrides,
});
const response = (cp) => ({ contractVersion: 1, requestId: 'r', result: { kind: 'state', state: {} }, cityPanel: cp });

test('getCityPanel buduje komendę get_city_panel z id u64', () => {
  assert.deepEqual(getCityPanel(5), { kind: 'get_city_panel', city_id: 5 });
  assert.deepEqual(getCityPanel(0), { kind: 'get_city_panel', city_id: 0 });
  for (const bad of [-1, 1.5, Number.NaN, 2 ** 53]) {
    assert.throws(() => getCityPanel(bad), RangeError, `odrzuca ${bad}`);
  }
});

test('decodeCityPanelResponse przyjmuje poprawny panel i zwraca kopię pól', () => {
  const dto = decodeCityPanelResponse(response(panel()), 5);
  assert.deepEqual(dto, panel());
  assert.notEqual(dto.builtBuildingIds, panel().builtBuildingIds, 'kopia listy');
});

test('pusta lista budynków i brak luk są poprawne', () => {
  const dto = decodeCityPanelResponse(response(panel({ builtBuildingIds: [], gaps: [] })), 5);
  assert.deepEqual(dto.builtBuildingIds, []);
  assert.deepEqual(dto.gaps, []);
});

test('brak pola cityPanel, obce id i nadmiarowe klucze są błędem', () => {
  assert.throws(() => decodeCityPanelResponse({ contractVersion: 1 }, 5), CityPanelDecodeError);
  assert.throws(() => decodeCityPanelResponse(response(panel()), 6), /żądano 6/);
  assert.throws(() => decodeCityPanelResponse(response({ ...panel(), plony: {} }), 5), CityPanelDecodeError);
  const { gaps, ...missing } = panel();
  assert.throws(() => decodeCityPanelResponse(response(missing), 5), CityPanelDecodeError);
});

test('liczby: ujemna, nieskończona i ułamkowe id są błędem', () => {
  assert.throws(() => decodeCityPanelResponse(response(panel({ population: -1 })), 5), /population/);
  assert.throws(() => decodeCityPanelResponse(response(panel({ rangeRadius: Number.POSITIVE_INFINITY })), 5), /rangeRadius/);
  assert.throws(() => decodeCityPanelResponse(response(panel({ ownerId: 1.5 })), 5), /ownerId/);
  assert.throws(() => decodeCityPanelResponse(response(panel({ hex: { q: 1.5, r: 0 } })), 5), /hex.q/);
  assert.throws(() => decodeCityPanelResponse(response(panel({ garrisonCount: -1 })), 5), /garrisonCount/);
  assert.throws(() => decodeCityPanelResponse(response(panel({ garrisonCount: Number.NaN })), 5), /garrisonCount/);
});

test('garnizon jest liczbą policzoną (0 też), nie luką: nazwy luk go nie zawierają', () => {
  const dto = decodeCityPanelResponse(response(panel({ garrisonCount: 0 })), 5);
  assert.equal(dto.garrisonCount, 0);
  assert.ok(!KNOWN_CITY_PANEL_GAPS.includes('garnizon'));
  assert.deepEqual(dto.gaps, ALL_GAPS);
});

test('budynki: pusty napis jest błędem; luki: nieznana i powtórzona są błędem', () => {
  assert.throws(() => decodeCityPanelResponse(response(panel({ builtBuildingIds: [''] })), 5), /builtBuildingIds/);
  assert.throws(() => decodeCityPanelResponse(response(panel({ gaps: ['zero'] })), 5), /nieznana luka/);
  assert.throws(() => decodeCityPanelResponse(response(panel({ gaps: [GAP_KULTURA, GAP_KULTURA] })), 5), /dwa razy/);
});
