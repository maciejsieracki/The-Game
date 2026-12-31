// R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223: Space, Escape and N pressed in the 3D window and in `main`.
// Two real pages in jsdom: public/map3d/input.js (`map`) and the bundled main.ts (`W`); only the wizard and Rust are
// fake. The fake passes a key of the map window on by looking it up in testdata/map-keys.json; the Rust tests in
// `gpu3d/window_keys.rs` check the same fixture against the real command handler.
import { staticCatalogFixture } from './staticCatalogFixture.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';
import { NOBODY_KNOWN } from '../diploList.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'map-window-keys-'));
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

const steps = JSON.parse(read('../src/gpu3d/testdata/map-keys.json'));
const CITY_ATTACK = JSON.parse(read('../src/gpu3d/testdata/city-attack.json'));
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
 * Fake Rust. `log` = what the keys did: changes of the engine state and camera jumps, in order.
 * `hold` = command -> promise: the engine has done the command, its answer waits. `onKey` = every listener of the event.
 */
const rust = {
  view: '3d', generation: 0, turn: 1, selected: null, city: true, log: [], hold: {}, refuse: null, onKey: [], fromMain: [],
  battle: false, events: new Map(),
};
/** An event of Rust to `main`. */
const emit = (name, payload) => { for (const handler of rust.events.get(name) ?? []) handler({ payload: structuredClone(payload) }); };
// Order of armies: 12 (1,1), 11 (3,0), 13 (2,2).
const UNITS = [{ id: 11, q: 3, r: 0 }, { id: 12, q: 1, r: 1 }, { id: 13, q: 2, r: 2 }];
const state = () => ({
  sessionId: `s-${rust.generation}`,
  turn: rust.turn,
  map: { width: fixture.map.width, height: fixture.map.height, tileCount: 1 },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
  selectedUnitId: rust.selected,
  units: UNITS.map((u) => ({ id: u.id, ownerId: 1, position: { x: u.q, y: u.r }, movement: 2, movementMax: 2 })),
  cities: rust.city ? [{ id: 1, ownerId: 1, name: 'Ateny', position: { x: 1, y: 1 } }] : [],
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Ateny', aiOwners: [] },
});
const rendered = (sessionGeneration) => {
  const copy = structuredClone(fixture);
  Object.assign(copy.frame, {
    turn: rust.turn,
    viewer: { ownerId: 1, fogActive: true },
    owners: [{ ownerId: 1, color: 0x3b7dd8 }],
    units: UNITS.map((u) => ({
      id: u.id, ownerId: 1, typeId: 'Wojownik', hex: { q: u.q, r: u.r }, ruchMax: 2, ruchLeft: 2, hp: 10, hpMax: 10,
      inGarnizon: false, isGeneral: false,
    })),
    cities: [],
  });
  return { ...copy, sessionGeneration };
};
async function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  if (command.kind === rust.refuse) throw new Error(`refused ${command.kind}`);
  if (command.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (command.kind === 'get_static_catalog') extra.staticCatalog = staticCatalogFixture();
  else if (command.kind === 'create_session') Object.assign(rust, { generation: rust.generation + 1, turn: 1, selected: null });
  else if (command.kind === 'select_unit') { rust.selected = command.unit_id; rust.log.push(`select ${command.unit_id}`); }
  else if (command.kind === 'clear_selection') { rust.selected = null; rust.log.push('clear'); }
  else if (command.kind === 'advance_turn') {
    rust.log.push('turn');
    Object.assign(rust, { turn: rust.turn + 1, selected: null });
  } else if (command.kind === 'save_game') extra.saveGame = JSON.stringify({ turn: rust.turn });
  else if (command.kind === 'load_game') {
    Object.assign(rust, { generation: rust.generation + 1, turn: JSON.parse(command.save).turn, selected: null });
  } else if (command.kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
  else assert.equal(command.kind, 'get_state');
  const response = { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
  await rust.hold[command.kind];
  return response;
}
/** `gpu3d_input` of both windows (`Gpu3dHandle::take`). */
function windowInput(sender, input) {
  if (sender === 'map3d') {
    const step = steps.flatMap((s) => [s, ...s.copy ? [s.copy] : []]).find((s) => same(s.sent, input));
    const event = rust.battle ? step?.battle : step?.event; // `battle`: what Rust passes on under a battle
    if (event) for (const handler of rust.onKey) handler({ payload: structuredClone(event) });
    return;
  }
  rust.fromMain.push(input);
  if (input.kind === 'focusHex') rust.log.push(`focus ${input.q},${input.r}`);
  else if (input.key === 'Escape') {
    // The render thread takes its inputs once per frame.
    setTimeout(() => { if (rust.selected !== null) { rust.selected = null; rust.log.push('clear'); } }, 16);
  }
}
W.__TAURI__ = {
  event: {
    async listen(name, handler) {
      if (name === 'map3d://key') rust.onKey.push(handler);
      else rust.events.set(name, [...rust.events.get(name) ?? [], handler]);
      return () => { rust.onKey = rust.onKey.filter((other) => other !== handler); };
    },
  },
  core: {
    async invoke(command, args) {
      if (command === 'get_language_setting') return 'pl';
      if (command === 'get_map_view') return { available: true, stored: rust.view, view: rust.view };
      if (command === 'set_map_view') { rust.view = args.view; return { available: true, stored: rust.view, view: rust.view }; }
      if (command === 'focus_map3d') return { available: true, stored: rust.view, view: rust.view };
      if (command === 'gpu3d_input') { windowInput('main', args.input); return null; }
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
const byText = (text) => [...W.document.querySelectorAll('button')].find((b) => b.textContent === text);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(what, predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) return;
    await wait(5);
  }
  assert.fail(`timeout: ${what}`);
}
const SPACE = { key: ' ', code: 'Space' };
const ESCAPE = { key: 'Escape', code: 'Escape' };
const N = { key: 'n', code: 'KeyN' };
/** One DOM keydown in the window which has the focus. */
const press = (win, init) => win.document.body.dispatchEvent(
  new win.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }),
);
/** What `action` did, after everything it started has settled. */
async function logOf(action) {
  rust.log = [];
  await action();
  await wait(80);
  return rust.log;
}
const shownTurn = () => $('#app').textContent.match(/Tura:?\s*(\d+)/)?.[1];
async function startGame() {
  const before = $('#app > section');
  void globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('session view', () => $('#app > section') !== before && $('.civ-minimap-hud'));
}
/** The answer to `command` waits until the returned function is called. */
function holdAnswer(command) {
  let release;
  rust.hold[command] = new Promise((done) => { release = done; });
  return () => { delete rust.hold[command]; release(); };
}
const saveButton = () => $('[data-action="save-game"]');
const loadButton = () => $('[data-action="load-game"]');
/** A game in turn 2 with a save from turn 1. */
async function startGameWithSave() {
  await startGame();
  saveButton().click();
  await until('saved', () => !saveButton().disabled && !loadButton().disabled);
  assert.deepEqual(await logOf(() => press(W, N)), ['turn']);
  assert.equal(shownTurn(), '2');
}
const OTHER_SESSION = ['[EndTurn] blocked: another session'];
/** The same test for a key of either window. */
const inBoth = (name, run) => {
  for (const [label, win] of [['3D window', map], ['main', W]]) test(`${label}: ${name}`, () => run(win));
};
const { warn } = console;
const quietly = async (action) => {
  const lines = [];
  console.warn = (...args) => { lines.push(args.join(' ')); };
  try { await action(); } finally { console.warn = warn; }
  return lines;
};

test('start screen and wizard: the keys do nothing', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  await until('start screen', () => byText('Nowa gra') && rust.onKey.length > 0);
  assert.deepEqual(await logOf(() => { for (const key of [SPACE, ESCAPE, N]) { press(map, key); press(W, key); } }), []);
  byText('Nowa gra').click();
  await until('wizard', () => globalThis.__flowConfig);
  assert.deepEqual(await logOf(() => { for (const key of [SPACE, ESCAPE, N]) { press(map, key); press(W, key); } }), []);
});

test('fixture: DOM key of the map window -> its payload -> the effect in the engine, once', async () => {
  await startGame();
  for (const step of steps) {
    const what = JSON.stringify(step);
    rust.selected = 12;
    sentByMap.length = 0;
    rust.fromMain = [];
    const log = await logOf(() => press(map, step.dom));
    assert.deepEqual(sentByMap, [step.sent, ...step.copy ? [step.copy.sent] : []], what);
    assert.deepEqual(log, { space: ['select 11', 'focus 3,0'], escape: ['clear'], endTurn: ['turn'] }[step.effect] ?? [], what);
    if (step.back) assert.deepEqual(rust.fromMain, [step.back], what);
  }
});

test('the keys of main act the same and never reach the map window as keys', async () => {
  await startGame();
  for (const step of steps.filter((s) => s.effect)) {
    rust.selected = 12;
    rust.fromMain = [];
    const log = await logOf(() => press(W, step.dom));
    assert.deepEqual(log, { space: ['select 11', 'focus 3,0'], escape: ['clear'], endTurn: ['turn'] }[step.effect]);
    const keys = rust.fromMain.filter((i) => i.kind === 'keyDown');
    assert.deepEqual(keys, step.back ? [step.back] : [], 'only the Escape no panel took');
  }
});

inBoth('Space goes round the armies in one order, one jump each', async (win) => {
  await startGame();
  assert.deepEqual(await logOf(() => press(win, SPACE)), ['select 12', 'focus 1,1']);
  assert.deepEqual(await logOf(() => press(win === W ? map : W, SPACE)), ['select 11', 'focus 3,0']);
  assert.deepEqual(await logOf(() => { press(win, SPACE); press(win, SPACE); }),
    ['select 13', 'focus 2,2', 'select 12', 'focus 1,1']);
});

inBoth('N ends the turn once and shows the new one', async (win) => {
  await startGame();
  assert.equal(shownTurn(), '1');
  assert.deepEqual(await logOf(() => press(win, N)), ['turn']);
  assert.equal(shownTurn(), '2');
  assert.deepEqual(await logOf(() => press(win, SPACE)), ['select 12', 'focus 1,1'], 'the panels of the new view work');
});

test('N, its repeats and Space of both windows are refused while a turn is ending', async () => {
  await startGame();
  const finish = holdAnswer('advance_turn');
  const log = await logOf(async () => {
    press(map, N);
    for (const win of [map, W]) {
      press(win, { ...N, repeat: true });
      press(win, N);
    }
    await wait(30);
    for (const win of [map, W]) { press(win, N); press(win, SPACE); }
    finish();
  });
  assert.deepEqual(log, ['turn']);
  assert.equal(shownTurn(), '2');
  assert.deepEqual(await logOf(() => press(map, N)), ['turn'], 'the next turn ends again');
});

inBoth('N is refused without the first city and when the engine refuses', async (win) => {
  await startGame();
  rust.city = false;
  let log;
  const blocked = await quietly(async () => { log = await logOf(() => press(win, N)); });
  assert.deepEqual([log, blocked], [[], ['[EndTurn] blocked: awaitingFirstPlayerCity']]);
  rust.city = true;
  rust.refuse = 'advance_turn'; // a battle or the end of the game
  const refused = await quietly(async () => { log = await logOf(() => press(win, N)); });
  assert.deepEqual([log, refused.length], [[], 1]);
  rust.refuse = null;
  assert.equal(shownTurn(), '1');
  assert.deepEqual(await logOf(() => press(win, N)), ['turn']);
});

inBoth('N while a save is being loaded ends no turn; after it N ends a turn of the loaded game', async (win) => {
  await startGameWithSave();
  const release = holdAnswer('render_session'); // the engine has the loaded game, main still shows the old one
  let log;
  const blocked = await quietly(async () => {
    log = await logOf(async () => {
      loadButton().click();
      press(win, N);
      await wait(30);
      release();
    });
  });
  assert.deepEqual([log, blocked], [[], OTHER_SESSION]);
  assert.deepEqual([rust.turn, shownTurn()], [1, '1']);
  assert.deepEqual(await logOf(() => press(win, N)), ['turn']);
  assert.deepEqual([rust.turn, shownTurn()], [2, '2']);
});

for (const [when, whileLoading] of [['begins', true], ['begins and ends', false]]) {
  inBoth(`N ends no turn when a load ${when} before the engine's first answer to N arrives`, async (win) => {
    await startGameWithSave();
    const answer = holdAnswer('get_state');
    const show = holdAnswer('render_session');
    let log;
    const blocked = await quietly(async () => {
      log = await logOf(async () => {
        press(win, N);
        await wait(10);
        loadButton().click();
        for (const next of whileLoading ? [answer, show] : [show, answer]) {
          await wait(30);
          next();
        }
      });
    });
    assert.deepEqual([log, blocked], [[], OTHER_SESSION]);
    assert.deepEqual([rust.turn, shownTurn()], [1, '1']);
  });
}

inBoth('N ends no turn when the engine has loaded a game that main could not show', async (win) => {
  await startGameWithSave();
  rust.refuse = 'render_session';
  loadButton().click();
  await until('load failed', () => !loadButton().disabled);
  rust.refuse = null;
  let log;
  const blocked = await quietly(async () => { log = await logOf(() => press(win, N)); });
  assert.deepEqual([log, blocked, rust.turn], [[], OTHER_SESSION, 1]);
});

inBoth('Escape closes the open list first, then drops the selection', async (win) => {
  await startGame();
  $('.civ-map-toolbar [data-act="army"]').click();
  const list = () => W.document.querySelectorAll('.civ-army-list-hud.open .sl-item');
  await until('army list', () => list().length > 0);
  list()[0].click();
  await until('selection', () => rust.selected !== null);
  await wait(20);
  assert.deepEqual(await logOf(() => press(win, ESCAPE)), []);
  assert.equal(list().length, 0);
  assert.deepEqual(await logOf(() => press(win, ESCAPE)), ['clear']);
  assert.deepEqual(await logOf(() => press(win, ESCAPE)), [], 'nothing left');
});

// R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230: a battle of the 3D window, the lists of `main` stay in use. Web
// `escapeOverlayStack.ts:59-66`: its capture listener closes the top overlay and stops the key, battle or not; with no
// overlay the listener of the game drops nothing under a battle (`main.ts:7138`, `:6742`).
const battle = (on) => { rust.battle = on; emit('map3d://battle', on); };
const openList = async (action, list) => {
  $(`.civ-map-toolbar [data-act="${action}"]`).click();
  await until(action, () => $(`${list}.open`));
  await wait(20);
};
const LISTS = [['army', '.civ-army-list-hud'], ['diplo', '.civ-diplo-list-hud'], ['cities', '.civ-city-list-hud']];
/** Escapes `main` sends to the 3D window: it asks there to drop the selection. */
const escapesBack = () => rust.fromMain.filter((i) => i.key === 'Escape').length;

test('in a battle Escape of the 3D window closes the open list and nothing else', async () => {
  await startGame();
  battle(true);
  try {
    for (const [action, list] of LISTS) {
      await openList(action, list);
      rust.selected = 12;
      rust.fromMain = [];
      assert.deepEqual(await logOf(() => press(map, ESCAPE)), [], action);
      assert.equal($(`${list}.open`), null, action);
      assert.deepEqual([escapesBack(), rust.selected], [0, 12], action);
    }
  } finally {
    battle(false);
  }
});

test('in a battle Escape of the 3D window without an overlay does nothing, also held', async () => {
  await startGame();
  battle(true);
  const input = W.document.body.appendChild(W.document.createElement('input'));
  try {
    rust.selected = 12;
    rust.fromMain = [];
    input.focus();
    assert.deepEqual(await logOf(() => { press(map, ESCAPE); press(map, { ...ESCAPE, repeat: true }); }), []);
    assert.deepEqual([rust.fromMain, rust.selected], [[], 12]);
    assert.equal(W.document.activeElement, input, 'the key did not reach the page');
  } finally {
    input.remove();
    battle(false);
  }
  // Back on the map the same key drops the selection again.
  assert.deepEqual(await logOf(() => press(map, ESCAPE)), ['clear']);
});

test('in a battle one press closes the top overlay only, a repeat the next one, as in the web', async () => {
  await startGame();
  const choice = () => $('#civ-city-attack-choice');
  emit('map3d://city-attack', { ...CITY_ATTACK.event, sessionGeneration: rust.generation });
  await until('choice', choice);
  await openList('army', '.civ-army-list-hud');
  assert.ok(choice(), 'the list leaves the choice open');
  battle(true);
  try {
    rust.selected = 12;
    rust.fromMain = [];
    assert.deepEqual(await logOf(() => press(map, ESCAPE)), []);
    assert.equal($('.civ-army-list-hud.open'), null);
    assert.ok(choice(), 'one press, one overlay');
    assert.deepEqual(await logOf(() => press(map, { ...ESCAPE, repeat: true })), []);
    assert.equal(choice(), null, 'the web does not look at `repeat`');
    assert.deepEqual(await logOf(() => press(map, ESCAPE)), []);
    assert.deepEqual([escapesBack(), rust.selected], [0, 12]);
  } finally {
    battle(false);
  }
});

inBoth('Escape already handled by another listener keeps the selection', async (win) => {
  await startGame();
  rust.selected = 12;
  const handled = (event) => event.preventDefault();
  W.document.body.addEventListener('keydown', handled);
  assert.deepEqual(await logOf(() => press(win, ESCAPE)), []);
  W.document.body.removeEventListener('keydown', handled);
  assert.deepEqual(await logOf(() => press(win, ESCAPE)), ['clear']);
});

inBoth('Space right after Escape starts from the first army and keeps its selection', async (win) => {
  await startGame();
  rust.selected = 12;
  assert.deepEqual(await logOf(() => { press(win, ESCAPE); press(win, SPACE); }), ['clear', 'select 12', 'focus 1,1']);
  assert.equal(rust.selected, 12);
});

test('a text field of main keeps its own keys, not those of the map window', async () => {
  await startGame();
  const input = W.document.body.appendChild(W.document.createElement('input'));
  for (const [key, effect] of [[SPACE, ['select 12', 'focus 1,1']], [N, ['turn']]]) {
    input.focus();
    assert.deepEqual(await logOf(() => press(W, key)), []);
    assert.equal(W.document.activeElement, input);
    assert.deepEqual(await logOf(() => press(map, key)), effect);
  }
  input.remove();
});

test('2D view: a late key of the map window does nothing', async () => {
  await startGame();
  const toggle = $('[data-testid="map-view-toggle"]');
  toggle.click();
  await until('2D', () => toggle.dataset.view === '2d' && !toggle.disabled);
  rust.selected = 12;
  assert.deepEqual(await logOf(() => { for (const key of [SPACE, ESCAPE, N]) press(map, key); }), []);
  assert.deepEqual(await logOf(() => press(W, N)), ['turn'], 'main ends the turn in both views');
});
