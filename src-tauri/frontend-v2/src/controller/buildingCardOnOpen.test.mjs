// R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (round 6): a building card opened outside the city panel fetches its
// values itself. The engine side is installed by `createCityPanelHost` (called once per window by main.ts); every entry
// below builds the card through the real UI code, and no city panel is ever opened.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after, beforeEach } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const W = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement', 'HTMLButtonElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getContext = () => null;

const SRC = fileURLToPath(new URL('..', import.meta.url));
const OUT = mkdtempSync(join(tmpdir(), 'building-card-on-open-'));
after(() => rmSync(OUT, { recursive: true, force: true }));
const MODULES = [
  'controller/staticCatalog.ts', 'controller/mockCatalog.ts', 'controller/entityCardRules.ts',
  'controller/cityPanelHost.ts', 'ui/entityCards/renderer.ts', 'ui/techDiscoveryNotice.ts',
];
await bundle(MODULES.map((m) => join(SRC, m)), OUT);
const load = (m) => import(pathToFileURL(join(OUT, m.replace(/\.ts$/, '.js'))).href);

// The catalog goes first: the card modules read it while they are evaluated.
const [catalog, mock] = await Promise.all([load(MODULES[0]), load(MODULES[1])]);
const building = (id, extra = {}) => ({
  id, nazwa: id, kategoria: 'wojsko', epokaWejscia: 1, maksPoziom: 1, wielokrotny: false, techUnlock: null, wymagania: null,
  baza: { praca: 2 }, przyrost: {}, przyrostKosztu: 0, przyrostUtrzymania: 0, nazwyPoziomow: [id], ...extra,
});
catalog.installStaticCatalog({
  ...mock.MOCK_STATIC_CATALOG,
  buildings: [building('koszary', { techUnlock: 'Smelting' }), building('arsenal', { upgradeFrom: 'koszary' })],
  tech: { technologie: [{ Technologia: 'Smelting' }] },
});
const rules = await load(MODULES[2]);
const host = await load(MODULES[3]);
const renderer = await load(MODULES[4]);
const notice = await load(MODULES[5]);

const ENGINE_RULES = {
  zadowolenieAtDisplayLevel: null, zadowolenieScale: [], gaps: [], yieldAtDisplayLevel: { praca: 4 }, yieldScale: {},
  mnoznikRole: null, cumulativeMnoznik: 0, structuralDefenseLine: null, workCost: 7, stockCost: { drewno: 3 },
  upkeepGold: 2, upkeepResources: {}, resourceLabels: { drewno: 'Drewno' },
};

const engine = { generation: 1, sent: [], answer: () => ENGINE_RULES };
host.createCityPanelHost({
  transport: { listen: async () => () => {}, invoke: async () => {} },
  sessionGeneration: () => engine.generation,
  send: async (command) => {
    engine.sent.push(command);
    assert.equal(command.kind, 'get_building_card_rules');
    return { sessionGeneration: engine.generation, buildingCardRules: engine.answer(command) };
  },
});

const settle = () => new Promise((done) => setTimeout(done, 20));
beforeEach(() => {
  notice.hideTechDiscoveryNotice();
  // Close the dialogs through their backdrop: the renderer keeps its own stack of them.
  for (const backdrop of document.querySelectorAll('.entity-card-backdrop')) click(backdrop);
  document.body.replaceChildren();
  rules.clearBuildingCardRulesCache();
  engine.sent.length = 0;
  engine.answer = () => ENGINE_RULES;
  engine.generation += 1;
});

const values = (card, key) => Array.from(card.querySelectorAll(`[data-section-key="${key}"] .entity-card-row-value`),
  (node) => node.textContent);
const cards = (id) => Array.from(document.querySelectorAll(`.entity-card[data-entity-kind="building"][data-entity-id="${id}"]`));
/** The card of `id` shows the engine values and no unknown marker in any of the value sections. */
function assertFilled(id) {
  const [card, ...more] = cards(id);
  assert.ok(card && more.length === 0, `one card of ${id}`);
  assert.match(values(card, 'cost-build')[0], /^7 /);
  assert.match(values(card, 'cost-upkeep')[0], /^2 /);
  assert.ok(values(card, 'yield').some((v) => v.startsWith('+4 ')), 'yield from the engine');
  for (const key of ['yield', 'cost-build', 'cost-upkeep']) {
    assert.ok(!values(card, key).includes('—'), `no unknown marker in ${key} of ${id}`);
  }
}
const click = (node) => node.dispatchEvent(new W.MouseEvent('click', { bubbles: true }));

test('entry: dialog (openEntityCard) shows the unknown marker, then the engine values', async () => {
  renderer.openEntityCard('building', 'koszary', { mode: 'dialog' });
  assert.equal(values(cards('koszary')[0], 'cost-build')[0], '—', 'explicit state before the answer');
  await settle();
  assertFilled('koszary');
  // The engine numbers the human seat 1; the web adapter passes 0 for the preview without a city.
  assert.deepEqual(engine.sent, [{ kind: 'get_building_card_rules', building_id: 'koszary', display_level: 1, has_city: false, owner_id: 1 }]);
});

test('entry: inline card', async () => {
  const container = document.body.appendChild(document.createElement('div'));
  renderer.openEntityCard('building', 'koszary', { mode: 'inline', container });
  await settle();
  assertFilled('koszary');
});

test('entry: hover card', async () => {
  const anchor = document.body.appendChild(document.createElement('div'));
  renderer.openEntityCard('building', 'koszary', { mode: 'hover', container: anchor });
  anchor.dispatchEvent(new W.MouseEvent('mouseenter'));
  await new Promise((done) => setTimeout(done, 320));
  assertFilled('koszary');
});

test('entry: link to the previous level from another building card', async () => {
  renderer.openEntityCard('building', 'arsenal', { mode: 'dialog' });
  await settle();
  click(cards('arsenal')[0].querySelector('[data-entity-id="koszary"]'));
  await settle();
  assertFilled('koszary');
  assertFilled('arsenal');
});

test('entry: building link on a technology card', async () => {
  renderer.openEntityCard('technology', 'smelting', { mode: 'dialog' });
  const link = document.querySelector('.entity-card [data-entity-kind="building"][data-entity-id="koszary"]');
  assert.ok(link, 'the technology card links the building');
  click(link);
  await settle();
  assertFilled('koszary');
});

test('entry: side card of the tech discovery notice keeps its close button', async () => {
  notice.showTechDiscoveryNotice({ techName: 'Smelting', eraIndex: 1, kind: 'completion' });
  const link = document.querySelector('.entity-card [data-entity-kind="building"][data-entity-id="koszary"]');
  assert.ok(link, 'the notice links the building');
  click(link);
  assert.ok(document.querySelector('.tdn-side-card'), 'side card');
  await settle();
  assertFilled('koszary');
  assert.ok(document.querySelector('.tdn-side-card .tdn-entity-close'), 'close button stays');
});

test('a second opening reads the cache; another game asks again', async () => {
  renderer.openEntityCard('building', 'koszary')();
  await settle();
  const dismiss = renderer.openEntityCard('building', 'koszary');
  assertFilled('koszary');
  assert.equal(engine.sent.length, 1);
  dismiss();
  engine.generation += 1;
  renderer.openEntityCard('building', 'koszary');
  assert.equal(values(cards('koszary')[0], 'cost-build')[0], '—', 'values of another game are not shown');
  await settle();
  assert.equal(engine.sent.length, 2);
  assertFilled('koszary');
});

test('no engine answer: the marker stays and the next opening asks again', async () => {
  engine.answer = () => undefined;
  const dismiss = renderer.openEntityCard('building', 'koszary');
  await settle();
  assert.equal(values(cards('koszary')[0], 'cost-build')[0], '—');
  dismiss();
  engine.answer = () => ENGINE_RULES;
  renderer.openEntityCard('building', 'koszary');
  await settle();
  assertFilled('koszary');
});

/** Engine values that tell the queries apart: the city card gets 101, the preview without a city 7. */
const byQuery = (command) => ({ ...ENGINE_RULES, workCost: command.has_city ? 101 : 7 });
const CITY_L3 = { hasCity: true, displayLevel: 3, buildCostPace: 'niski', difficulty: 'normal', ownerId: 1 };
const costs = () => cards('koszary').map((card) => values(card, 'cost-build')[0].split(' ')[0]);
const inline = (city) => {
  const container = document.body.appendChild(document.createElement('div'));
  renderer.openEntityCard('building', 'koszary', { mode: 'inline', container, ctx: city ? { city } : {} });
};

test('a card left without values never gets the answer of another query', async () => {
  engine.answer = () => undefined;
  inline(CITY_L3);
  await settle();
  engine.answer = byQuery;
  inline(null);
  await settle();
  assert.deepEqual(costs(), ['—', '7']);
  inline(CITY_L3); // the same query asks again and fills both cards built with it
  await settle();
  assert.deepEqual(costs(), ['101', '7', '101']);
});

test('two cards with different states built in one task each get their own values', async () => {
  engine.answer = byQuery;
  inline(CITY_L3);
  inline(null);
  await settle();
  assert.deepEqual(costs(), ['101', '7']);
});
