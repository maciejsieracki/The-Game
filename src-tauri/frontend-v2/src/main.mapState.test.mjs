// R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223: an order given in the 3D window refreshes the panels of the real
// main.ts. main.ts is bundled and run in jsdom; only the wizard and the Rust side are fake. The events and the states
// of the engine come from testdata/state-event.json, which `gpu3d/map_click.rs` plays on the real engine and window.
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
const out = mkdtempSync(join(tmpdir(), 'main-map-state-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));

const W = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' }).window;
// Closing the window drops its timers (map3d loading board), so the process exits at once.
test.after(() => W.close());
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}

const STEPS = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/state-event.json'), 'utf8'));
const step = (name) => {
  const found = STEPS.find((s) => s.name === name);
  assert.ok(found, name);
  return found;
};
const STATE_EVENT = 'map3d://state-changed';
const COLS = 140;
const ROWS = 70;

/** Dots of the minimap since its last redraw. The context draws nothing. */
let dots = [];
let redraws = 0;
W.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
  get(target, key) {
    if (key === 'drawImage') return () => { dots = []; redraws += 1; };
    if (key === 'arc') return (x, y) => { dots.push([Math.round(x), Math.round(y)]); };
    return key in target ? target[key] : () => {};
  },
});
/** Where the minimap draws a hex: pointy-top axial layout fitted into 280 x 170. */
function dotAt([q, r]) {
  const S = Math.sqrt(3);
  const pad = 0.55 * S;
  const spanX = S * (COLS - 1 + (ROWS - 1) / 2) + 2 * pad;
  const spanY = 1.5 * (ROWS - 1) + 2 * pad;
  const scale = Math.min(280 / spanX, 170 / spanY);
  return [
    Math.round(140 + (S * (q + r / 2) + pad - spanX / 2) * scale),
    Math.round(85 + (1.5 * r + pad - spanY / 2) * scale),
  ];
}

const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: UI_PARAMS,
  constants: {
    newGameDefaultPlayerCivId: 'rzymianie', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};
const TYPES = { 1: 'Zwiadowca', 2: 'Wojownik' };
const MOVES = { 1: 3, 2: 2 };
const NEW_GAME = step('a click outside the start circle').state;
/** Fake Rust: `own` = the own part of the engine state, as in the fixture. */
const rust = { generation: 0, turn: 1, own: NEW_GAME, calls: [], inputs: [], inFlight: 0, most: 0, hold: {}, listeners: new Map(), unplaced: 0 };
const state = () => ({
  sessionId: `s-${rust.generation}`,
  turn: rust.turn,
  map: { width: COLS, height: ROWS, tileCount: COLS * ROWS },
  params: { civId: 'rzymianie', civName: 'Rzymianie', unsupportedFeatures: [] },
  selectedUnitId: rust.own.selectedUnitId,
  units: rust.own.units.map((u) => ({
    id: u.id, ownerId: 1, position: { x: u.hex[0], y: u.hex[1] }, movement: u.movement, movementMax: MOVES[u.id],
  })),
  cities: rust.own.cities.map((c) => ({ id: c.id, ownerId: 1, name: c.name, position: { x: c.hex[0], y: c.hex[1] } })),
  startPlan: {
    playerStartHex: { x: 126, y: 63 }, playerStartCityName: 'Rzym',
    // As the engine: the count exists only once the capital stands, and only when somebody did not fit.
    ...(rust.own.cities.length > 0 && rust.unplaced > 0 ? { unplacedCivilizations: rust.unplaced } : {}),
    aiOwners: rust.own.cities.length > 0 ? [{ ownerId: 3, civId: 'grecja', displayName: 'Grecy' }] : [],
  },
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
    fog: { state: hexes.map(() => 2) },
    hexState: [],
    owners: [{ ownerId: 1, color: 0x3b7dd8 }],
    units: rust.own.units.map((u) => ({
      id: u.id, ownerId: 1, typeId: TYPES[u.id], hex: { q: u.hex[0], r: u.hex[1] }, ruchMax: MOVES[u.id], ruchLeft: u.movement,
      hp: 10, hpMax: 10, inGarnizon: false, isGeneral: false,
    })),
    cities: rust.own.cities.map((c) => ({ id: c.id, ownerId: 1, hex: { q: c.hex[0], r: c.hex[1] }, population: 1 })),
  },
});
const setOwn = (own) => { rust.own = structuredClone(own); };
function newSession(own) {
  rust.generation += 1;
  rust.turn = 1;
  setOwn(own);
}
let answerFrame = rendered;
async function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  if (command.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (command.kind === 'create_session') newSession(NEW_GAME);
  else if (command.kind === 'load_game') newSession(step('the first city').state);
  else if (command.kind === 'save_game') extra.saveGame = '{"save":1}';
  else if (command.kind === 'select_unit') rust.own.selectedUnitId = command.unit_id;
  else if (command.kind === 'clear_selection') Object.assign(rust.own, { selectedUnitId: null, marches: [] });
  else if (command.kind === 'advance_turn') {
    rust.turn += 1;
    for (const u of rust.own.units) u.movement = MOVES[u.id];
    rust.own.selectedUnitId = null;
  } else if (command.kind === 'found_first_city') {
    if (rust.own.cities.length > 0) throw new Error('the player has a city');
    setOwn(step('the first city').state);
  } else if (command.kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
  else if (command.kind === 'get_city_panel') extra.cityPanel = EMPTY_CITY.game.cityPanel;
  else if (['get_tile_yield', 'get_field_power'].includes(command.kind)) throw new Error('not in this test');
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
      if (command === 'get_map_view') return { available: true, stored: '3d', view: '3d' };
      if (command === 'gpu3d_input') { rust.inputs.push(args.input); return null; }
      const kind = command === 'render_session' ? command : args.request.command.kind;
      rust.calls.push(kind);
      if (command === 'render_session') {
        rust.inFlight += 1;
        rust.most = Math.max(rust.most, rust.inFlight);
        try {
          if (args.sessionGeneration !== rust.generation) throw new Error('stale');
          const answer = answerFrame(args.sessionGeneration); // the state at the moment of the question
          await rust.hold[kind]?.shift();
          return answer;
        } finally { rust.inFlight -= 1; }
      }
      assert.equal(command, 'engine_command');
      const answer = await engineCommand(args.request);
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
/** What the 3D window does in a step of the fixture: the engine changes, then the events leave. */
function play({ state: own, events }, generation = rust.generation) {
  setOwn(own);
  for (const event of events) emit(STATE_EVENT, { ...event, sessionGeneration: generation });
}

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
/** Engine calls made by `action`, after everything it started has settled. */
async function callsOf(action) {
  Object.assign(rust, { calls: [], inputs: [], most: 0 });
  await action();
  await wait(40);
  return rust.calls;
}
const press = (key, code = key) => W.document.body.dispatchEvent(
  new W.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }),
);
const REFRESH = ['get_state', 'render_session'];
/** Reads of a series of events: each one the state and the frame, then the diplomacy list once (medallion, open list). */
const readsOf = (events) => (events.length === 0 ? [] : [...events.flatMap(() => REFRESH), 'get_diplo_list']);
const list = () => $('.civ-army-list-hud.open');
const rows = () => $$('.civ-army-list-hud.open .sl-item');
const foundButton = () => $('[data-action="found-first-city"]');
const view = () => $('#app > section');
async function openList() {
  $('.civ-map-toolbar [data-act="army"]').click();
  await until('army list', list);
  await wait(20);
}
async function rebuilt(action) {
  const before = view();
  action();
  await until('new view', () => view() !== before && $('.civ-minimap-hud'));
  await wait(20);
}
const startGame = () => rebuilt(() => { void globalThis.__flowConfig.onStart({ civId: 'rzymianie' }); });
/** A game with the capital; the units stand in it. */
async function startWithCity() {
  await startGame();
  await callsOf(() => play(step('the first city')));
}
const sorted = (points) => points.map(String).sort();
/** The minimap and the open army list show `own`. */
function assertShown(own, what) {
  const points = [...own.cities, ...own.units].map((o) => dotAt(o.hex));
  assert.deepEqual(sorted(dots), sorted(points), `${what}: minimap`);
  if (!list()) return;
  const stacks = new Set(own.units.map((u) => String(u.hex)));
  assert.equal(rows().length, stacks.size, `${what}: armies`);
  for (const u of own.units) {
    const row = rows().find((r) => r.textContent.includes(`(${u.hex[0]}, ${u.hex[1]})`));
    assert.ok(row, `${what}: army on ${u.hex}`);
    assert.equal(row.textContent.includes('Ruch wykorzystany'), own.units.some((o) => String(o.hex) === String(u.hex) && o.movement === 0));
  }
}

test('start', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  const button = () => $$('button').find((b) => b.textContent === 'Nowa gra');
  await until('start screen', button);
  assert.deepEqual(await callsOf(() => emit(STATE_EVENT, { sessionGeneration: 1 })), [], 'no game is shown');
  button().click();
  await until('wizard', () => globalThis.__flowConfig);
});

test('the game of the fixture: each event is one read, the minimap and the open army list follow', async () => {
  await startGame();
  await openList();
  const [panel, minimap, section] = [list(), $('.civ-minimap-hud canvas'), view()];
  let shown = 0;
  for (const played of STEPS) {
    const calls = await callsOf(() => play(played));
    assert.deepEqual(calls, readsOf(played.events), played.name);
    if (played.events.length === 0) continue;
    shown += 1;
    assertShown(played.state, played.name);
  }
  assert.ok(shown >= 6);
  assert.deepEqual([list(), $('.civ-minimap-hud canvas'), view()], [panel, minimap, section], 'the same elements');
  assert.equal($$('.civ-minimap-hud').length, 1);
  assert.deepEqual(rust.inputs, [], 'nothing goes back to the 3D window');
});

// R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224: the marches of testdata/arrival.json, played by `gpu3d/map_click.rs`
// on the real window, engine and frame clock. The engine moves the units with the order, the event comes `quiet` frames
// later, when the figure stands on its new hex.
const MARCHES = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/arrival.json'), 'utf8'));

test('a march: the minimap and the army list keep the old hex until the figure arrives', async () => {
  assert.ok(MARCHES.length > 4);
  for (const { name, from, to, quiet, cut, events } of MARCHES) {
    await startWithCity();
    await callsOf(() => play({ state: from, events: events.slice(0, 1) }));
    await openList();
    assertShown(from, `${name}: before`);
    const drawn = redraws;
    setOwn(to); // the order; from here on the engine answers with the new hex
    assert.ok(quiet > 0, name);
    assert.deepEqual(await callsOf(() => wait(cut === 'endTurn' ? 20 : quiet * 20)), [], name);
    assert.equal(redraws, drawn, name);
    assertShown(from, `${name}: on the way`);
    if (cut === 'endTurn') {
      await rebuilt(() => press('n', 'KeyN'));
      assertShown(to, `${name}: the view of the new turn`);
    }
    const calls = await callsOf(() => { for (const event of events) emit(STATE_EVENT, { ...event, sessionGeneration: rust.generation }); });
    assert.deepEqual(calls, readsOf(events), name);
    assertShown(to, `${name}: arrived`);
  }
});

test('the selection of the 3D window is marked on the open army list', async () => {
  await startWithCity();
  await openList();
  const marked = () => rows().filter((r) => r.classList.contains('selected')).length;
  const own = structuredClone(step('a march').state);
  const show = (selectedUnitId) => callsOf(() => play({ state: { ...own, selectedUnitId }, events: step('a march').events }));
  await show(1); // the unit that names the row, as in the web
  assert.equal(marked(), 1);
  await show(null);
  assert.equal(marked(), 0);
});

test('the player loses nothing: settings, picked hex, scroll, focus', async () => {
  await startWithCity();
  const settings = $('#app details');
  settings.open = true;
  const svg = $('#app svg');
  const [x0, y0, vw, vh] = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: vw, height: vh });
  // The hex the units march to: found by walking over the picture.
  const outline = $('[data-selected-hex]');
  const S = Math.sqrt(3);
  const [q, r] = step('a march').state.units[0].hex;
  pick: for (const size of [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30]) {
    for (const shift of [0, size, size * 2]) {
      svg.dispatchEvent(new W.MouseEvent('click', {
        bubbles: true, clientX: S * size * (q + r / 2) + shift - x0, clientY: 1.5 * size * r + shift - y0,
      }));
      if (outline.getAttribute('data-q') === String(q) && outline.getAttribute('data-r') === String(r)) break pick;
    }
  }
  assert.deepEqual([outline.getAttribute('data-q'), outline.getAttribute('data-r')], [String(q), String(r)]);
  await wait(30);
  const info = $('[data-hex-selection]');
  assert.doesNotMatch(info.textContent, /Wojownik/);
  const data = $$('#app details').at(-1);
  data.open = true;
  await wait(20);
  assert.match(data.textContent, /"ruchLeft": 2/);
  await openList();
  list().querySelector('.sl-scroll').scrollTop = 37;
  rows()[0].focus();
  view().scrollTop = 11;

  await callsOf(() => play(step('a march')));
  assert.match(info.textContent, /Wojownik/, 'the panel of the picked hex shows the units that came');
  assert.equal(info.querySelectorAll('[data-role="hex-info"]').length, 1);
  assert.equal(outline.getAttribute('visibility'), null);
  assert.deepEqual([settings.open, settings.isConnected, svg.isConnected], [true, true, true]);
  assert.ok(data.open);
  assert.match(data.textContent, /"ruchLeft": 0/, 'the open data are those of the new state');
  assert.equal(list().querySelector('.sl-scroll').scrollTop, 37);
  assert.equal(W.document.activeElement, rows()[0]);
  assert.equal(view().scrollTop, 11);
});

test('the first city founded in the 3D window: the button goes, no second city', async () => {
  await startGame();
  const button = foundButton();
  assert.ok(button);
  assert.equal($('[data-role="rivals"]'), null);
  await callsOf(() => play(step('the first city')));
  assert.equal(foundButton(), null);
  assert.match(view().textContent, /Rzym/);
  assert.match(view().textContent, /Miasto założone/);
  assert.match($('[data-role="rivals"]').textContent, /Grecy/);
  assert.equal($('[data-role="rivals"]').nextElementSibling, $('[data-role="save-load"]'));

  // Both windows at once: the engine takes one, the button of the other goes with the event.
  await startGame();
  const calls = await callsOf(() => {
    setOwn(step('the first city').state);
    foundButton().click();
    emit(STATE_EVENT, { sessionGeneration: rust.generation });
  });
  assert.equal(calls.filter((c) => c === 'found_first_city').length, 1);
  assert.equal(foundButton(), null);
  assert.equal(rust.own.cities.length, 1);
});

// R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230: civilisations that did not fit are said once, after the first city.
test('unplaced civilisations: one message after the first city, from either window, none after a load', async () => {
  const toast = () => $('#civ-hint-toast');
  const message = 'Cywilizacje, które nie zmieściły się na mapie: 2.'; // i18n-allow: expected Polish Fluent text
  const clearToast = () => { if (toast()) toast().textContent = ''; };
  const said = () => toast()?.textContent ?? '';
  rust.unplaced = 2;
  try {
    // The button of main.
    await startGame();
    clearToast();
    await rebuilt(() => foundButton().click());
    assert.equal(said(), message);
    clearToast();
    await callsOf(() => play(step('a march')));
    assert.equal(said(), '', 'a later state says it no more');
    await rebuilt(() => press('n', 'KeyN'));
    assert.equal(said(), '', 'nor does the next turn');

    // A click in the 3D window.
    await startGame();
    clearToast();
    await callsOf(() => play(step('the first city')));
    assert.equal(said(), message);
    clearToast();
    await callsOf(() => play(step('a march')));
    assert.equal(said(), '');

    // A loaded game that already has its city.
    await startWithCity();
    $('[data-action="save-game"]').click();
    await until('saved', () => !$('[data-action="load-game"]').disabled);
    clearToast();
    await rebuilt(() => $('[data-action="load-game"]').click());
    assert.equal(rust.unplaced, 2);
    assert.equal(said(), '', 'a load does not repeat the message');

    // Everybody fits: no message.
    rust.unplaced = 0;
    await startGame();
    clearToast();
    await rebuilt(() => foundButton().click());
    assert.equal(said(), '');
  } finally {
    rust.unplaced = 0;
  }
});

test('founding with the button of main reads once, as before', async () => {
  await startGame();
  let calls;
  await rebuilt(() => { calls = callsOf(() => foundButton().click()); });
  assert.deepEqual(await calls, ['found_first_city', 'render_session', 'get_diplo_list']);
  assertShown(step('the first city').state, 'founded in main');
});

test('a quick series: one read on the way, one waiting, the last state wins', async () => {
  await startWithCity();
  const before = redraws;
  const answers = [holdNext('render_session')];
  const calls = await callsOf(async () => {
    play(step('a march'));
    await wait(10);
    for (const name of ['a march for the next turns', 'Escape cancels the march and the selection', 'the scout marches']) play(step(name));
    const last = structuredClone(step('the scout marches'));
    last.state.units[0].hex = [129, 60];
    play(last);
    await wait(20);
    assert.equal(rust.inFlight, 1);
    assert.equal(redraws, before, 'nothing is shown yet');
    for (const answer of answers) answer();
  });
  assert.deepEqual([calls, rust.most], [[...REFRESH, ...REFRESH, 'get_diplo_list'], 1]);
  assertShown(rust.own, 'the last state');
});

test('an old answer that comes after the new turn is dropped', async () => {
  await startWithCity();
  const answerOld = holdNext('render_session');
  await callsOf(() => play(step('a march')));
  await rebuilt(() => press('n', 'KeyN')); // its render_session is answered first
  const turn = structuredClone(rust.own);
  assert.equal(turn.units[0].movement, 3);
  assertShown(turn, 'the new turn');
  answerOld();
  await wait(40);
  assertShown(turn, 'the new turn stays');
  await openList();
  assertShown(turn, 'the army list');
  assert.match(view().textContent, /Tura: 2/);
});

test('an order given while the turn is ending is shown after the older answer', async () => {
  await startWithCity();
  const answerTurn = holdNext('render_session');
  press('n', 'KeyN');
  await wait(20); // the answer for the new turn is on its way, without the march below
  const before = view();
  await callsOf(async () => {
    play(step('a march'));
    await wait(20);
    answerTurn();
    await until('the new turn', () => view() !== before);
  });
  assertShown(step('a march').state, 'the march is not lost');
});

test('an order given while main founds the city is shown after the older answer; the next turn reads once', async () => {
  await startGame();
  const answerFound = holdNext('render_session');
  const before = view();
  foundButton().click();
  await wait(20);
  await callsOf(async () => {
    play(step('a march'));
    await wait(20);
    answerFound();
    await until('the view after founding', () => view() !== before);
  });
  assertShown(step('a march').state, 'the march is not lost');
  await callsOf(() => play(step('a march for the next turns')));
  assert.deepEqual(await callsOf(() => press('n', 'KeyN')), ['get_state', 'advance_turn', 'render_session', 'get_diplo_list']);
});

test('events of another session: an old one is ignored, one of a game being loaded is shown after the load', async () => {
  await startWithCity();
  $('[data-action="save-game"]').click();
  await until('saved', () => !$('[data-action="load-game"]').disabled);
  assert.deepEqual(await callsOf(() => play(step('a march'), rust.generation - 1)), []);

  const answerLoad = holdNext('render_session');
  const before = view();
  $('[data-action="load-game"]').click();
  await wait(20);
  await callsOf(async () => {
    play(step('a march')); // in the loaded game, which main does not show yet
    await wait(20);
    assert.equal(view(), before);
    assertShown(step('the first city').state, 'the old game stays on the screen');
    answerLoad();
    await until('the loaded game', () => view() !== before);
  });
  assertShown(step('a march').state, 'the loaded game');

  // A late event of the replaced game.
  assert.deepEqual(await callsOf(() => play(step('the first city'), rust.generation - 1)), []);
});

test('an order in a new game which main is still opening is shown after the opening', async () => {
  await startWithCity();
  const answerNew = holdNext('render_session');
  const before = view();
  await callsOf(async () => {
    void globalThis.__flowConfig.onStart({ civId: 'rzymianie' });
    await wait(20);
    play(step('the first city'));
    await wait(20);
    assert.equal(view(), before);
    answerNew();
    await until('the new game', () => view() !== before);
  });
  assertShown(step('the first city').state, 'the new game');
  assert.equal(foundButton(), null);
});

test('commands of main are not read again; Escape goes to the 3D window once', async () => {
  await startWithCity();
  await callsOf(() => play(step('a march')));
  await openList();
  assert.deepEqual(await callsOf(() => rows()[0].click()), ['select_unit']);
  const calls = await callsOf(async () => {
    press('Escape'); // closes the list
    press('Escape');
    await wait(5);
    play(step('Escape cancels the march and the selection'));
  });
  assert.deepEqual(rust.inputs, [{ kind: 'keyDown', key: 'Escape' }]);
  assert.equal(calls.filter((c) => c === 'render_session').length, 1);
});

test('the choice "city or unit?" stays open during a refresh', async () => {
  await startWithCity();
  const { open } = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/city-pick.json'), 'utf8'));
  await callsOf(() => emit('map3d://city-pick', { ...open, pick: { ...open.pick, sessionGeneration: rust.generation } }));
  const dialog = $('.civ-cup');
  assert.ok(dialog);
  await callsOf(() => play(step('the first city')));
  assert.equal($('.civ-cup'), dialog);
  assert.deepEqual(rust.inputs, []);
  await callsOf(() => press('2', 'Digit2'));
  assert.equal(rust.own.selectedUnitId, 2);
});

test('a failed read keeps the view and the next event works', async () => {
  await startWithCity();
  const { warn } = console;
  console.warn = () => {};
  answerFrame = () => { throw new Error('engine'); };
  await callsOf(() => play(step('a march')));
  answerFrame = rendered;
  console.warn = warn;
  assertShown(step('the first city').state, 'after the failure');
  await callsOf(() => play(step('a march')));
  assertShown(step('a march').state, 'the next event');
});

// R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224: a press on the map of the 3D window closes the army list, as the
// `pointerdown` outside the list does in the web. testdata/map-press.json is played by `gpu3d/map_click.rs` on the real
// window and engine; here its events reach the real main.ts.
const PRESSES = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/map-press.json'), 'utf8'));
const PRESS_EVENT = 'map3d://map-press';
const PICK_EVENT = 'map3d://city-pick';
const FOREIGN_PICK_EVENT = 'map3d://foreign-city-pick';
const { open: PICK } = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/city-pick.json'), 'utf8'));
/** `ForeignCityPick` of `foreign_city_pick.rs` for the foreign city of the fixture. */
const FOREIGN_PICK = { id: 1, cityId: 1, cityName: 'Ostia', cityPopulation: 1, q: 128, r: 60, civName: 'Rome', diplomacyAvailable: true };
let focused = true;
W.document.hasFocus = () => focused;
/** The player clicks into the 3D window; `main` gets the focus back with a click on it. */
const toMap = () => { focused = false; W.dispatchEvent(new W.Event('blur')); };
const toMain = () => { focused = true; W.dispatchEvent(new W.Event('focus')); };
const pressMap = (sessionGeneration = rust.generation) => emit(PRESS_EVENT, { sessionGeneration });
const medallion = () => $('.civ-map-toolbar [data-act="army"]');
async function openByPlayer() {
  toMain();
  await openList();
}

test('each gesture on the map closes the open army list exactly when the web does', async () => {
  await startWithCity();
  const after = step('the first city').state;
  const session = () => ({ sessionGeneration: rust.generation });
  const events = {
    press: () => pressMap(),
    state: () => play({ state: after, events: [{}] }),
    open: () => emit(PICK_EVENT, { ...PICK, pick: { ...PICK.pick, ...session() } }),
    close: () => emit(PICK_EVENT, { kind: 'close', id: PICK.pick.id }),
    openForeignCity: () => emit(FOREIGN_PICK_EVENT, { kind: 'open', pick: { ...FOREIGN_PICK, ...session() } }),
    openCityPanel: () => emit('map3d://city-panel', { kind: 'open', ...session(), cityId: 1 }),
    // The click under the panel, here without one: its own tests are in `main.cityPanel.test.mjs`.
    hex: () => emit('map3d://city-panel', { kind: 'hex', ...session(), q: 128, r: 60 }),
    // A press under a battle: the gesture of the battle audio only.
    gesture: () => emit('map3d://battle-audio', { kind: 'gesture' }),
  };
  assert.ok(PRESSES.length > 20);
  for (const { name, closes, events: now, later = [] } of PRESSES) {
    const names = [...now, ...later]; // `later` = when the march has arrived
    if (names.includes('close')) await callsOf(events.open);
    if (!list()) await openByPlayer();
    toMap();
    const calls = await callsOf(() => { for (const event of names) events[event](); });
    assert.equal(list() === null, closes, name);
    // Only an order and the choice read the engine; the press alone reads nothing.
    const reads = { press: [], state: readsOf(['one']), open: ['get_state'], close: [], openCityPanel: ['get_city_panel'], openForeignCity: [], hex: [], gesture: [] };
    assert.deepEqual(calls, names.flatMap((event) => reads[event]), name);
    assert.equal($('.civ-cup') !== null, names.includes('open'), name);
    assert.equal($('.civ-cfp') !== null, names.includes('openForeignCity'), name);
    if (names.includes('open')) await callsOf(events.close);
    if (names.includes('openForeignCity')) await callsOf(() => emit(FOREIGN_PICK_EVENT, { kind: 'close', id: FOREIGN_PICK.id }));
    assert.equal($('.civ-ux-frame') !== null, names.includes('openCityPanel'), name);
    if (names.includes('openCityPanel')) await callsOf(() => $('#civ-v-map-close').click());
  }
});

test('changes without a press leave the list open', async () => {
  await startWithCity();
  await openByPlayer();
  toMap();
  for (const name of ['a march', 'Escape cancels the march and the selection']) {
    assert.deepEqual(await callsOf(() => play(step(name))), readsOf(['one']));
    assert.ok(list(), name);
  }
});

test('a list opened just after the press stays open when the news of the press is late', async () => {
  await startWithCity();
  toMap(); // the press; the render thread is busy with a slow frame
  await openByPlayer();
  assert.deepEqual(await callsOf(() => pressMap()), []);
  assert.ok(list(), 'the press is older than the list');
  // Also when the list is still being read.
  await callsOf(() => medallion().click());
  assert.equal(list(), null);
  toMap();
  toMain();
  const answer = holdNext('render_session');
  medallion().click();
  await wait(10);
  pressMap();
  answer();
  await until('the list', list);
  // The next press is newer, whether its news comes at once or after the player is back.
  toMap();
  await callsOf(() => pressMap());
  assert.equal(list(), null);
  await openByPlayer();
  toMap();
  toMain();
  await callsOf(() => pressMap());
  assert.equal(list(), null, 'back in main without a click on the medallion');
});

test('a press while the list is being read: it does not open; the next click opens it', async () => {
  await startWithCity();
  toMain();
  const answer = holdNext('render_session');
  await callsOf(async () => {
    medallion().click();
    await wait(10);
    toMap();
    pressMap();
    answer();
  });
  assert.equal(list(), null);
  await openByPlayer();
  assert.ok(list());
});

// R-CLAUDE-R3D-D2-FOREIGN-CITY-CLICK-20270101 (round 2 addendum, point 1): "information" at a foreign city opens the hex panel
// of the city, as the web `showForeignCityHexContext` does, and closes the choice. Here the real button is clicked.
test('"information" at a foreign city opens the hex panel of its hex and closes the choice', async () => {
  await startWithCity();
  const outline = $('[data-selected-hex]');
  assert.equal(outline.getAttribute('visibility'), 'hidden');
  await callsOf(() => emit(FOREIGN_PICK_EVENT, { kind: 'open', pick: { ...FOREIGN_PICK, sessionGeneration: rust.generation } }));
  assert.ok($('.civ-cfp'), 'the choice is shown');
  rust.inputs.length = 0;
  await callsOf(() => $('.civ-cfp [data-act="info"]').click());
  assert.equal($('.civ-cfp'), null, 'the choice closes');
  assert.deepEqual([outline.getAttribute('data-q'), outline.getAttribute('data-r')], ['128', '60'], 'the hex of the city is picked');
  assert.equal(outline.getAttribute('visibility'), null);
  assert.ok($('[data-hex-selection] [data-role="hex-info"]'), 'the hex panel of main shows');
  assert.deepEqual(rust.inputs, [{ kind: 'cityPickClosed', id: FOREIGN_PICK.id, focusMap: true }]);
});

test('a press on the map of another session does nothing', async () => {
  await startWithCity();
  await openByPlayer();
  toMap();
  for (const other of [rust.generation - 1, rust.generation + 1, 0]) {
    assert.deepEqual(await callsOf(() => pressMap(other)), []);
    assert.ok(list());
  }
  // The old game's press arrives when the new game is shown and its list is open.
  const old = rust.generation;
  await startWithCity();
  await openByPlayer();
  toMap();
  await callsOf(() => pressMap(old));
  assert.ok(list());
  await callsOf(() => pressMap());
  assert.equal(list(), null);
});

test('a list closed by a press takes no Escape', async () => {
  await startWithCity();
  await openByPlayer();
  toMap();
  await callsOf(() => pressMap());
  toMain();
  await callsOf(() => press('Escape'));
  assert.deepEqual(rust.inputs, [{ kind: 'keyDown', key: 'Escape' }]);
});

// Measurement on the answers left by the Rust test `perf_refresh_reads_on_the_largest_map` (CIV_STATE_EVENT_DUMP).
const dump = process.env.CIV_STATE_EVENT_DUMP;
test('measurement: one refresh on the largest map', { skip: !dump && 'on demand' }, async (t) => {
  const text = readFileSync(join(dump, 'render.json'), 'utf8');
  await startWithCity();
  await openList();
  answerFrame = (sessionGeneration) => ({ ...JSON.parse(text), sessionGeneration });
  const times = [];
  for (let i = 0; i < 9; i += 1) {
    const before = redraws;
    const t0 = performance.now();
    play(step('a march'));
    while (redraws === before) await new Promise((done) => setImmediate(done));
    times.push(performance.now() - t0);
  }
  answerFrame = rendered;
  const { width, height } = JSON.parse(text).map;
  t.diagnostic(`${width}x${height}: event to redrawn panels ${times.map((ms) => ms.toFixed(0)).join(', ')} ms (jsdom, canvas not drawn)`);
});
