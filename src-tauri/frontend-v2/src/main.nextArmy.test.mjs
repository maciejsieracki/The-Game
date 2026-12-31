// R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225: a march of the 3D window that used up the moves leads the player to
// the next army, a unit finished with the turn is shown (web `gra/src/main.ts:44197-44204`, `:14979-15022` @07d2fbd72).
// The real main.ts is bundled and run in jsdom; only the wizard and the Rust side are fake. The events and the states of
// the engine come from testdata/next-army.json, which `gpu3d/arrival.rs` plays on the real engine and window.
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
const out = mkdtempSync(join(tmpdir(), 'main-next-army-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));
// The real interface state of the map. There is no build panel yet, so the test turns the build mode on in its place.
const mapUiModule = join(root, 'src/controller/mapUiState');
const mapUiStub = join(out, 'mapUiStateStub.ts');
writeFileSync(mapUiStub, [
  `import { createMapUi as create } from ${JSON.stringify(`${mapUiModule}.ts`)};`,
  'export const createMapUi: typeof create = (transport) => ((globalThis as any).__mapUi = create(transport));',
  '',
].join('\n'));

const W = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' }).window;
// Closing the window drops its timers (map3d loading board), so the process exits at once.
test.after(() => W.close());
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (target, key) => (key in target ? target[key] : () => {}) });

const testdata = (name) => JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata', name), 'utf8'));
const MARCHES = testdata('next-army.json');
const march = (name) => {
  const found = MARCHES.find((m) => m.name === name);
  assert.ok(found, name);
  return found;
};
const LAST_MOVE = march('the last move: the first army in the order that has moves');
const STATE_EVENT = 'map3d://state-changed';
const ARRIVED_EVENT = 'map3d://unit-arrived';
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
/** Fake Rust: `own` = the state of the engine as in the fixture. `did` = its orders and the inputs of the 3D window. */
const rust = { generation: 0, own: LAST_MOVE.from, born: [], did: [], mapUi: null, hold: {}, view: '3d', listeners: new Map() };
const state = () => ({
  ...structuredClone(rust.own),
  sessionId: `s-${rust.generation}`,
  map: { width: COLS, height: ROWS, tileCount: COLS * ROWS },
  params: { civId: 'rzymianie', civName: 'Rzymianie', unsupportedFeatures: [] },
  units: rust.own.units.map(({ id, hex: [x, y], movement, ownerId = ME }) => ({ id, ownerId, position: { x, y }, movement, movementMax: 3 })),
  cities: [{ id: 1, ownerId: ME, name: 'Rzym', position: { x: ROME[0], y: ROME[1] } }],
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
const setOwn = (own) => { rust.own = structuredClone(own); };
const newSession = () => { rust.generation += 1; setOwn(LAST_MOVE.from); };
async function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  const { kind } = command;
  if (['select_unit', 'clear_selection'].includes(kind)) rust.did.push(kind === 'select_unit' ? `select ${command.unit_id}` : 'clear');
  if (kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (kind === 'create_session' || kind === 'load_game') newSession();
  else if (kind === 'save_game') extra.saveGame = '{"save":1}';
  else if (kind === 'select_unit') rust.own.selectedUnitId = command.unit_id;
  else if (kind === 'clear_selection') rust.own.selectedUnitId = null;
  else if (kind === 'advance_turn') {
    rust.own.turn += 1;
    rust.own.selectedUnitId = null;
    for (const unit of rust.own.units) unit.movement = 2;
    rust.own.units.push(...rust.born.splice(0));
  } else if (kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
  else if (kind === 'get_city_panel') extra.cityPanel = EMPTY_CITY.game.cityPanel;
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
      if (command === 'get_map_view') return { available: true, stored: rust.view, view: rust.view };
      if (command === 'gpu3d_input') {
        const { kind, q, r, ...rest } = args.input;
        // The loading board's report for the window order (main.map3dBoard.test.mjs) is no order to an army.
        if (kind === 'boardUp') return null;
        if (kind === 'mapUi') rust.mapUi = rest;
        if (kind === 'keyDown' && rest.key === 'Escape') rust.own.selectedUnitId = null;
        rust.did.push(kind === 'focusHex' ? { focus: [q, r], ...rest } : kind);
        return null;
      }
      const kind = command === 'render_session' ? command : args.request.command.kind;
      if (command === 'render_session' && args.sessionGeneration !== rust.generation) throw new Error('stale');
      const answer = command === 'render_session' ? rendered(args.sessionGeneration) : await engineCommand(args.request);
      await rust.hold[kind]?.shift();
      return answer;
    },
  },
};
/** The answer to the next `kind` waits for the returned function. */
function holdNext(kind) {
  let release;
  (rust.hold[kind] ??= []).push(new Promise((done) => { release = done; }));
  return release;
}
const emit = (name, payload) => { for (const handler of rust.listeners.get(name) ?? []) handler({ payload: structuredClone(payload) }); };
/** The events of a fixture as the 3D window sends them, all at once. */
const tell = (events, sessionGeneration = rust.generation) => {
  for (const [name, payload] of events) emit(name, { ...payload, sessionGeneration });
};

// Two entries keep the output name `main.js`.
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }, { from: mapUiModule, to: mapUiStub }],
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
/** What main orders during `action`, after everything it started has settled. */
async function doneBy(action) {
  rust.did = [];
  await action();
  await wait(60);
  return rust.did;
}
const press = (key, code) => W.document.body.dispatchEvent(new W.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }));
const view = () => $('#app > section');
async function rebuilt(action) {
  const before = view();
  action();
  await until('new view', () => view() !== before && $('.civ-minimap-hud'));
  await wait(20);
}
/** A game that shows `from`, with the unit of the march selected in the 3D window. */
async function startWith(from) {
  await rebuilt(() => { void globalThis.__flowConfig.onStart({ civId: 'rzymianie' }); });
  assert.deepEqual(await doneBy(() => { setOwn(from); tell([[STATE_EVENT, {}]]); }), [], 'a refresh without a march');
}
/** The orders of main for the `then` of a fixture. */
const wanted = (then) => (then === 'nothing' ? [] : then === 'clear' ? ['clear'] : [`select ${then.next[0]}`, { focus: then.next[1] }]);

test('start', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  const button = () => $$('button').find((b) => b.textContent === 'Nowa gra');
  await until('start screen', button);
  button().click();
  await until('wizard', () => globalThis.__flowConfig);
  assert.deepEqual(await doneBy(() => tell(LAST_MOVE.events, 1)), [], 'no game is shown');
});

test('every march of the fixture: the next army, no selection, or nothing', async () => {
  assert.ok(MARCHES.length > 8);
  for (const { name, from, to, cut, events, then } of MARCHES) {
    await startWith(from);
    const session = rust.generation;
    if (cut === 'endTurn') await rebuilt(() => press('n', 'KeyN'));
    if (cut === 'load') {
      $('[data-action="save-game"]').click();
      await until('saved', () => !$('[data-action="load-game"]').disabled);
      await rebuilt(() => $('[data-action="load-game"]').click());
    }
    if (cut === 'buildMode') globalThis.__mapUi.setBuildMode({ kind: 'improvement', key: 'droga' });
    if (cut === 'cityPanel') {
      await doneBy(() => emit('map3d://city-panel', { kind: 'open', sessionGeneration: rust.generation, cityId: 1 }));
      assert.ok($('.civ-ux-frame'), name);
      assert.equal(rust.mapUi.cityPanel, 1, name);
      assert.equal(rust.own.selectedUnitId, null, 'openCityPanelForPlayer, :7211');
    }
    // On the way the engine has the new state, main has heard of nothing.
    assert.deepEqual(await doneBy(() => { setOwn(to); }), [], `${name}: on the way`);
    assert.deepEqual(await doneBy(() => tell(events, session)), wanted(then), name);
    if (then !== 'nothing') assert.equal(rust.own.selectedUnitId, then === 'clear' ? null : then.next[0], name);
    // Once for a march: refreshes and a late second notice lead nowhere.
    assert.deepEqual(await doneBy(() => tell([...events.filter(([event]) => event === STATE_EVENT), ...events], session)), [], `${name}: later`);
    // `selectPlayerUnit` does not leave the build mode (`:7233-7271`).
    if (cut === 'buildMode') assert.deepEqual(rust.mapUi.buildMode, { kind: 'improvement', key: 'droga' }, name);
    if (cut === 'cityPanel') {
      const after = await doneBy(() => $('#civ-v-map-close').click());
      assert.equal(rust.mapUi.cityPanel, null, name);
      assert.deepEqual(after.filter((did) => /^(select|clear)/.test(did)), [], `${name}: closed`);
    }
  }
});

test('the open army list closes with the selection of the next army and shows it', async () => {
  await startWith(LAST_MOVE.from);
  $('.civ-map-toolbar [data-act="army"]').click();
  await until('army list', () => $('.civ-army-list-hud.open'));
  await wait(20);
  setOwn(LAST_MOVE.to); // the medallion has dropped the selection; the player selected the unit again on the map
  assert.deepEqual(await doneBy(() => tell(LAST_MOVE.events)), wanted(LAST_MOVE.then));
  assert.equal($('.civ-army-list-hud.open'), null, 'selectPlayerUnit, :7269');
});

test('no other army under a window over the map, also not after it closes', async () => {
  const { open } = testdata('city-pick.json');
  const windows = {
    'the choice "city or unit?"': [
      () => emit('map3d://city-pick', { ...open, pick: { ...open.pick, sessionGeneration: rust.generation } }),
      () => $('.civ-cup'),
      () => emit('map3d://city-pick', { kind: 'close', id: open.pick.id }),
    ],
    'the city panel': [
      () => emit('map3d://city-panel', { kind: 'open', sessionGeneration: rust.generation, cityId: 1 }),
      () => $('.civ-ux-frame'),
      () => $('#civ-v-map-close').click(),
    ],
  };
  for (const [name, [show, shown, close]] of Object.entries(windows)) {
    await startWith(LAST_MOVE.from);
    await doneBy(show);
    assert.ok(shown(), name);
    assert.equal(rust.mapUi?.cityPanel ?? null, name === 'the city panel' ? 1 : null, name);
    // The unit is still selected, so only the window over the map stops the way to the next army.
    setOwn(LAST_MOVE.to);
    assert.deepEqual(await doneBy(() => tell(LAST_MOVE.events)), [], name);
    const after = await doneBy(close);
    assert.equal(shown(), null, name);
    assert.deepEqual(after.filter((did) => String(did).startsWith('select')), [], `${name}: closed`);
  }
});

test('an arrival under an end of turn or in the 2D view leads to no army', async () => {
  await startWith(LAST_MOVE.from);
  setOwn(LAST_MOVE.to);
  const answer = holdNext('get_state'); // `advance_turn` is not sent yet: the old turn, no moves left
  const before = view();
  assert.deepEqual(await doneBy(async () => {
    press('n', 'KeyN');
    await wait(10);
    tell(LAST_MOVE.events);
    await wait(10);
    answer();
    await until('the new turn', () => view() !== before);
  }), []);

  await startWith(LAST_MOVE.from);
  setOwn(LAST_MOVE.to);
  rust.view = '2d';
  await doneBy(() => emit('map-view://changed', null));
  assert.deepEqual(await doneBy(() => tell(LAST_MOVE.events)), []);
  rust.view = '3d';
  await doneBy(() => emit('map-view://changed', null));
  assert.deepEqual(await doneBy(() => tell(LAST_MOVE.events)), wanted(LAST_MOVE.then), 'the same march in the 3D view');
});

test('Space right after the arrival goes on from the next army, not twice from the old one', async () => {
  await startWith(LAST_MOVE.from);
  setOwn(LAST_MOVE.to);
  assert.deepEqual(await doneBy(() => {
    tell(LAST_MOVE.events);
    press(' ', 'Space');
  }), ['select 101', { focus: [124, 60] }, 'select 2', { focus: [133, 60] }]);
});

// The engine makes no unit for the player yet (`complete_ai_recruitment` serves the AI only), so these units are given
// by the fake engine with the answer to `advance_turn`, in the shape of its state.
test('a unit finished with the turn: selection and camera, with the exceptions of the web', async () => {
  const born = (id, hex, ownerId) => ({ id, hex, movement: 2, ...(ownerId ? { ownerId } : {}) });
  const cases = [
    ['alone on its hex', [born(200, ROME)], ['select 200', { focus: ROME }]],
    ['none', [], []],
    ['of another player', [born(200, ROME, 7)], []],
    ['on a hex with an own army: the web asks about joining', [born(200, [124, 60])], []],
    ['two on two hexes: the last one', [born(200, ROME), born(201, [120, 62])], ['select 201', { focus: [120, 62] }]],
    ['the last one in a stack, the first alone', [born(200, ROME), born(201, [124, 60])], []],
    ['two on one hex', [born(200, ROME), born(201, ROME)], []],
  ];
  for (const [name, units, orders] of cases) {
    await startWith(LAST_MOVE.from);
    rust.born = units;
    assert.deepEqual(await doneBy(() => rebuilt(() => press('n', 'KeyN'))), orders, name);
    assert.deepEqual(await doneBy(() => rebuilt(() => press('n', 'KeyN'))), [], `${name}: the next turn`);
  }
});

test('the units of a loaded and of a new game are not new', async () => {
  await startWith({ ...LAST_MOVE.from, units: LAST_MOVE.from.units.slice(0, 1) });
  $('[data-action="save-game"]').click();
  await until('saved', () => !$('[data-action="load-game"]').disabled);
  assert.deepEqual(await doneBy(() => rebuilt(() => $('[data-action="load-game"]').click())), []);
  assert.equal(rust.own.units.length, 4);
  assert.deepEqual(await doneBy(() => rebuilt(() => { void globalThis.__flowConfig.onStart({ civId: 'rzymianie' }); })), []);
});
