// R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224: decoder and reader of `GetStaticCatalog` (controller/staticCatalogRead.ts).
// Response in the shape of `BridgeResponse.staticCatalog` (camelCase, as Rust gives it); the test values are small, because
// the match of the numbers with the pin is checked by the Rust test (`rust-port/engine/tests/static_catalog_contract.rs`) on the web vectors.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createStaticCatalogReader,
  decodeStaticCatalogResponse,
  STATIC_CATALOG_MAP_GEN_PHASE_KEYS,
  StaticCatalogDecodeError,
} from './staticCatalogRead.ts';
import { getStaticCatalog } from './bridgeTypes.ts';

const GAPS = ['wiki'];

function catalogFixture() {
  return {
    buildings: [{ nazwa: 'Stolarnia' }],
    units: [{ Jednostka: 'Wojownik', 'Rola (linia)': 'Wręcz', 'Super-jednostka': 'NIE', Typ: null }],  // i18n-allow: test input: game unit role value
    tech: { technologie: [{ Technologia: 'Obróbka drewna' }] },  // i18n-allow: test input: game technology name
    terrainImprovements: { _meta: {}, farma: { nazwa: 'Farma', koszt_praca: 20, epoka: 1 } },
    wonders: { _meta: {}, cuda: [] },
    counters: [{ Atakujący: 'Piechota' }],  // i18n-allow: test input: game counter column name
    powerParams: { opcje: { hud_etykieta: { wartosc: 'Moc' } } },
    unitCategory: { Wojownik: 'domyslny' },
    unitCategoryNameOnly: { Wojownik: 'domyslny' },
    techTerrainUnlockLabels: { 'Obróbka drewna': ['Tartak'], Brak: [] },  // i18n-allow: test input: game technology and improvement names
    terrainImprovementWorkCost: { farma: 20 },
    constants: {
      handelSurowceKeys: ['drewno', 'glina'],
      researchQueueMax: 4,
      mapGenPhaseTotal: 10,
      maxProcentNauka: 60,
      minPodzialPracyBudynkiPercent: 50,
      maxPodzialPracyBudynkiPercent: 100,
      maxProcentPuliImperium: 50,
      maxUlepszeniaPracaAutoPercent: 100,
      handelPctStep: 10,
      wyzywienieMin: 0,
      wyzywienieMax: 6,
      wyzywienieStep: 0.5,
      citizenUpkeepRatePerCitizen: 1,
      barbarianCooperationDefaultDurationTurns: 10,
      progDominacjiPower: 0.5,
      zywnoscNaPn: 1,
      progDarRelacja: 30,
      handelZaufaniePerTura: 1,
      tempoGry: {"szybka": 1, "standardowa": 2, "dluga": 4},
      audienceMultiOwnActionIds: ["14"],
      miastoAkcjeDozwolone: ["pokoj", "wasal"],
      mapGenPhaseLabels: Object.fromEntries(STATIC_CATALOG_MAP_GEN_PHASE_KEYS.map((key) => [key, `etap ${key}`])),
    },
    labels: { powerHudLabelPl: 'Moc', podzialPracyPulaLbl: "Ulepszenia (pula)", podzialPracyPulaPelna: "Ulepszenia (pula imperium)", podzialPracyPulaTip: "Pula Pracy imperium — budżet ulepszeń terenu; z tej samej puli finansowane są też cuda na mapie, zakładanie miast, wycinka lasu i utrzymanie ulepszeń surowcowych.", traktatHandlowyLabel: "Traktat handlowy", resourceAccessTradeWithdrawnReason: "Handel dostępem do surowców nieaktualny — wycofany po polityce terytorialnej (SUROW-TERYT)", daninaGenitive: "podatku", resourceKeyLabels: {"drewno": "Drewno", "kamien": "Kamień", "glina": "Glina", "ruda": "Ruda miedzi", "sol": "Sól", "zelazo": "Żelazo", "braz": "Brąz", "cegla": "Cegła", "ceramika": "Ceramika", "kon": "Koń", "owce": "Owce", "lama": "Lama", "trzoda": "Trzoda", "wegiel": "Węgiel", "zloto": "Złoto"}, stockResourceLabels: {"drewno": "Drewno", "kamien": "Kamień", "glina": "Glina", "ruda": "Ruda", "ruda_zelaza": "Ruda żelaza", "ruda_cyny": "Ruda cyny", "cegla": "Cegła", "ceramika": "Ceramika", "braz": "Brąz", "zelazo": "Żelazo", "stal": "Stal", "sol": "Sól", "zloto": "Złoto (surowiec)", "wegiel": "Węgiel", "kon": "Koń"} },  // i18n-allow: test input: game UI labels of the web pin (Polish game data)
    gaps: GAPS,
  };
}

function responseFixture(catalog = catalogFixture(), requestId = 'rid-1') {
  return {
    contractVersion: 1,
    requestId,
    result: { kind: 'state', state: {} },
    staticCatalog: catalog,
  };
}

/** Changes one path of the fixture and checks that the decoder rejects it with the name of the field. */
function assertRejects(mutate, fieldPattern) {
  const catalog = catalogFixture();
  mutate(catalog);
  assert.throws(
    () => decodeStaticCatalogResponse(responseFixture(catalog), 'rid-1'),
    (error) => error instanceof StaticCatalogDecodeError && fieldPattern.test(error.message),
  );
}

test('decodes a valid answer and returns the fields unchanged', () => {
  const decoded = decodeStaticCatalogResponse(responseFixture(), 'rid-1');
  assert.deepEqual(decoded.unitCategory, { Wojownik: 'domyslny' });
  assert.equal(decoded.constants.researchQueueMax, 4);
  assert.equal(decoded.labels.powerHudLabelPl, 'Moc');
  assert.deepEqual(decoded.gaps, GAPS);
  assert.deepEqual(Object.keys(decoded.constants.mapGenPhaseLabels), [...STATIC_CATALOG_MAP_GEN_PHASE_KEYS]);
});

test('rejects a wrong contract, a wrong request id and a missing state', () => {
  assert.throws(() => decodeStaticCatalogResponse(null, 'rid-1'), /invalid response envelope/);
  assert.throws(
    () => decodeStaticCatalogResponse({ ...responseFixture(), contractVersion: 2 }, 'rid-1'),
    /unsupported response version 2/,
  );
  assert.throws(() => decodeStaticCatalogResponse(responseFixture(catalogFixture(), 'inny'), 'rid-1'), /requestId mismatch/);
  assert.throws(
    () => decodeStaticCatalogResponse({ ...responseFixture(), result: { kind: 'render' } }, 'rid-1'),
    /invalid state result/,
  );
  assert.throws(
    () => decodeStaticCatalogResponse({ ...responseFixture(), staticCatalog: undefined }, 'rid-1'),
    /missing staticCatalog/,
  );
});

test('rejects game-data fields of the wrong shape (visibly, without a placeholder)', () => {
  assertRejects((c) => { c.units = { nie: 'lista' }; }, /get_static_catalog: invalid units/);
  assertRejects((c) => { c.buildings = null; }, /invalid buildings/);
  assertRejects((c) => { c.counters = 'x'; }, /invalid counters/);
  assertRejects((c) => { c.terrainImprovements = []; }, /invalid terrainImprovements/);
  assertRejects((c) => { c.wonders = 1; }, /invalid wonders/);
  assertRejects((c) => { c.powerParams = []; }, /invalid powerParams/);
  assertRejects((c) => { c.tech = { brak: [] }; }, /invalid tech/);
});

test('rejects computed values outside the range', () => {
  assertRejects((c) => { c.unitCategory = { Wojownik: 7 }; }, /invalid unitCategory/);
  assertRejects((c) => { c.unitCategoryNameOnly = []; }, /invalid unitCategoryNameOnly/);
  assertRejects((c) => { c.techTerrainUnlockLabels = { Brak: 'Tartak' }; }, /invalid techTerrainUnlockLabels/);
  assertRejects((c) => { c.terrainImprovementWorkCost = { farma: -1 }; }, /invalid terrainImprovementWorkCost/);
  assertRejects((c) => { c.terrainImprovementWorkCost = { farma: Number.NaN }; }, /invalid terrainImprovementWorkCost/);
});

test('rejects constants and labels outside the contract', () => {
  assertRejects((c) => { c.constants.researchQueueMax = 2.5; }, /invalid constants.researchQueueMax/);
  assertRejects((c) => { c.constants.mapGenPhaseTotal = -1; }, /invalid constants.mapGenPhaseTotal/);
  assertRejects((c) => { c.constants.handelSurowceKeys = ['drewno', 7]; }, /invalid constants.handelSurowceKeys/);
  assertRejects((c) => { delete c.constants.mapGenPhaseLabels.starts; }, /invalid constants.mapGenPhaseLabels/);
  assertRejects((c) => { c.constants.mapGenPhaseLabels = { starts: 'a', prep: 'b' }; }, /invalid constants.mapGenPhaseLabels/);
  assertRejects((c) => { delete c.labels.powerHudLabelPl; }, /invalid labels.powerHudLabelPl/);
  assertRejects((c) => { c.gaps = 'wiki'; }, /invalid gaps/);
});

test('rejects constants and labels from the data when the type or range does not match the contract', () => {
  assertRejects((c) => { delete c.constants.maxProcentNauka; }, /invalid constants.maxProcentNauka/);
  assertRejects((c) => { c.constants.progDarRelacja = -5; }, /invalid constants.progDarRelacja/);
  assertRejects((c) => { c.constants.tempoGry = { szybka: '1' }; }, /invalid constants.tempoGry/);
  assertRejects((c) => { c.constants.miastoAkcjeDozwolone = 'pokoj'; }, /invalid constants.miastoAkcjeDozwolone/);
  assertRejects((c) => { c.labels.resourceKeyLabels = { drewno: 3 }; }, /invalid labels.resourceKeyLabels/);
  assertRejects((c) => { delete c.labels.daninaGenitive; }, /invalid labels.daninaGenitive/);
});

test('the GetStaticCatalog command has the bridge shape', () => {
  assert.deepEqual(getStaticCatalog(), { kind: 'get_static_catalog' });
});

test('the reader sends the same envelope as the new game and caches a successful read', async () => {
  const calls = [];
  const transport = {
    source: 'TAURI',
    async invoke(command, args) {
      calls.push({ command, args });
      return responseFixture(catalogFixture(), args.request.requestId);
    },
    listen: async () => () => {},
  };
  const reader = createStaticCatalogReader(transport);
  const first = await reader.load();
  const second = await reader.load();
    assert.equal(calls.length, 1, 'one request per session');
  assert.equal(first, second);
  assert.equal(calls[0].command, 'engine_command');
  assert.equal(calls[0].args.request.contractVersion, 1);
  assert.deepEqual(calls[0].args.request.command, { kind: 'get_static_catalog' });
});

test('after an error the reader retries the request instead of keeping the rejected result', async () => {
  let attempts = 0;
  const transport = {
    source: 'TAURI',
    async invoke(_command, args) {
      attempts += 1;
            if (attempts === 1) throw new Error('bridge unavailable');
      return responseFixture(catalogFixture(), args.request.requestId);
    },
    listen: async () => () => {},
  };
  const reader = createStaticCatalogReader(transport);
    await assert.rejects(reader.load(), /bridge unavailable/);
  const decoded = await reader.load();
  assert.equal(attempts, 2);
  assert.equal(decoded.constants.researchQueueMax, 4);
});
