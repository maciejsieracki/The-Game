// R-CLAUDE-TILE-YIELD-B-20261222: yields in the tile panel from `get_tile_yield` (texts = web pin 07d2fbd72, values = Rust).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createI18n, sourcesFromGlob } from '../i18n/core.ts';
import { decodeTileYieldResponse, loadHexTileYield } from '../controller/hexTileYield.ts';
import { presentHexInfo } from '../controller/hexInfoPresenter.ts';
import { renderHexInfoPanel } from './hexInfoPanel.ts';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const localesDir = new URL('../../../../locales/', import.meta.url);
const glob = {};
for (const lang of readdirSync(localesDir)) {
  for (const f of readdirSync(new URL(`${lang}/`, localesDir)).filter((n) => n.endsWith('.ftl'))) {
    glob[`locales/${lang}/${f}`] = readFileSync(new URL(`${lang}/${f}`, localesDir), 'utf8');
  }
}
const sources = sourcesFromGlob(glob);
const translator = (lang) => {
  const i18n = createI18n(sources, lang);
  return (key, args) => i18n.t(key, args);
};
const t = translator('pl');
const tryTFor = (lang) => { const i18n = createI18n(sources, lang); return (key) => i18n.tryT(key); };
const tryT = tryTFor('pl');

const fixture = JSON.parse(read('../rendering/fixtures/render-session-full.json'));
const W = fixture.map.width;
const HEX = { q: 2, r: 1 };
const at = HEX.r * W + HEX.q;

function rendered({ city = false, fog = 2, hexState = {}, units = [] } = {}) {
  const r = structuredClone(fixture);
  r.frame.fog.state = r.frame.fog.state.map(() => fog);
  r.frame.hexState[at] = { ...r.frame.hexState[at], ...hexState };
  r.frame.cities = city ? [{ id: 7, ownerId: 1, hex: HEX, population: 1 }] : [];
  r.frame.units = units;
  return r;
}

const d = (food, labor, tax) => ({ food, labor, tax });
const total = (o) => ({ food: 0, labor: 0, tax: 0, wood: 0, stone: 0, clay: 0, ore: 0, ironOre: 0, ...o });
/** Forest hex as the engine answers it on the fixture map (`terrain-yields.json`), plus river, sawmill and quarry. */
const dto = (overrides = {}) => ({
  hex: HEX,
  era: 1,
  total: total({ food: 4, labor: 8, tax: 5, wood: 20, stone: 2, clay: 2 }),
  parts: [
    { kind: 'terrain', key: null, delta: d(2, 2, 1) },
    { kind: 'forest', key: null, delta: d(-1, 3, 2) },
    { kind: 'river', key: null, delta: d(3, 2, 2) },
    { kind: 'improvement', key: 'tartak', delta: d(0, 1, 0) },
  ],
  production: [{ improvementKey: 'kamieniolom', resourceKey: 'kamien', amount: 50 }],
  ...overrides,
});
const answer = (tileYield) => ({ contractVersion: 1, requestId: 'r', result: { kind: 'state', state: {} }, tileYield });

const { document } = new JSDOM('<!doctype html><body></body>').window;
const all = (root, role) => [...root.querySelectorAll(`[data-role="${role}"]`)].map((n) => n.textContent);
const one = (root, role) => all(root, role)[0] ?? null;
const panelFor = (data, opts = {}, extra = {}) =>
  renderHexInfoPanel(document, { hex: HEX, rendered: rendered(opts), tileYield: { status: 'ok', data }, t, tryT, ...extra });

test('get_tile_yield: one command for the hex, decoded as sent by the engine', async () => {
  const log = [];
  const result = await loadHexTileYield({ send: async (c) => { log.push(c); return answer(dto()); } }, HEX);
  assert.deepEqual(log, [{ kind: 'get_tile_yield', q: 2, r: 1 }]);
  assert.deepEqual(result, { status: 'ok', data: dto() });
});

test('get_tile_yield: malformed answers and engine rejections become the error state', async () => {
  const bad = [
    {},
    answer({ ...dto(), extra: 1 }),
    answer(dto({ hex: { q: 0, r: 0 } })),
    answer(dto({ total: total({ food: Number.NaN }) })),
    answer(dto({ parts: [] })),
    answer(dto({ parts: [{ kind: 'sea', key: null, delta: d(0, 0, 0) }] })),
    answer(dto({ parts: [{ kind: 'terrain', key: 'x', delta: d(0, 0, 0) }] })),
    answer(dto({ production: [{ improvementKey: 'kamieniolom', resourceKey: 'kamien' }] })),
  ];
  for (const response of bad) assert.throws(() => decodeTileYieldResponse(response, HEX), /tileYield/);
  const rejected = await loadHexTileYield(
    { send: async () => { throw { code: 'engine_rejected', message: 'hex (2,1) is not on the map' }; } }, HEX);
  assert.deepEqual(rejected, { status: 'error', message: 'hex (2,1) is not on the map' });
  const fraction = await loadHexTileYield({ send: async () => assert.fail('no command') }, { q: 1.5, r: 0 });
  assert.equal(fraction.status, 'error');
});

test('panel: breakdown, total and footnote with the web texts and the engine values', () => {
  const panel = panelFor(dto(), { hexState: { ulepszenie: 'tartak', ulepszenia: ['tartak', 'kamieniolom'] } });
  assert.equal(one(panel, 'hex-yield-head'), 'Plony miasta — rozbicie (przy 👤)');
  // Forest tax is +2 (terrain-yields.json through the bridge), not the web constant FOREST_BONUS.handel = -1.
  assert.equal(one(panel, 'hex-yield-food'), 'Żywność 4 (Żywność: 2 -1 las +3 rzeka · przy 👤)');
  assert.equal(one(panel, 'hex-yield-labor'), 'Praca 8 (Praca: 2 +3 las +2 rzeka +1 Tartak (postawione) · przy 👤)');
  assert.equal(one(panel, 'hex-yield-tax'), 'Podatek 5 (Podatek: 1 +2 las +2 rzeka · przy 👤)');
  assert.equal(one(panel, 'hex-yield-total'), 'Razem (miasto): Żywność 4 · Praca 8 · Podatek 5');
  assert.match(one(panel, 'hex-yield-foot'), /^Żywność · Praca · Podatek → ekonomia miasta \(przy 👤\)\./);
  assert.equal(one(panel, 'hex-built-head'), 'Ulepszenia postawione:');
  assert.deepEqual(all(panel, 'hex-built-improvement'), [
    'Tartak (postawione) → plony miasta: Praca 1',
    'Kamieniołom (postawione)+50 Kamień/t→ plony miasta: —',
  ]);
  assert.equal(one(panel, 'hex-improvement'), null, 'the raw improvement row is replaced');
  assert.equal(one(panel, 'hex-terrain-resource'), null, 'terrain resources need a worked hex');
});

test('panel: the sum is the engine total, not the sum of the lines (engine clamps at 0)', () => {
  const panel = panelFor(dto({
    total: total({ food: 0, labor: 4, tax: 2 }),
    parts: [{ kind: 'terrain', key: null, delta: d(0, 1, 0) }, { kind: 'forest', key: null, delta: d(-1, 3, 2) }],
    production: [],
  }));
  assert.equal(one(panel, 'hex-yield-food'), 'Żywność 0 (Żywność: 0 -1 las · przy 👤)');
  assert.equal(one(panel, 'hex-yield-total'), 'Razem (miasto): Praca 4 · Podatek 2');
});

test('panel: terrain resources on the city centre; useless hex; bare terrain', () => {
  const city = panelFor(dto(), { city: true });
  assert.equal(one(city, 'hex-terrain-resources-head'), 'Surowce z terenu (przy 👤)');
  assert.deepEqual(all(city, 'hex-terrain-resource'), ['+20 Drewno/t · przy 👤', '+2 Kamień/t · przy 👤', '+2 Glina/t · przy 👤']);
  const useless = panelFor(dto({ total: total({}), parts: [{ kind: 'terrain', key: null, delta: d(0, 0, 0) }], production: [] }));
  assert.equal(one(useless, 'hex-yield-none'), 'Plony 0 — nieużyteczne');
  assert.equal(one(useless, 'hex-yield-total'), 'Razem (miasto): 0');
  assert.equal(one(useless, 'hex-no-improvement'), 'Ulepszenie: brak — goły teren');
});

test('panel: English texts, icons in the web places, unknown keys fall back to the raw key', () => {
  const icon = (id) => `<svg data-icon="${id}"></svg>`;
  const data = dto({ production: [{ improvementKey: 'nowe', resourceKey: 'mithril', amount: 3 }] });
  const panel = panelFor(data, {}, { t: translator('en'), tryT: tryTFor('en'), icon });
  assert.equal(one(panel, 'hex-yield-head'), 'City yields — breakdown (with 👤)');
  assert.equal(one(panel, 'hex-yield-food'), ' Food 4 ( Food: 2 -1 forest +3 river · with 👤)');
  assert.deepEqual([...panel.querySelectorAll('[data-role="hex-yield-total"] svg')].map((n) => n.dataset.icon), ['food', 'labor', 'tax']);
  assert.ok(all(panel, 'hex-built-improvement').some((row) => row.startsWith('nowe (built) +3 mithril/turn')));
  assert.doesNotMatch(panel.textContent, /\[tile-/);
});

test('panel: engine error is shown; without tileYield nothing is guessed', () => {
  const panel = renderHexInfoPanel(document, {
    hex: HEX, rendered: rendered({ hexState: { ulepszenie: 'tartak' } }), t, tryT, tileYield: { status: 'error', message: 'boom' },
  });
  assert.equal(one(panel, 'hex-yield-error'), 'Nie udało się pobrać plonów: boom');
  assert.equal(one(panel, 'hex-yields'), null);
  assert.equal(one(panel, 'hex-improvement'), 'tartak');
  assert.equal(one(renderHexInfoPanel(document, { hex: HEX, rendered: rendered(), t, tryT }), 'hex-yields'), null);
});

const unit = { id: 1, ownerId: 1, typeId: 'wojownik', hex: HEX, hp: 8 };
const engine = (log) => async (command) => {
  log.push(command.kind);
  if (command.kind === 'get_tile_yield') return answer(dto());
  return { fieldPower: { units: [{ unitId: 1, power: { attack: 3, defense: 4, total: 7 } }] } };
};
const present = (over) => {
  const container = document.createElement('div');
  const log = [];
  const done = presentHexInfo({
    doc: document, container, hex: HEX, rendered: rendered({ units: [unit] }), send: engine(log), t, tryT, isCurrent: () => true, ...over,
  });
  return { container, log, done };
};

test('presenter: panel at once, then yields and field power from the engine', async () => {
  const { container, log, done } = present({});
  assert.equal(one(container, 'hex-yields'), null);
  assert.ok(one(container, 'hex-units'));
  await done;
  assert.deepEqual(log, ['get_tile_yield', 'get_field_power']);
  assert.ok(one(container, 'hex-yields'));
  assert.equal(one(container, 'hex-field-power'), 'Atak 3 · Obrona 4 · Razem 7');
});

test('presenter: stale selection is dropped; unexplored or off-map hex sends nothing', async () => {
  const stale = present({ isCurrent: () => false });
  await stale.done;
  assert.equal(one(stale.container, 'hex-yields'), null);
  assert.equal(one(stale.container, 'hex-field-power'), null);
  for (const over of [{ rendered: rendered({ fog: 0, units: [unit] }) }, { hex: { q: 99, r: 0 } }]) {
    const hidden = present(over);
    await hidden.done;
    assert.deepEqual(hidden.log, []);
    assert.equal(one(hidden.container, 'hex-yields'), null);
  }
});

test('locales: pl and en carry the same tile keys, with a name for every improvement of the engine data', () => {
  const keys = (lang) => read(`../../../../locales/${lang}/common.ftl`).split('\n')
    .filter((l) => l.startsWith('tile-')).map((l) => l.split(' = ')[0]);
  assert.deepEqual(keys('pl'), keys('en'));
  const data = JSON.parse(read('../../../../rust-port/engine/data/terrain-improvements.json'));
  for (const [key, row] of Object.entries(data)) {
    if (!key.startsWith('_')) assert.equal(t(`tile-improvement-${key}`), row.nazwa);
  }
});
