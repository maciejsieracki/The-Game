// R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D-20261231: Ctrl or Meta with S and L in the 3D window and in `main`, like web
// `main.ts:44012-44024` @07d2fbd72. Two real pages in jsdom: public/map3d/input.js (`map`) and the bundled main.ts
// (`W`); only the wizard and Rust are fake. The fake passes a key of the map window on by looking it up in
// testdata/save-keys.json; the Rust tests in `gpu3d/window_keys.rs` check the same fixture against the real command
// handler and run the same commands on the real engine and slot files.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';
import { NOBODY_KNOWN } from './diploList.fixture.mjs';
import { quickSaveLabel } from './controller/saveLabel.ts';
import { translator } from './i18n/testTranslator.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'save-keys-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const read = (path) => readFileSync(join(root, path), 'utf8');

const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void { (globalThis as any).__flowHidden += 1; }',
  '',
].join('\n'));

const W = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' }).window;
// Closing the window drops its timers (map3d loading board), so the process exits at once.
test.after(() => W.close());
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getContext = () => null;

const steps = JSON.parse(read('../src/gpu3d/testdata/save-keys.json'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fixture = JSON.parse(read('src/rendering/fixtures/render-session-full.json'));
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

/**
 * Fake Rust. `log` = what reached the engine, the slot files and the windows, in order. `slots` = the slot files of the
 * shell (`save_slots.rs`). `hold` = command -> promise: the command is done, its answer waits.
 */
const rust = {
  view: '3d', generation: 0, turn: 1, log: [], hold: {}, refuse: null, onKey: [], onBattle: [], fromMain: [],
  slots: new Map(), lastPlayed: null,
};
const state = () => ({
  sessionId: `s-${rust.generation}`,
  turn: rust.turn,
  map: { width: fixture.map.width, height: fixture.map.height, tileCount: 1 },
  params: { civId: 'grecja', civName: 'Grecy', mapSize: 'Standardowy', difficulty: 'Normalny', unsupportedFeatures: [] },
  selectedUnitId: null,
  units: [{ id: 11, ownerId: 1, position: { x: 3, y: 0 }, movement: 2, movementMax: 2 }],
  cities: [{ id: 1, ownerId: 1, name: 'Ateny', position: { x: 1, y: 1 }, isCapital: true }],
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Ateny', aiOwners: [] },
});
const rendered = (sessionGeneration) => {
  const copy = structuredClone(fixture);
  Object.assign(copy.frame, { turn: rust.turn, viewer: { ownerId: 1, fogActive: true }, owners: [{ ownerId: 1, color: 0x3b7dd8 }], units: [], cities: [] });
  return { ...copy, sessionGeneration };
};
const meta = (slot) => {
  const { content, label, savedAt } = rust.slots.get(slot);
  return { slotId: slot, label, tura: JSON.parse(content).turn, savedAt, mapSize: 'Standardowy', worldType: 'kontynenty',
    civId: 'grecja', unitsCount: 3, citiesCount: 1, seed: 7, saveOrigin: '' };
};
const refuse = (command) => { if (command === rust.refuse) throw new Error(`refused ${command}`); };
async function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  refuse(command.kind);
  if (command.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (command.kind === 'create_session') Object.assign(rust, { generation: rust.generation + 1, turn: 1 });
  else if (command.kind === 'advance_turn') { rust.log.push('turn'); rust.turn += 1; }
  else if (command.kind === 'save_game') {
    if (rust.generation === 0) throw new Error('no session');
    rust.log.push('save');
    extra.saveGame = JSON.stringify({ turn: rust.turn });
  } else if (command.kind === 'load_game') {
    rust.log.push(`load ${JSON.parse(command.save).turn}`);
    Object.assign(rust, { generation: rust.generation + 1, turn: JSON.parse(command.save).turn });
  } else if (command.kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
  else if (command.kind === 'clear_selection') rust.log.push('clear');
  else assert.equal(command.kind, 'get_state');
  const response = { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
  await rust.hold[command.kind];
  return response;
}
/** The commands of `save_slots.rs`. */
function slotCommand(command, args) {
  refuse(command);
  if (command === 'list_saves') {
    return { slots: [...rust.slots.keys()].map(meta), lastPlayed: rust.lastPlayed, autosaves: [], storageAvailable: true, diskSlotPrefix: 'fsa:' };
  }
  if (command === 'write_save') {
    rust.log.push(`write ${args.slot}`);
    rust.slots.set(args.slot, { content: args.content, label: args.label, savedAt: args.savedAt });
    return meta(args.slot);
  }
  if (command === 'set_last_played') { rust.log.push(`last ${args.slot}`); rust.lastPlayed = args.slot; return null; }
  assert.equal(command, 'read_save');
  rust.log.push(`read ${args.slot}`);
  const entry = rust.slots.get(args.slot);
  if (!entry) throw Object.assign(new Error('no save'), { code: 'not_found' });
  return entry.content;
}
/** `gpu3d_input` of both windows. */
function windowInput(sender, input) {
  if (sender === 'map3d') {
    for (const step of steps) {
      if (step.event && same(step.sent.at(-1), input)) {
        for (const handler of rust.onKey) handler({ payload: structuredClone(step.event) });
        return;
      }
    }
    return;
  }
  if (input.kind === 'loadListShown') rust.log.push('raise');
  rust.fromMain.push(input);
}
W.__TAURI__ = {
  event: {
    async listen(name, handler) {
      if (name === 'map3d://key') rust.onKey.push(handler);
      if (name === 'map3d://battle') rust.onBattle.push(handler);
      return () => { rust.onKey = rust.onKey.filter((other) => other !== handler); };
    },
  },
  core: {
    async invoke(command, args) {
      if (command === 'get_language_setting') return 'pl';
      if (command === 'get_map_view') return { available: true, stored: rust.view, view: rust.view };
      if (command === 'set_map_view') { rust.view = args.view; return { available: true, stored: rust.view, view: rust.view }; }
      if (command === 'focus_map3d') { rust.log.push('focus map'); return { available: true, stored: rust.view, view: rust.view }; }
      if (command === 'gpu3d_input') { windowInput('main', args.input); return null; }
      if (command === 'render_session') {
        refuse(command);
        assert.equal(args.sessionGeneration, rust.generation);
        return rendered(args.sessionGeneration);
      }
      if (command.endsWith('_save') || command.endsWith('_saves') || command === 'set_last_played') {
        const answer = slotCommand(command, args);
        await rust.hold[command];
        return answer;
      }
      assert.equal(command, 'engine_command');
      return engineCommand(args.request);
    },
  },
};

/** The map window: its page with the real script; `sentByMap` = payloads of its `gpu3d_input` calls. */
const sentByMap = [];
const map = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
map.__TAURI__ = { core: { async invoke(command, { input }) {
  assert.equal(command, 'gpu3d_input');
  sentByMap.push(JSON.parse(JSON.stringify(input)));
  windowInput('map3d', sentByMap.at(-1));
} } };
map.eval(read('public/map3d/input.js'));

// Two entries keep the output name `main.js`.
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

const $ = (selector) => W.document.querySelector(selector);
const $$ = (selector) => [...W.document.querySelectorAll(selector)];
const byText = (text) => $$('button').find((b) => b.textContent === text);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(what, predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) return;
    await wait(5);
  }
  assert.fail(`timeout: ${what}`);
}
/** One DOM keydown in the window which has the focus; `true` = the page kept it from the webview. */
function press(win, init, target = win.document.body) {
  const event = new win.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}
const CTRL_S = { key: 's', code: 'KeyS', ctrlKey: true };
const CTRL_L = { key: 'l', code: 'KeyL', ctrlKey: true };
const ESCAPE = { key: 'Escape', code: 'Escape' };
const N = { key: 'n', code: 'KeyN' };
/** What `action` did, after everything it started has settled. */
async function logOf(action) {
  rust.log = [];
  await action();
  await wait(80);
  return rust.log;
}
const SAVED = ['save', 'write autosave', 'last autosave'];
const toast = () => $('#civ-hint-toast')?.textContent ?? '';
const clearToast = () => { if ($('#civ-hint-toast')) $('#civ-hint-toast').textContent = ''; };
const dialogs = () => $$('.civ-sl');
const shownTurn = () => $('#app').textContent.match(/Tura:?\s*(\d+)/)?.[1];
const dialogButton = (action) => $$('.civ-sl-btns button').at(action === 'load' ? -1 : 0);
/** Closes the list without a choice (the web `cancelBtn`). */
const cancel = async () => { dialogButton('cancel').click(); await wait(20); };
async function startGame() {
  const before = $('#app > section');
  void globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('session view', () => $('#app > section') !== before && $('.civ-minimap-hud'));
  clearToast();
}
const resetSlots = () => { rust.slots.clear(); rust.lastPlayed = null; };
const loadButton = () => $('[data-action="load-game"]');
const saveButton = () => $('[data-action="save-game"]');
/** `map3d://battle`, as the render loop tells it. */
const battle = (open) => { for (const handler of rust.onBattle) handler({ payload: open }); };
/** The same test for a key of either window. */
const inBoth = (name, run) => {
  for (const [label, win] of [['3D window', map], ['main', W]]) test(`${label}: ${name}`, () => run(win, win === map));
};

test('start screen: no game to save; the list says there is no save', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  await until('start screen', () => byText('Nowa gra') && rust.onKey.length > 0);
  assert.deepEqual(await logOf(() => { assert.equal(press(W, CTRL_S), true); }), []);
  assert.deepEqual(await logOf(() => { assert.equal(press(W, CTRL_L), true); }), []);
  assert.equal(toast(), 'Brak zapisów na tym urządzeniu.'); // i18n-allow: web hint
  assert.equal(dialogs().length, 0);
  // A key of the map window before any game does nothing.
  assert.deepEqual(await logOf(() => { press(map, CTRL_S); press(map, CTRL_L); }), []);
});

test('Ctrl+L under the wizard loads a game from the list, as the web loads over its menu', async () => {
  byText('Nowa gra').click();
  await until('wizard', () => globalThis.__flowConfig);
  rust.slots.set('autosave', { content: '{"turn":5}', label: 'x', savedAt: '2026-12-31T00:00:00.000Z' });
  assert.deepEqual(await logOf(() => press(W, CTRL_L)), []);
  globalThis.__flowHidden = 0;
  const log = await logOf(() => dialogButton('load').click());
  assert.deepEqual(log, ['read autosave', 'load 5', 'last autosave']);
  await until('session view', () => shownTurn() === '5' && $('.civ-minimap-hud'));
  assert.equal(globalThis.__flowHidden, 1, 'the wizard does not stay over the loaded game');
  // No last save in this page yet: the button reads the first quick save at once.
  assert.equal(W.localStorage.getItem('civ.frontend-v2.lastSave'), null);
  assert.equal(loadButton().disabled, true);
  assert.equal(loadButton().title, translator('pl')('save-none'));
  assert.deepEqual(await logOf(() => press(W, CTRL_S)), SAVED, 'the loaded game is a game like any other');
  assert.equal(loadButton().disabled, false);
  assert.equal(loadButton().title, '');
  assert.deepEqual(await logOf(() => loadButton().click()), ['load 5']);
});

test('fixture: DOM key of the map window -> its payloads -> the effect in main, once', async () => {
  await startGame();
  for (const step of steps) {
    resetSlots();
    rust.slots.set('autosave', { content: '{"turn":5}', label: 'x', savedAt: '2026-12-31T00:00:00.000Z' });
    const what = JSON.stringify(step.dom);
    sentByMap.length = 0;
    let prevented;
    const log = await logOf(() => { prevented = press(map, step.dom); });
    assert.deepEqual(sentByMap, step.sent, what);
    assert.equal(prevented, step.prevented, what);
    assert.deepEqual(log, { save: SAVED, load: ['raise'] }[step.effect] ?? [], what);
    assert.equal(dialogs().length, step.effect === 'load' ? 1 : 0, what);
    if (dialogs().length) await cancel();
  }
});

test('the same keys of main act the same and ask for no other window', async () => {
  await startGame();
  for (const step of steps) {
    resetSlots();
    rust.slots.set('autosave', { content: '{"turn":5}', label: 'x', savedAt: '2026-12-31T00:00:00.000Z' });
    const what = JSON.stringify(step.dom);
    rust.fromMain = [];
    const log = await logOf(() => press(W, step.dom));
    assert.deepEqual(log, step.effect === 'save' ? SAVED : [], what);
    assert.equal(dialogs().length, step.effect === 'load' ? 1 : 0, what);
    // Only the pan of the camera goes to the map window.
    assert.deepEqual(rust.fromMain.filter((i) => i.kind === 'keyDown'), [], what);
    if (dialogs().length) await cancel();
  }
});

inBoth('Ctrl+S writes the engine save into the slot autosave under the web name and says so', async (win) => {
  await startGame();
  resetSlots();
  assert.deepEqual(await logOf(() => press(win, CTRL_S)), SAVED);
  assert.deepEqual(rust.slots.get('autosave').content, '{"turn":1}');
  assert.equal(rust.slots.get('autosave').label, 'Szybki zapis · Ateny · rok 4000 p.n.e. · tura 1 · Standardowy · Normalny'); // i18n-allow: web save name
  assert.match(rust.slots.get('autosave').savedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
  assert.equal(toast(), 'Szybki zapis (tura 1)');
  // The button of this window loads the same save.
  press(W, N);
  await until('turn 2', () => shownTurn() === '2');
  assert.deepEqual(await logOf(() => loadButton().click()), ['load 1']);
});

inBoth('Ctrl+L lists the slots; the pick is read, loaded and shown', async (win, fromMap) => {
  await startGame();
  resetSlots();
  await logOf(() => press(win, CTRL_S));
  press(W, N);
  await until('turn 2', () => shownTurn() === '2');
  clearToast();
  const opened = await logOf(() => press(win, CTRL_L));
  assert.deepEqual(opened, fromMap ? ['raise'] : []);
  assert.equal(dialogs().length, 1);
  const log = await logOf(() => dialogButton('load').click());
  assert.deepEqual(log.filter((entry) => entry !== 'focus map'), ['read autosave', 'load 1', 'last autosave']);
  assert.equal(log.includes('focus map'), fromMap, 'the keyboard goes back to the window that asked');
  assert.equal(shownTurn(), '1');
  assert.equal(dialogs().length, 0);
  assert.match(toast(), /^Wczytano: «Szybki zapis · Ateny .*» \(tura 1\)\n/); // i18n-allow: web hint
});

test('the loading board of a slot load names the save; the load button keeps the map size', async () => {
  await startGame();
  const boardMeta = () => $('.civ-map-load-overlay .civ-map-load-meta')?.textContent;
  // Web: `meta.label || slotId`.
  for (const [label, shown] of [['Rzym · tura 5', '«Rzym · tura 5»'], ['', '«autosave»']]) { // i18n-allow: save label data
    resetSlots();
    rust.slots.set('autosave', { content: '{"turn":5}', label, savedAt: '2026-12-31T00:00:00.000Z' });
    await logOf(() => press(W, CTRL_L));
    await logOf(() => dialogButton('load').click());
    assert.equal(boardMeta(), shown);
  }
  await logOf(() => press(W, CTRL_S));
  await logOf(() => loadButton().click());
  const { width, height } = fixture.map;
  assert.equal(boardMeta(), `${width}×${height}`, 'the last save of the button has no slot');
});

inBoth('a list closed without a pick loads nothing and gives the keyboard back', async (win, fromMap) => {
  await startGame();
  resetSlots();
  rust.slots.set('autosave', { content: '{"turn":5}', label: 'x', savedAt: '2026-12-31T00:00:00.000Z' });
  await logOf(() => press(win, CTRL_L));
  const log = await logOf(() => press(W, ESCAPE)); // the list is in `main`, so is the keyboard
  assert.deepEqual(log, fromMap ? ['focus map'] : []);
  assert.equal(dialogs().length, 0);
});

test('Ctrl+L held or pressed twice leaves one list', async () => {
  await startGame();
  resetSlots();
  rust.slots.set('autosave', { content: '{"turn":5}', label: 'x', savedAt: '2026-12-31T00:00:00.000Z' });
  press(map, CTRL_L);
  press(map, { ...CTRL_L, repeat: true });
  press(W, CTRL_L);
  await wait(80);
  assert.equal(dialogs().length, 1);
  assert.equal($$('.civ-sl-box').length, 1);
  assert.equal($$('.civ-sl-row').length, 1);
  // Another press with the list on the screen draws it anew, still once.
  await logOf(() => press(W, CTRL_L));
  assert.equal($$('.civ-sl-box').length, 1);
  await cancel();
});

test('every press is one save, also a repeat, as in the web', async () => {
  await startGame();
  resetSlots();
  const log = await logOf(async () => {
    press(map, CTRL_S);
    await wait(40);
    press(map, { ...CTRL_S, repeat: true });
  });
  assert.deepEqual(log, [...SAVED, ...SAVED]);
});

test('a text field of main does not keep the save keys, as in the web', async () => {
  await startGame();
  resetSlots();
  const input = W.document.body.appendChild(W.document.createElement('input'));
  input.focus();
  assert.deepEqual(await logOf(() => press(W, CTRL_S, input)), SAVED);
  input.remove();
});

test('a quick save holds nothing up: N right after it ends the turn', async () => {
  await startGame();
  resetSlots();
  let release;
  rust.hold.save_game = new Promise((done) => { release = done; });
  const log = await logOf(async () => {
    press(map, CTRL_S);
    await wait(10);
    press(W, N);
    await wait(40);
    delete rust.hold.save_game;
    release();
  });
  assert.deepEqual(log, ['save', 'turn', 'write autosave', 'last autosave']);
  assert.equal(shownTurn(), '2');
});

test('a quick save leaves the buttons of a running save disabled', async () => {
  await startGame();
  resetSlots();
  let release;
  rust.hold.save_game = new Promise((done) => { release = done; });
  saveButton().click();
  await wait(20);
  delete rust.hold.save_game;
  assert.deepEqual(await logOf(() => press(map, CTRL_S)), SAVED);
  assert.deepEqual([saveButton().disabled, loadButton().disabled], [true, true]);
  release();
  await until('saved', () => !saveButton().disabled);
  assert.equal(loadButton().disabled, false);
});

test('a load by the button closes an open list, as every load of the web does', async () => {
  await startGame();
  resetSlots();
  await logOf(() => press(W, CTRL_S));
  await logOf(() => press(W, CTRL_L));
  assert.equal(dialogs().length, 1);
  await logOf(() => loadButton().click());
  assert.equal(dialogs().length, 0);
});

inBoth('under a battle the list is out of sight and no window is moved until it is over', async (win, fromMap) => {
  await startGame();
  resetSlots();
  rust.slots.set('autosave', { content: '{"turn":5}', label: 'x', savedAt: '2026-12-31T00:00:00.000Z' });
  battle(true);
  assert.deepEqual(await logOf(() => press(win, CTRL_L)), []);
  assert.equal(dialogs().length, 1);
  assert.equal(dialogs()[0].style.visibility, 'hidden');
  // Another press draws the list anew, still under the battle.
  assert.deepEqual(await logOf(() => press(win, CTRL_L)), []);
  assert.equal(dialogs().length, 1);
  assert.equal(dialogs()[0].style.visibility, 'hidden');
  assert.deepEqual(await logOf(() => battle(false)), fromMap ? ['raise'] : []);
  assert.equal(dialogs()[0].style.visibility, '');
  await cancel();
});

test('a battle that begins hides an open list; Escape closes it there, as in the web', async () => {
  await startGame();
  resetSlots();
  rust.slots.set('autosave', { content: '{"turn":5}', label: 'x', savedAt: '2026-12-31T00:00:00.000Z' });
  await logOf(() => press(map, CTRL_L));
  battle(true);
  assert.equal(dialogs()[0].style.visibility, 'hidden');
  // The Escape of the map window under a battle reaches the overlays of `main` only.
  const escape = { key: 'Escape', code: 'Escape', repeat: false, overlayOnly: true };
  assert.deepEqual(await logOf(() => { for (const handler of rust.onKey) handler({ payload: escape }); }), ['focus map']);
  assert.equal(dialogs().length, 0);
  assert.deepEqual(await logOf(() => battle(false)), []);
});

test('a failed save and a failed load say so and change nothing', async () => {
  await startGame();
  resetSlots();
  rust.refuse = 'write_save';
  assert.deepEqual(await logOf(() => press(map, CTRL_S)), ['save']);
  assert.match(toast(), /^Zapis nieudany: /);
  rust.refuse = 'save_game';
  assert.deepEqual(await logOf(() => press(map, CTRL_S)), []);
  assert.match(toast(), /^Zapis nieudany: /);
  rust.refuse = 'load_game';
  rust.slots.set('autosave', { content: '{"turn":5}', label: 'x', savedAt: '2026-12-31T00:00:00.000Z' });
  await logOf(() => press(W, CTRL_L));
  assert.deepEqual(await logOf(() => dialogButton('load').click()), ['read autosave']);
  assert.equal(toast(), 'Błąd wczytywania zapisu.'); // i18n-allow: web hint
  assert.equal(shownTurn(), '1');
  rust.refuse = 'read_save';
  await logOf(() => press(W, CTRL_L));
  await logOf(() => dialogButton('load').click());
  assert.equal(toast(), 'Nie można wczytać tego zapisu.'); // i18n-allow: web hint
  rust.refuse = null;
});

test('2D view: a late save key of the map window does nothing, main keeps its keys', async () => {
  await startGame();
  resetSlots();
  const toggle = $('[data-testid="map-view-toggle"]');
  toggle.click();
  await until('2D', () => toggle.dataset.view === '2d' && !toggle.disabled);
  assert.deepEqual(await logOf(() => { press(map, CTRL_S); press(map, CTRL_L); }), []);
  assert.deepEqual(await logOf(() => press(W, CTRL_S)), SAVED);
  toggle.click();
  await until('3D', () => toggle.dataset.view === '3d' && !toggle.disabled);
});

test('the default name of a quick save is that of the web, shortened the same way', () => {
  const t = translator('pl');
  // Expected values printed by `buildDefaultSaveLabel` of the web (`gra/src/game/save-label.ts` @07d2fbd72).
  const rows = [
    [1, 'Ateny', 'Standardowy', 'Normalny', 'Szybki zapis · Ateny · rok 4000 p.n.e. · tura 1 · Standardowy · Normalny'], // i18n-allow: web save name
    [10, 'Ateny', 'Standardowy', 'Normalny', 'Szybki zapis · Ateny · tura 10 · Standardowy · Normalny'],
    [2, '', 'Mały', 'Łatwy', 'Szybki zapis · Gra · rok 3950 p.n.e. · tura 2 · Mały · Łatwy'], // i18n-allow: web save name
    [81, 'Konstantynopol', 'Ogromny', 'Trudny', 'Szybki zapis · Konstantynopol · tura 81 · Ogromny · Trudny'],
    [200, 'Bardzo Długa Nazwa Stolicy Imperium Rzymskiego', 'Standardowy', 'Normalny', // i18n-allow: city name of a row
      'Szybki zapis · Bardzo Długa Nazwa Stolicy Imperium Rzymskiego · tura 200'], // i18n-allow: web save name
    [3, 'X'.repeat(80), 'Standardowy', 'Normalny', `Szybki zapis · ${'X'.repeat(57)}`],
  ];
  for (const [turn, city, mapSize, difficulty, want] of rows) {
    const cities = city ? [{ ownerId: 1, name: city, isCapital: true }] : [];
    assert.equal(quickSaveLabel({ turn, cities, params: { mapSize, difficulty } }, t, () => undefined), want);
  }
  // The capital names the save, not an older city.
  const cities = [{ ownerId: 1, name: 'Sparta' }, { ownerId: 2, name: 'Rzym', isCapital: true }, { ownerId: 1, name: 'Ateny', isCapital: true }];
  assert.match(quickSaveLabel({ turn: 1, cities }, t, () => undefined), /^Szybki zapis · Ateny · /);
});
