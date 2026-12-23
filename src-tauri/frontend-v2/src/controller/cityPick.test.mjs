// R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223: a click on an own city with units in the 3D window opens
// "city or unit?" in `main`. Two real pages in jsdom: public/map3d/input.js (`map`) and the bundled main.ts (`W`); only
// the wizard and Rust are fake. The fake gives the event of testdata/city-pick.json for the payloads of a click; the
// Rust tests of `gpu3d/map_click.rs` get the same event from the same payloads and take the same answers.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'city-pick-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const read = (path) => readFileSync(join(root, path), 'utf8');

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
W.HTMLCanvasElement.prototype.getContext = () => null;

const testdata = (name) => JSON.parse(read(`../src/gpu3d/testdata/${name}`));
const FIXTURE = testdata('city-pick.json');
const CLICK = testdata('map-click.json').find((g) => g.name === 'click' && g.dpr === 1);
const KEYS = testdata('map-keys.json');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const frameFixture = JSON.parse(read('src/rendering/fixtures/render-session-full.json'));
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

const CITY = { x: 1, y: 1 };
/** Fake Rust. `log` = changes of the engine state; `answers` = what `main` sent about the choice. */
const rust = {
  generation: 0, turn: 1, selected: null, units: [], city: null, pick: 0, open: 0, log: [], answers: [], hold: {},
  refuse: null, listeners: new Map(),
};
const newUnits = () => [1, 2].map((id) => ({ id, ownerId: 1, position: { ...CITY }, movement: id === 1 ? 3 : 2, movementMax: 3 }));
const state = () => ({
  sessionId: `s-${rust.generation}`,
  turn: rust.turn,
  map: { width: frameFixture.map.width, height: frameFixture.map.height, tileCount: 1 },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
  selectedUnitId: rust.selected,
  units: structuredClone(rust.units),
  cities: rust.city ? [structuredClone(rust.city)] : [],
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Rzym', aiOwners: [] },
});
const rendered = (sessionGeneration) => {
  const copy = structuredClone(frameFixture);
  Object.assign(copy.frame, {
    turn: rust.turn,
    viewer: { ownerId: 1, fogActive: true },
    owners: [{ ownerId: 1, color: 0x3b7dd8 }],
    units: rust.units.map((u) => ({
      id: u.id, ownerId: 1, typeId: 'Wojownik', hex: { q: u.position.x, r: u.position.y }, ruchMax: 3, ruchLeft: 2, hp: 10,
      hpMax: 10, inGarnizon: false, isGeneral: false,
    })),
    cities: [],
  });
  return { ...copy, sessionGeneration };
};
function newSession(city) {
  Object.assign(rust, { generation: rust.generation + 1, turn: 1, selected: null, units: newUnits(), city });
}
const ROME = { id: 1, ownerId: 1, name: 'Rzym', position: CITY };
async function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  if (command.kind === rust.refuse) throw new Error(`refused ${command.kind}`);
  if (command.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (command.kind === 'create_session') newSession(null);
  else if (command.kind === 'select_unit') { rust.selected = command.unit_id; rust.log.push(`select ${command.unit_id}`); }
  else if (command.kind === 'clear_selection') { rust.selected = null; rust.log.push('clear'); }
  else if (command.kind === 'advance_turn') { rust.log.push('turn'); Object.assign(rust, { turn: rust.turn + 1, selected: null }); }
  else if (command.kind === 'save_game') extra.saveGame = JSON.stringify({ turn: rust.turn });
  else if (command.kind === 'load_game') newSession(ROME);
  else assert.equal(command.kind, 'get_state');
  const response = { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
  await rust.hold[command.kind];
  return response;
}
const emit = (name, payload) => { for (const handler of rust.listeners.get(name) ?? []) handler({ payload: structuredClone(payload) }); };
/** `run_click` and `World::click`: found the city, march, ask for a choice, or cancel it. */
function mapClick() {
  if (rust.open) {
    const id = rust.open;
    rust.open = 0;
    emit('map3d://city-pick', { kind: 'close', id });
  } else if (!rust.city) {
    rust.city = structuredClone(ROME);
    rust.log.push('found');
  } else if (rust.selected !== null) {
    rust.log.push(`march ${rust.selected}`);
  } else {
    rust.pick += 1;
    rust.open = rust.pick;
    const pick = { ...FIXTURE.open.pick, id: rust.open, sessionGeneration: rust.generation, turn: rust.turn };
    emit('map3d://city-pick', { kind: 'open', pick });
  }
}
let sentByMap = [];
function windowInput(sender, input) {
  if (sender === 'main') {
    if (!input.kind.startsWith('cityPick')) return;
    rust.answers.push(input);
    if (input.kind === 'cityPickClosed' && input.id === rust.open) rust.open = 0;
    return;
  }
  const key = KEYS.find((s) => s.event && same(s.sent, input));
  if (key) emit('map3d://key', key.event);
  sentByMap.push(input);
  if (same(sentByMap.slice(-CLICK.sent.length), CLICK.sent)) { sentByMap = []; mapClick(); }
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
      if (command === 'gpu3d_input') { windowInput('main', JSON.parse(JSON.stringify(args.input))); return null; }
      if (command === 'render_session') {
        await rust.hold.render_session;
        if (rust.refuse === command || args.sessionGeneration !== rust.generation) throw new Error('stale');
        return rendered(args.sessionGeneration);
      }
      assert.equal(command, 'engine_command');
      return engineCommand(args.request);
    },
  },
};
const map = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
map.__TAURI__ = { core: { async invoke(command, { input }) {
  assert.equal(command, 'gpu3d_input');
  windowInput('map3d', JSON.parse(JSON.stringify(input)));
} } };
map.eval(read('public/map3d/input.js'));

await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

const $ = (selector) => W.document.querySelector(selector);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(what, predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) return;
    await wait(5);
  }
  assert.fail(`timeout: ${what}`);
}
/** A mouse click in the middle of the 3D window: DOM events of its page. */
const clickMap = () => {
  for (const [type, init] of CLICK.events) {
    map.document.body.dispatchEvent(new map.MouseEvent(type, { bubbles: true, cancelable: true, ...init }));
  }
};
const press = (win, key, code = key) => win.document.body.dispatchEvent(
  new win.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }),
);
const dialog = () => $('.civ-cup');
const button = (act) => $(`.civ-cup [data-act="${act}"]`);
/** What `action` did, after everything it started has settled. */
async function effect(action) {
  Object.assign(rust, { log: [], answers: [] });
  await action();
  await wait(60);
  return { log: rust.log, answers: rust.answers };
}
const shownAnswer = () => ({ ...FIXTURE.shown, id: rust.pick });
const closedAnswer = (focusMap = true) => ({ ...FIXTURE.closed, id: rust.pick, focusMap });
function holdAnswer(command) {
  let release;
  rust.hold[command] = new Promise((done) => { release = done; });
  return () => { delete rust.hold[command]; release(); };
}
/** New game: the city is founded with a click on the map, like the player does. */
async function startGame() {
  const before = $('#app > section');
  void globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('session view', () => $('#app > section') !== before && $('.civ-minimap-hud'));
  assert.deepEqual((await effect(clickMap)).log, ['found']);
  assert.equal(dialog(), null);
}
async function startAndAsk() {
  await startGame();
  assert.deepEqual(await effect(clickMap), { log: [], answers: [shownAnswer()] });
  assert.ok(dialog());
}
const quietly = async (action) => {
  const { warn } = console;
  console.warn = () => {};
  try { return await action(); } finally { console.warn = warn; }
};

// The wizard starts one game per window, so no session is on the screen when a start fails.
test('a game that fails to start leaves no choice, also after a click on its map', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  const newGame = () => [...W.document.querySelectorAll('button')].find((b) => b.textContent === 'Nowa gra');
  await until('start screen', () => newGame() && rust.listeners.size > 1);
  newGame().click();
  await until('wizard', () => globalThis.__flowConfig);

  const show = holdAnswer('render_session');
  void globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('created', () => rust.generation === 1);
  rust.city = structuredClone(ROME);
  assert.deepEqual((await effect(clickMap)).answers, [closedAnswer(false)], 'while it starts');
  assert.equal(dialog(), null);
  rust.refuse = 'render_session';
  show();
  await until('error screen', () => $('#app > h1')?.textContent.includes('potwierdz'));
  rust.refuse = null;
  assert.deepEqual((await effect(clickMap)).answers, [closedAnswer(false)], 'after the failure');
  assert.deepEqual([dialog(), rust.open], [null, 0]);
});

test('right after the first city: the click asks, the unit is selected, the next click marches', async () => {
  await startAndAsk();
  const text = (act) => button(act).textContent.replace(/\s+/g, ' ').trim();
  assert.match(text('city'), /Miasto\s*Rzym\s*Ludność 1$/);
  assert.match(text('unit'), /Jednostka\s*Wojownik\s*Armia — 2 jednostki\s*HP 100% · Ruch 2\/3$/);
  assert.equal(W.document.activeElement, button('city'));

  assert.deepEqual(await effect(() => button('unit').click()), { log: ['select 2'], answers: [closedAnswer()] });
  assert.equal(dialog(), null);
  assert.equal(rust.selected, 2);
  assert.deepEqual((await effect(clickMap)).log, ['march 2']);
});

for (const [label, win] of [['3D window', map], ['main', W]]) {
  test(`${label}: 2 selects the unit, 1 is the city, which has no panel yet`, async () => {
    await startAndAsk();
    assert.deepEqual(await effect(() => press(win, '2', 'Digit2')), { log: ['select 2'], answers: [closedAnswer()] });
    await startAndAsk();
    assert.deepEqual(await effect(() => press(win, '1', 'Digit1')), { log: [], answers: [closedAnswer()] });
    assert.equal(dialog(), null);
    assert.deepEqual(await effect(() => { press(win, '1', 'Digit1'); press(win, '2', 'Digit2'); }), { log: [], answers: [] });
  });

  test(`${label}: Escape closes only the choice`, async () => {
    await startAndAsk();
    rust.selected = 1; // whatever is selected stays
    assert.deepEqual(await effect(() => press(win, 'Escape')), { log: [], answers: [closedAnswer()] });
    assert.deepEqual([dialog(), rust.selected], [null, 1]);
  });

  // In a browser Space also presses the focused tile, as in the web; jsdom does not press buttons with keys.
  test(`${label}: Space does not switch armies under the choice, N ends the turn and closes it`, async () => {
    await startAndAsk();
    assert.deepEqual(await effect(() => press(win, ' ', 'Space')), { log: [], answers: [] });
    assert.ok(dialog());
    assert.deepEqual(await effect(() => press(win, 'n', 'KeyN')), { log: ['turn'], answers: [closedAnswer()] });
    assert.equal(dialog(), null);
    assert.deepEqual((await effect(clickMap)).answers, [shownAnswer()], 'the next turn asks again');
    assert.deepEqual((await effect(() => press(win, '2', 'Digit2'))).log, ['select 2']);
    assert.deepEqual((await effect(() => press(win, ' ', 'Space'))).log, ['select 1'], 'Space works again');
  });
}

test('Cancel, the backdrop and a click on the map close without a choice', async () => {
  await startAndAsk();
  assert.deepEqual(await effect(() => button('cancel').click()), { log: [], answers: [closedAnswer()] });
  assert.deepEqual((await effect(clickMap)).answers, [shownAnswer()]);
  assert.deepEqual(await effect(() => $('.civ-cup-overlay').click()), { log: [], answers: [closedAnswer()] });
  assert.deepEqual((await effect(clickMap)).answers, [shownAnswer()]);
  // The map window has the focus already.
  assert.deepEqual(await effect(clickMap), { log: [], answers: [closedAnswer(false)] });
  assert.equal(dialog(), null);
  assert.deepEqual((await effect(clickMap)).answers, [shownAnswer()], 'the map works on');
});

test('the open army list goes away when the choice opens', async () => {
  await startGame();
  $('.civ-map-toolbar [data-act="army"]').click();
  await until('army list', () => $('.civ-army-list-hud.open'));
  await effect(clickMap);
  assert.ok(dialog());
  assert.equal($('.civ-army-list-hud.open'), null);
});

test('a load closes the choice; a click of the old session never opens or selects', async () => {
  await startGame();
  $('[data-action="save-game"]').click();
  await until('saved', () => !$('[data-action="load-game"]').disabled);
  await effect(clickMap);
  assert.ok(dialog());
  assert.deepEqual(await effect(() => $('[data-action="load-game"]').click()), { log: [], answers: [closedAnswer(false)] });
  assert.equal(dialog(), null);

  // The engine has the loaded game, `main` still shows the old one.
  const show = holdAnswer('render_session');
  $('[data-action="load-game"]').click();
  await wait(20);
  rust.generation -= 1; // the click was made before the load
  mapClick();
  rust.generation += 1;
  await wait(20);
  assert.equal(dialog(), null);
  show();
  await wait(60);
  assert.equal(rust.open, 0, 'the map is free');

  // The choice is on the screen, the engine starts another game.
  await effect(clickMap);
  assert.ok(dialog());
  newSession(ROME);
  assert.deepEqual((await effect(() => button('unit').click())).log, []);
  rust.generation -= 1;
});

test('the click is checked against the engine before the choice opens', async () => {
  for (const change of [
    () => { rust.generation += 1; },
    () => { rust.turn += 1; },
    () => { rust.units[0].position = { x: 2, y: 1 }; },
    () => { rust.units.pop(); },
    () => { rust.city.ownerId = 2; },
    () => { rust.refuse = 'get_state'; },
  ]) {
    await startGame();
    const { answers } = await quietly(() => effect(() => { clickMap(); change(); }));
    assert.deepEqual([dialog(), answers], [null, [closedAnswer(false)]], String(change));
    rust.refuse = null;
  }
});

test('a unit that has left the city or died is not selected', async () => {
  for (const change of [
    () => { rust.units[1].position = { x: 2, y: 1 }; },
    () => { rust.units.pop(); },
    () => { rust.units[1].ownerId = 2; },
    () => { rust.turn += 1; },
  ]) {
    await startAndAsk();
    change();
    assert.deepEqual((await effect(() => button('unit').click())).log, [], String(change));
    assert.equal(rust.selected, null);
  }
});

test('Escape, N and a second click before the choice is on the screen leave none behind', async () => {
  for (const act of [() => press(map, 'Escape'), () => press(W, 'n', 'KeyN'), clickMap]) {
    await startGame();
    const { answers, log } = await effect(async () => {
      const answer = holdAnswer('get_state');
      clickMap();
      press(map, ' ', 'Space');
      act();
      await wait(20);
      answer();
    });
    assert.deepEqual([dialog(), rust.open, answers], [null, 0, [closedAnswer(false)]], String(act));
    assert.ok(!log.some((l) => l.startsWith('select')), 'no Space');
  }
});

test('N refuses while a turn is ending and the click with it', async () => {
  await startGame();
  const finish = holdAnswer('advance_turn');
  const { answers } = await effect(async () => {
    press(map, 'n', 'KeyN');
    await wait(20);
    clickMap();
    await wait(20);
    finish();
  });
  assert.deepEqual([dialog(), answers], [null, [closedAnswer(false)]]);
});
