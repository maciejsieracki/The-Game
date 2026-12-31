// R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231 (defence, round 1): every action of the web which closes the hex context panel
// closes it in the real main.ts. Web (pin 07d2fbd72, gra/src/main.ts): a list opened from a medallion
// (`closeAllMapToolbarModes`, :8486-8503), a selected unit (`selectPlayerUnit`, :7233-7262), the borders button
// (`toggleTerritoryBorderOnMap`, :15618-15624). `clearPlayerUnitSelection` (:7090) and the trade routes button
// (:15411) leave it. The port has a 2D view too: the card belongs to the 3D map and goes with it.
// main.ts is bundled and run in jsdom; only the wizard and the Rust side are fake.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';
import { EMPTY_CITY, UI_PARAMS } from './cityPanel.fixture.mjs';
import { NOBODY_KNOWN } from './diploList.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-hex-panel-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));

const W = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (target, key) => (key in target ? target[key] : () => {}) });

const MARCHES = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/next-army.json'), 'utf8'));
const LAST_MOVE = MARCHES.find((m) => m.name === 'the last move: the first army in the order that has moves');
const ROME = [126, 63];
const [COLS, ROWS] = [140, 70];
const ME = 1;
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: UI_PARAMS,
  constants: {
    newGameDefaultPlayerCivId: 'rzymianie', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};
const delta = { zywnosc: 1, praca: 1, handel: 0, drewno: 0, kamien: 0, glina: 0, ruda: 0, ruda_zelaza: 0 };
/** `HexContextView` of `get_hex_context`. */
const card = ({ q, r }) => ({
  q,
  r,
  view: {
    terrainBase: 'rownina', resourceLabels: [], built: [], implicit: [], possible: [],
    yieldParts: [{ kind: 'terrain', delta }], yieldFull: delta,
  },
  cityName: null, cityDisplayLabel: null, cityOwnerLabel: null, cityPopulation: null, hexWorkedForMagazyn: false,
});
/** Fake Rust: `own` = the state of the engine as in the fixture, `view` = the map view of the settings. */
const rust = { generation: 0, own: LAST_MOVE.from, born: [], view: '3d', listeners: new Map() };
const state = () => ({
  ...structuredClone(rust.own),
  sessionId: `s-${rust.generation}`,
  map: { width: COLS, height: ROWS, tileCount: COLS * ROWS },
  params: { civId: 'rzymianie', civName: 'Rzymianie', unsupportedFeatures: [] },
  units: rust.own.units.map(({ id, hex: [x, y], movement, ownerId = ME }) => ({ id, ownerId, position: { x, y }, movement, movementMax: 3 })),
  cities: [{ id: 1, ownerId: ME, name: 'Rzym', population: 1, isCapital: true, position: { x: ROME[0], y: ROME[1] } }],
  startPlan: { playerStartHex: { x: ROME[0], y: ROME[1] }, playerStartCityName: 'Rzym', aiOwners: [] },
});
const hexes = Array.from({ length: COLS * ROWS }, (_, i) => ({
  coord: { q: i % COLS, r: Math.floor(i / COLS) }, terenBazowy: 'laka', rzekaKrawedzie: [],
}));
const rendered = (sessionGeneration) => ({
  sessionGeneration,
  map: { width: COLS, height: ROWS, seed: 1, hexes, rivers: [], riverRenderPaths: [] },
  frame: {
    turn: rust.own.turn,
    viewer: { ownerId: ME, fogActive: true },
    fog: { state: hexes.map(() => 2) },
    hexState: [],
    owners: [{ ownerId: ME, color: 0x3b7dd8 }],
    units: rust.own.units.map(({ id, hex: [q, r], movement, ownerId = ME }) => ({
      id, ownerId, typeId: 'Wojownik', hex: { q, r }, ruchMax: 3, ruchLeft: movement, hp: 10, hpMax: 10, inGarnizon: false, isGeneral: false,
    })),
    cities: [{ id: 1, ownerId: ME, hex: { q: ROME[0], r: ROME[1] }, population: 1 }],
  },
});
function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  const { kind } = command;
  if (kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (kind === 'create_session') {
    rust.generation += 1;
    rust.own = structuredClone(LAST_MOVE.from);
  } else if (kind === 'select_unit') rust.own.selectedUnitId = command.unit_id;
  else if (kind === 'clear_selection') rust.own.selectedUnitId = null;
  else if (kind === 'advance_turn') {
    rust.own.turn += 1;
    rust.own.selectedUnitId = null;
    for (const unit of rust.own.units) unit.movement = 2;
    rust.own.units.push(...rust.born.splice(0));
  } else if (kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
  return { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
}
const emit = (name, payload) => { for (const handler of rust.listeners.get(name) ?? []) handler({ payload: structuredClone(payload) }); };
const viewStatus = () => ({ available: true, stored: rust.view, view: rust.view });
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
      if (command === 'get_map_view') return viewStatus();
      if (command === 'set_map_view') {
        rust.view = args.view;
        return viewStatus();
      }
      if (command === 'gpu3d_input') return null;
      if (command === 'get_hex_context') return card(args);
      if (command === 'render_session') return rendered(args.sessionGeneration);
      return engineCommand(args.request);
    },
  },
};

// Two entries keep the output name `main.js`.
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

const $ = (selector) => W.document.querySelector(selector);
const $$ = (selector) => [...W.document.querySelectorAll(selector)];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(what, predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) return;
    await wait(5);
  }
  assert.fail(`timeout: ${what}`);
}
const press = (key, code) => W.document.body.dispatchEvent(new W.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }));
const view = () => $('#app > section');
const panel = () => $('[data-hex-context]');
const medallion = (act) => $(`.civ-map-toolbar [data-act="${act}"]`);
const rows = () => $$('.civ-army-list-hud.open .sl-item');
/** `action` and everything it started. */
async function settle(action) {
  await action();
  await wait(60);
}
async function newGame() {
  const before = view();
  void globalThis.__flowConfig.onStart({ civId: 'rzymianie' });
  await until('new view', () => view() !== before && $('.civ-minimap-hud'));
  await wait(60);
}
/** A double click of the 3D window on a hex. */
async function openCard() {
  emit('map3d://hex-context', { kind: 'show', sessionGeneration: rust.generation, q: 3, r: 4 });
  await until('the hex panel', () => panel());
}

test('start', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  const button = () => $$('button').find((b) => b.textContent === 'Nowa gra');
  await until('start screen', button);
  button().click();
  await until('wizard', () => globalThis.__flowConfig);
});

test('a list opened from a medallion closes the panel; the panel opened over a list stays', async () => {
  for (const act of ['army', 'diplo', 'cities']) {
    await newGame();
    await openCard();
    await settle(() => medallion(act).click());
    assert.ok(medallion(act).classList.contains('on'), `${act}: the list is open`);
    assert.equal(panel(), null, `${act}: the list closes the panel`);
    await openCard();
    // A new state redraws the open list: only opening a list closes the panel.
    await settle(() => emit('map3d://state-changed', { sessionGeneration: rust.generation }));
    assert.ok(panel(), `${act}: a redraw of the list leaves the panel`);
  }
});

test('a selected unit closes the panel: a row of the army list, the next army', async () => {
  await newGame();
  await settle(() => medallion('army').click());
  await openCard();
  await settle(() => rows()[0].click());
  assert.equal(panel(), null, 'a row of the army list');

  await openCard();
  await settle(() => press(' ', 'Space'));
  assert.equal(panel(), null, 'Space');
});

test('the next army after a march closes the panel', async () => {
  await newGame();
  rust.own = structuredClone(LAST_MOVE.from);
  await settle(() => emit('map3d://state-changed', { sessionGeneration: rust.generation }));
  await openCard();
  rust.own = structuredClone(LAST_MOVE.to);
  await settle(() => {
    for (const [name, payload] of LAST_MOVE.events) emit(name, { ...payload, sessionGeneration: rust.generation });
  });
  assert.equal(rust.own.selectedUnitId, LAST_MOVE.then.next[0], 'the march leads to the next army');
  assert.equal(panel(), null);
});

test('a unit finished with the turn closes the panel; a turn without one leaves it', async () => {
  await newGame();
  await openCard();
  await settle(() => press('n', 'KeyN'));
  assert.ok(panel(), 'a turn without a new unit');
  rust.born = [{ id: 200, hex: ROME, movement: 2 }];
  await settle(() => press('n', 'KeyN'));
  assert.equal(rust.own.selectedUnitId, 200);
  assert.equal(panel(), null, 'the new unit is selected');
});

test('no army to go to: the selection is cleared and the panel stays, as in the web', async () => {
  await newGame();
  for (const unit of rust.own.units) unit.movement = 0;
  await settle(() => emit('map3d://state-changed', { sessionGeneration: rust.generation }));
  await openCard();
  await settle(() => press(' ', 'Space'));
  assert.equal(rust.own.selectedUnitId, null);
  assert.ok(panel());
});

test('the minimap: the borders button closes the panel, the trade routes button leaves it', async () => {
  await newGame();
  const [borders, routes] = $$('.civ-minimap-tools .mini-tool-btn');
  const I = await import(pathToFileURL(join(out, 'i18n/index.js')).href);
  assert.deepEqual([borders.title, routes.title], [I.t('mhd-zasieg-panstwa-klik'), I.t('mhd-pokaz-trasy-handlowe-klik')]);
  await openCard();
  await settle(() => routes.click());
  assert.ok(panel(), 'trade routes');
  await settle(() => borders.click());
  assert.equal(panel(), null, 'borders');
});

test('the 2D view has no hex panel: the button and a change from outside close it', async () => {
  const ways = {
    'the button': () => $('[data-testid="map-view-toggle"]').click(),
    'a change from outside': () => { rust.view = '2d'; emit('map-view://changed', null); },
  };
  for (const [name, go] of Object.entries(ways)) {
    rust.view = '3d';
    await settle(() => emit('map-view://changed', null));
    await newGame();
    await openCard();
    await settle(go);
    assert.equal(rust.view, '2d', name);
    assert.equal(panel(), null, name);
    rust.view = '3d';
    await settle(() => emit('map-view://changed', null));
    assert.equal(panel(), null, `${name}: nothing comes back with the 3D view`);
  }
});
