// R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (runda 3): the building card reads engine values only from the cache
// filled by the city panel prefetch. No entry = explicit "no value", never a number from a mock.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after } from 'node:test';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { bundle } from '../../tools/dom-harness/build.mjs';

const SRC = fileURLToPath(new URL('..', import.meta.url));
const OUT = mkdtempSync(join(tmpdir(), 'building-card-rules-'));
after(() => rmSync(OUT, { recursive: true, force: true }));

const MODULES = ['controller/staticCatalog.ts', 'controller/mockCatalog.ts', 'controller/entityCardRules.ts', 'ui/entityCards/buildingAdapter.ts'];
await bundle(MODULES.map((m) => join(SRC, m)), OUT);
const load = (m) => import(pathToFileURL(join(OUT, m.replace(/\.ts$/, '.js'))).href);
// The catalog goes first: the adapter reads it while it is evaluated.
const [catalog, mock, rules] = await Promise.all(MODULES.slice(0, 3).map(load));
// One fixture building: the mock catalog has none. Fields are those the adapter reads from `buildings.json`.
const building = {
  id: 'koszary', nazwa: 'Koszary', kategoria: 'wojsko', epokaWejscia: 1, maksPoziom: 2, wielokrotny: false,
  techUnlock: null, wymagania: null, baza: { praca: 2, zadowolenie: 1 }, przyrost: { praca: 1 },
  przyrostKosztu: 1, przyrostUtrzymania: 1, nazwyPoziomow: ['Koszary', 'Koszary II'],
};
catalog.installStaticCatalog({ ...mock.MOCK_STATIC_CATALOG, buildings: [building] });
const adapter = (await load(MODULES[3])).buildingAdapter;

const cityState = { hasCity: true, displayLevel: 1, buildCostPace: 'niski', difficulty: 'normal', ownerId: 1 };

/** Engine answer for one query (all fields of `BuildingCardRulesDto`). */
const ENGINE_RULES = {
  zadowolenieAtDisplayLevel: 1,
  zadowolenieScale: [1, 2],
  gaps: ['civBonusy'],
  yieldAtDisplayLevel: { praca: 4 },
  yieldScale: {},
  mnoznikRole: null,
  cumulativeMnoznik: 0,
  structuralDefenseLine: null,
  workCost: 7,
  stockCost: { drewno: 3 },
  upkeepGold: 2,
  upkeepResources: {},
  resourceLabels: { drewno: 'Drewno' },
};

const sectionRows = (card, key) => card.sections.find((s) => s.key === key).rows;

test('empty cache gives no value, not a number', () => {
  rules.clearBuildingCardRulesCache();
  assert.equal(rules.buildingCardRules(building.id, cityState), null);
  const card = adapter(building, { city: cityState });
  // One explicit row for the whole yield section: no engine value, so no number and no fallback zero.
  assert.equal(sectionRows(card, 'yield').length, 1);
  assert.equal(sectionRows(card, 'yield')[0].value, '—');
  assert.equal(sectionRows(card, 'cost-build')[0].value, '—');
  assert.equal(sectionRows(card, 'cost-upkeep')[0].value, '—');
  assert.ok(!sectionRows(card, 'cost-build').some((r) => r.value.startsWith('0 ')), 'no zero from a mock');
});

test('primed cache feeds the card values from the engine answer', () => {
  rules.setBuildingCardRulesCache([{ buildingId: building.id, hasCity: true, displayLevel: 1, ownerId: 1, rules: ENGINE_RULES }]);
  assert.deepEqual(rules.buildingCardRules(building.id, cityState), ENGINE_RULES);
  const card = adapter(building, { city: cityState });
  assert.match(sectionRows(card, 'cost-build')[0].value, /^7 /);
  assert.match(sectionRows(card, 'cost-upkeep')[0].value, /^2 /);
  assert.match(sectionRows(card, 'cost-build').at(-1).value, /^3 /, 'stock cost from engine');
  assert.ok(sectionRows(card, 'yield').some((r) => r.value.startsWith('+4 ')), 'praca from engine');
});

test('a different display level or owner is a different query: no entry', () => {
  rules.setBuildingCardRulesCache([{ buildingId: building.id, hasCity: true, displayLevel: 1, ownerId: 1, rules: ENGINE_RULES }]);
  assert.equal(rules.buildingCardRules(building.id, { ...cityState, displayLevel: 2 }), null);
  assert.equal(rules.buildingCardRules(building.id, { ...cityState, ownerId: 2 }), null);
  assert.equal(rules.buildingCardRules(building.id, { ...cityState, hasCity: false }), null);
});

test('clearing the cache removes every entry', () => {
  rules.setBuildingCardRulesCache([{ buildingId: building.id, hasCity: true, displayLevel: 1, ownerId: 1, rules: ENGINE_RULES }]);
  rules.clearBuildingCardRulesCache();
  assert.equal(rules.buildingCardRules(building.id, cityState), null);
});

test('setting the cache replaces the previous entries as a whole', () => {
  rules.setBuildingCardRulesCache([{ buildingId: building.id, hasCity: true, displayLevel: 1, ownerId: 1, rules: ENGINE_RULES }]);
  rules.setBuildingCardRulesCache([]);
  assert.equal(rules.buildingCardRules(building.id, cityState), null);
});

// R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (round 4, findings 2 and 6): the happiness row and its scale come from the
// engine's `zadowolenieAtDisplayLevel` / `zadowolenieScale`, never from the yield rule `yieldAtDisplayLevel.zadowolenie`.
test('happiness row reads zadowolenieAtDisplayLevel, not the yield rule for zadowolenie', () => {
  const happinessRules = { ...ENGINE_RULES, zadowolenieAtDisplayLevel: 3, zadowolenieScale: [3, 4], yieldAtDisplayLevel: { praca: 4, zadowolenie: 9 } };
  rules.setBuildingCardRulesCache([{ buildingId: building.id, hasCity: true, displayLevel: 1, ownerId: 1, rules: happinessRules }]);
  const yieldRows = sectionRows(adapter(building, { city: cityState }), 'yield');
  const happinessRow = yieldRows.find((r) => r.value.startsWith('+3 '));
  assert.ok(happinessRow, 'happiness row shows the engine value 3');
  assert.equal(yieldRows.some((r) => r.value.startsWith('+9 ')), false, 'no value from the yield rule 9');
  const scaleRow = yieldRows.find((r) => r.value === 'L1: +3 · L2: +4');
  assert.ok(scaleRow, 'happiness scale comes from zadowolenieScale');
});

test('happiness row is omitted when the engine gives no happiness for the building', () => {
  const noHappiness = { ...ENGINE_RULES, zadowolenieAtDisplayLevel: null, zadowolenieScale: [], yieldAtDisplayLevel: { praca: 4, zadowolenie: 9 } };
  rules.setBuildingCardRulesCache([{ buildingId: building.id, hasCity: true, displayLevel: 1, ownerId: 1, rules: noHappiness }]);
  const yieldRows = sectionRows(adapter(building, { city: cityState }), 'yield');
  assert.equal(yieldRows.some((r) => r.value.startsWith('+9 ')), false, 'no value from the yield rule 9');
  assert.equal(yieldRows.some((r) => r.value.startsWith('+0 ')), false, 'no zero standing in for the value');
});
