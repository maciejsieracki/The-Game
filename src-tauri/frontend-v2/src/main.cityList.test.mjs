// D2-67: the list of the player's cities in the real main.ts. main.ts is bundled
// and run in jsdom; only the wizard and the Rust side are fake. The city-list medallion is clicked, the list is built from
// the answers of the fake engine (`get_state`, `render_session`). Web lines: gra/src/main.ts @07d2fbd72.
import { staticCatalogFixture } from './controller/staticCatalogFixture.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test, { afterEach } from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';
import { EMPTY_CITY, UI_PARAMS } from './cityPanel.fixture.mjs';
import { DIPLO_STEPS, diploStep } from './diploList.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-city-list-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));

const W = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement', 'getComputedStyle']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => {} });
W.document.hasFocus = () => true;

const NOBODY = DIPLO_STEPS[0].name;
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: UI_PARAMS,
  constants: {
    newGameDefaultPlayerCivId: 'rzymianie', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};
const COLS = 140;
const ROWS = 70;
const HOME = { q: 126, r: 63 };
const OSTIA = { q: 130, r: 66 };
const ATHENS = { q: 57, r: 54 };
/** Two cities of the player (the first one is the capital), one of a foreign owner; the two units of the garrison. */
const CITIES = [
  { id: 10, ownerId: 1, name: 'Rzym', population: 3, isCapital: true, position: { x: HOME.q, y: HOME.r }, prod: 'Stolarnia' },
  { id: 11, ownerId: 1, name: 'Ostia', population: 1, isCapital: false, position: { x: OSTIA.q, y: OSTIA.r }, prod: null },
  { id: 12, ownerId: 2, name: 'Ateny', population: 5, isCapital: true, position: { x: ATHENS.q, y: ATHENS.r }, prod: 'Mur' },
];
const UNITS = [
  { id: 1, ownerId: 1, hex: HOME, inGarnizon: true },
  { id: 2, ownerId: 1, hex: HOME, inGarnizon: true },
  { id: 3, ownerId: 1, hex: { q: 120, r: 60 }, inGarnizon: false },
  // On the hex of Rzym but not in the garrison, and a foreign unit in the garrison flag: neither counts.
  { id: 4, ownerId: 1, hex: HOME, inGarnizon: false },
  { id: 5, ownerId: 2, hex: HOME, inGarnizon: true },
];
const rust = {
  generation: 0, turn: 1, cities: CITIES, calls: [], inputs: [], listeners: new Map(), hold: {}, refuse: null,
};
const state = () => ({
  sessionId: `s-${rust.generation}`, turn: rust.turn, map: { width: COLS, height: ROWS, tileCount: COLS * ROWS },
  params: { civId: 'rzymianie', civName: 'Rzymianie', unsupportedFeatures: [] }, selectedUnitId: null,
  units: UNITS.map((u) => ({ id: u.id, ownerId: u.ownerId, position: { x: u.hex.q, y: u.hex.r }, movement: 2, movementMax: 2 })),
  cities: rust.cities.map(({ prod, ...city }) => city),
  startPlan: { playerStartHex: { x: HOME.q, y: HOME.r }, playerStartCityName: 'Rzym', aiOwners: [] },
});
const hexes = Array.from({ length: COLS * ROWS }, (_, i) => ({
  coord: { q: i % COLS, r: Math.floor(i / COLS) }, terenBazowy: 'laka', rzekaKrawedzie: [],
}));
const rendered = (sessionGeneration) => ({
  sessionGeneration,
  map: { width: COLS, height: ROWS, seed: 1, hexes, rivers: [], riverRenderPaths: [] },
  frame: {
    turn: rust.turn,
    viewer: { ownerId: 1, fogActive: true },
    fog: { state: hexes.map(({ coord: { q, r } }) => (q === HOME.q && r === HOME.r) || (q === OSTIA.q && r === OSTIA.r) ? 2 : 0) },
    hexState: [],
    owners: [{ ownerId: 1, color: 0x3b7dd8 }, { ownerId: 2, color: 0xd83b3b }],
    units: UNITS.map((u) => ({
      id: u.id, ownerId: u.ownerId, typeId: 'Wojownik', hex: u.hex, ruchMax: 2, ruchLeft: 2, hp: 10, hpMax: 10,
      inGarnizon: u.inGarnizon, isGeneral: false,
    })),
    cities: rust.cities.map((c) => ({
      id: c.id, ownerId: c.ownerId, hex: c.position, name: c.name, population: c.population,
      badge: { prodItemName: c.prod, isCapital: c.isCapital },
    })),
  },
});
function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  if (command.kind === rust.refuse) throw new Error(`refused ${command.kind}`);
  if (command.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (command.kind === 'get_static_catalog') extra.staticCatalog = staticCatalogFixture();
  else if (command.kind === 'create_session' || command.kind === 'load_game') Object.assign(rust, { generation: rust.generation + 1, turn: 1 });
  else if (command.kind === 'save_game') extra.saveGame = '{"save":1}';
  else if (command.kind === 'advance_turn') rust.turn += 1;
  else if (command.kind === 'get_diplo_list') extra.diploList = structuredClone(diploStep(NOBODY).diploList);
  else if (command.kind === 'get_city_panel') {
    const city = rust.cities.find((c) => c.id === command.city_id) ?? rust.cities[0];
    extra.cityPanel = { ...EMPTY_CITY.game.cityPanel, cityId: city.id, name: city.name, ownerId: city.ownerId,
      hex: city.position, population: city.population };
  } else assert.ok(['get_state', 'clear_selection', 'select_unit'].includes(command.kind), command.kind);
  return { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
}
W.__TAURI__ = {
  event: {
    async listen(name, handler) {
      rust.listeners.set(name, [...rust.listeners.get(name) ?? [], handler]);
      return () => {};
    },
  },
  core: {
    async invoke(command, args) {
      if (command === 'get_language_setting') return 'pl';
      if (command === 'set_language_setting') return args.language;
      if (command === 'get_map_view' || command === 'focus_map3d') return { available: true, stored: '3d', view: '3d' };
      if (command === 'gpu3d_input') { rust.inputs.push(structuredClone(args.input)); return null; }
      const kind = command === 'render_session' ? command : args.request.command.kind;
      rust.calls.push(kind);
      const answer = command === 'render_session' ? rendered(args.sessionGeneration) : engineCommand(args.request);
      await rust.hold[kind]?.shift();
      return answer;
    },
  },
};
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

const $ = (selector) => W.document.querySelector(selector);
const $$ = (selector) => [...W.document.querySelectorAll(selector)];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(what, predicate) {
  for (let i = 0; i < 600; i += 1) {
    if (predicate()) return;
    await wait(5);
  }
  assert.fail(`timeout: ${what}`);
}
const emit = (name, payload) => { for (const handler of rust.listeners.get(name) ?? []) handler({ payload: structuredClone(payload) }); };
/** What `action` did, after everything it started has settled. */
async function effect(action) {
  Object.assign(rust, { calls: [], inputs: [] });
  await action();
  await wait(40);
  return { calls: rust.calls, inputs: rust.inputs };
}
const list = () => $('.civ-city-list-hud.open');
const armies = () => $('.civ-army-list-hud.open');
const diplo = () => $('.civ-diplo-list-hud.open');
const medallion = (act = 'cities') => $(`.civ-map-toolbar [data-act="${act}"]`);
const rows = () => $$('.civ-city-list-hud.open .sl-item');
const nameIn = (row) => row.querySelector('.sl-name').textContent;
const row = (name) => rows().find((r) => nameIn(r) === name);
const session = () => ({ sessionGeneration: rust.generation });
const press = (key, code = key, target = W.document.activeElement ?? W.document.body) => target.dispatchEvent(
  new W.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }),
);
async function rebuilt(action) {
  const before = $('#app > section');
  action();
  await until('new view', () => $('#app > section') !== before && $('.civ-map-toolbar'));
  await wait(30);
}
const newGame = () => rebuilt(() => { void globalThis.__flowConfig.onStart({ civId: 'rzymianie' }); });
/** A game with the list closed. */
async function start() {
  rust.cities = CITIES;
  await newGame();
}
async function open() {
  medallion().click();
  await until('city list', list);
  await wait(20);
}
/** Every test starts with the list closed: a list left open by one test is not the business of the next one. */
afterEach(async () => {
  if (list()) {
    medallion().click();
    await wait(40);
  }
});
const NOT_FOR_THE_PLAYER = /undefined|NaN|null|GAP_|clhd-|bpan-|mtb-/;

test('start: before a game nothing is mounted or read', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  const button = () => $$('button').find((b) => b.textContent === 'Nowa gra');
  await until('start screen', button);
  assert.ok(!rust.calls.includes('get_state'));
  assert.equal(medallion(), null);
  button().click();
  await until('wizard', () => globalThis.__flowConfig);
});

test('the medallion: web place and title; closed at the start; the list is read only when it opens', async () => {
  await start();
  assert.deepEqual($$('.civ-map-toolbar .tb').filter((b) => b.style.visibility !== 'hidden').map((b) => [b.dataset.act, b.title]),
    [['cities', 'Miasto — lista i produkcja'], ['diplo', 'Dyplomacja'], ['army', 'Wojsko']]);
  assert.equal(list(), null);
  assert.ok(!medallion().classList.contains('on'));
  const { calls } = await effect(open);
  assert.deepEqual(calls, ['clear_selection', 'get_state', 'render_session']);
  assert.ok(medallion().classList.contains('on'), 'the medallion shows the open list');
});

test('the rows: only the player cities, in the order of the engine, with the garrison, the capital and the production', async () => {
  await start();
  await open();
  assert.deepEqual(rows().map(nameIn), ['Rzym', 'Ostia'], 'the city of the foreign owner is left out');
  const rzym = row('Rzym');
  assert.match(rzym.textContent, /Rzym.*stolica.*3 mieszk\..*Garnizon: 2/s);
  assert.match(rzym.querySelector('.sl-meta').textContent, /3 mieszk\./);
  assert.match(row('Ostia').textContent, /1 mieszk\./);
  assert.doesNotMatch(row('Ostia').textContent, /Garnizon|stolica/, 'no garrison without units inside, no capital badge');
  assert.match(list().querySelector('.cl-sum').textContent, /4 mieszk\./, 'total population of the player');
  assert.doesNotMatch(list().outerHTML.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, ''), NOT_FOR_THE_PLAYER);
});

test('the second press closes the list; the medallion goes back to its closed state', async () => {
  await start();
  await open();
  await effect(() => medallion().click());
  assert.equal(list(), null);
  assert.ok(!medallion().classList.contains('on'));
});

test('a press on a row closes the list and opens the city panel of that city', async () => {
  await start();
  await open();
  Object.assign(rust, { calls: [] });
  row('Ostia').click();
  await until('the panel of the city is read', () => rust.calls.includes('get_city_panel'));
  assert.equal(list(), null, 'the list closes, as in the web (dismissMapOverlayModes)');
  // The army list cannot be open while the city list is (see the test below), so this is a guard, not a proof of
  // `hideLists` in `openCity`: removing that call changes nothing observable.
  assert.equal(armies(), null, 'the army list is closed too');
});


test('the end of the turn with N: the open list is read again and shows the new values, and stays open', async () => {
  await start();
  await open();
  CITIES[0].population = 4;
  try {
    const { calls } = await effect(() => press('n', 'KeyN', W.document.body));
    assert.ok(calls.includes('advance_turn'), 'the turn ends');
    await until('the new population', () => row('Rzym') && /4 mieszk\./.test(row('Rzym').textContent));
    assert.ok(list(), 'the list stays open over the end of the turn');
    assert.equal(medallion().classList.contains('on'), true);
  } finally {
    CITIES[0].population = 3;
  }
});

test('a load closes the list; the loaded game shows no list of the old one', async () => {
  const button = (text) => $$('button').find((b) => b.textContent === text);
  await start();
  await effect(() => button('Zapisz grę').click()); // i18n-allow: text of a game button (Polish UI)
  await open();
  await rebuilt(() => button('Wczytaj grę').click()); // i18n-allow: text of a game button (Polish UI)
  assert.equal(list(), null, 'the load');
  assert.ok(!medallion().classList.contains('on'), 'the medallion of the new view');
  await open();
  assert.equal(rows().length, 2, 'the list of the loaded game is read on opening');
  await effect(() => medallion().click());
});

test('a new game that did not start: no list on the error screen, and none in the wizard', async () => {
  await start();
  await open();
  const { error } = console;
  console.error = () => {};
  rust.refuse = 'create_session';
  try {
    void globalThis.__flowConfig.onStart({ civId: 'rzymianie' });
    await until('error screen', () => $('#app > .civ-newgame-error'));
  } finally {
    Object.assign(rust, { refuse: null });
    console.error = error;
  }
  assert.equal(list(), null, 'the error screen');
  assert.equal(armies(), null, 'the error screen: no army list');
  globalThis.__flowConfig = null;
  $$('button').find((b) => b.textContent === 'Wróć do kreatora').click(); // i18n-allow: text of a wizard button (Polish UI)
  await until('wizard', () => globalThis.__flowConfig);
  assert.equal(list(), null, 'the wizard');
  await newGame();
  assert.equal(list(), null, 'the new game starts without the list');
});

test('the army list and the diplomacy list are never open together with the city list', async () => {
  await start();
  await open();
  await effect(() => $(`.civ-map-toolbar [data-act="army"]`).click());
  await until('army list', armies);
  assert.equal(list(), null, 'the army list closes the city list');
  await effect(() => medallion().click());
  await until('city list', list);
  assert.equal(armies(), null, 'the city list closes the army list');
  await effect(() => $(`.civ-map-toolbar [data-act="diplo"]`).click());
  await until('diplomacy list', diplo);
  assert.equal(list(), null, 'the diplomacy list closes the city list');
});

test('a new state of the same game is read again: the open list shows the new population', async () => {
  await start();
  await open();
  assert.match(row('Rzym').textContent, /3 mieszk\./);
  CITIES[0].population = 4;
  try {
    emit('map3d://state-changed', session());
    await until('new value', () => row('Rzym') && /4 mieszk\./.test(row('Rzym').textContent));
  } finally {
    CITIES[0].population = 3;
  }
});

test('a new game closes the list; the list of the new game is read again on opening', async () => {
  await start();
  await open();
  assert.equal(rows().length, 2, 'the list is open with its rows before the new game');
  await newGame();
  assert.equal(list(), null, 'the new game closes the list');
  assert.ok(!medallion().classList.contains('on'));
  await open();
  assert.deepEqual(rows().map(nameIn), ['Rzym', 'Ostia'], 'the rows of the new game');
});

test('a language change redraws the open list in place: the title, the rows and the garrison line', async () => {
  await start();
  await open();
  const select = $('[data-testid="language-select"]');
  const choose = (language) => { select.value = language; select.dispatchEvent(new W.Event('change')); };
  choose('en');
  assert.equal(list().querySelector('.sl-title').textContent, 'Cities');
  assert.match(row('Rzym').textContent, /capital.*3 pop\..*Garrison: 2/s);
  assert.deepEqual(rows().map(nameIn), ['Rzym', 'Ostia'], 'the same rows');
  choose('pl');
  assert.equal(list().querySelector('.sl-title').textContent, 'Miasta');
  assert.match(row('Rzym').textContent, /stolica.*3 mieszk\..*Garnizon: 2/s);
});

test('Space selects the next army and the open city list stays open (web selectPlayerUnit does not close it)', async () => {
  await start();
  await open();
  const { calls } = await effect(() => press(' ', 'Space', W.document.body));
  assert.ok(calls.includes('select_unit'), 'Space selects the next army');
  assert.ok(list(), 'the city list stays open');
  assert.equal(medallion().classList.contains('on'), true);
});

test('a press on the 3D map closes the open city list (the map window takes the focus from this one)', async () => {
  await start();
  await open();
  W.dispatchEvent(new W.Event('blur')); // a press on the map window moves the focus out of this window first
  emit('map3d://map-press', session());
  await until('the list closed', () => !list());
  await wait(20);
  assert.equal(list(), null);
});

test('a unit picked in the city choice: a list opened over the end of the turn stays open when the unit is selected', async () => {
  await start();
  Object.assign(rust, { calls: [], inputs: [] });
  const pick = CITIES[0];
  emit('map3d://city-pick', {
    kind: 'open',
    pick: {
      id: 1, sessionGeneration: rust.generation, cityId: pick.id, cityName: pick.name, cityPopulation: pick.population,
      unitIds: [1, 2], unitId: 1, unitLabel: 'Warrior', unitRuchLeft: 2, unitRuchMax: 2,
    },
  });
  await until('the city choice', () => $('.civ-cup-act.unit'));
  let release = () => {};
  rust.hold.advance_turn = [new Promise((done) => { release = done; })];
  try {
    press('n', 'KeyN', W.document.body); // N is not blocked by the choice (web advanceSeat)
    await until('the turn is ending', () => rust.calls.includes('advance_turn'));
    $('.civ-cup-act.unit').click(); // the choice closes; the selection waits for the end of the turn
    medallion().click(); // nothing covers the toolbar any more
    await until('the city list', list);
    release();
    await until('the unit is selected', () => rust.calls.includes('select_unit'));
    await wait(60);
    assert.ok(list(), 'the city list stays open (web selectPlayerUnit does not close it)');
  } finally {
    release();
  }
});
