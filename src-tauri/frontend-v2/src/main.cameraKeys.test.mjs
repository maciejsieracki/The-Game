// R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223: the pan keys of the 3D camera pressed in the `main` window.
// The real main.ts is bundled and run in jsdom; only the wizard and the Rust side are fake. The steps of
// `src-tauri/src/gpu3d/testdata/main-keys.json` are played as DOM events here and their payloads (`sent`) go through
// the real Rust filter and camera in `main_window_keys_pan_the_camera_like_the_web` (gpu3d/mod.rs) and
// `keys_of_both_windows_pan_the_battle_like_the_web` (gpu3d/battle_camera.rs).
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-camera-keys-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));

const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' });
// Closing the window drops its timers (map3d loading board), so the process exits at once.
test.after(() => dom.window.close());
const W = dom.window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getContext = () => null;

const read = (path) => readFileSync(join(root, path), 'utf8');
const steps = JSON.parse(read('../src/gpu3d/testdata/main-keys.json'));
const layouts = JSON.parse(read('../src/gpu3d/testdata/key-layouts.json'));
const frame = JSON.parse(read('src/rendering/fixtures/render-session-full.json'));
const state = {
  sessionId: 's-1',
  turn: 1,
  map: { width: frame.map.width, height: frame.map.height, tileCount: frame.map.width * frame.map.height },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
  units: [],
  cities: [],
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Ateny', aiOwners: [] },
};
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

const rust = { view: '3d', generation: 0, sent: [] };
W.__TAURI__ = {
  event: {
    async listen(name, handler) {
      // Tauri calls every listener of an event: the battle audio of `main` listens to the same event as the camera keys.
      const both = (prev, next) => (payload) => { prev?.(payload); next(payload); };
      if (name === 'map3d://key') rust.onKey = both(rust.onKey, handler);
      if (name === 'map3d://battle') rust.onBattle = both(rust.onBattle, handler);
      return () => {};
    },
  },
  core: {
    async invoke(command, args) {
      if (command === 'get_language_setting') return 'pl';
      if (command === 'get_map_view') return { available: true, stored: rust.view, view: rust.view };
      if (command === 'set_map_view') { rust.view = args.view; return { available: true, stored: rust.view, view: rust.view }; }
      if (command === 'gpu3d_input') { rust.sent.push(args.input); return null; }
      if (command === 'render_session') return { ...structuredClone(frame), sessionGeneration: args.sessionGeneration };
      assert.equal(command, 'engine_command');
      const { requestId, contractVersion, command: engine } = args.request;
      const response = { contractVersion, requestId, result: { kind: 'state', state: structuredClone(state) } };
      if (engine.kind === 'get_new_game_catalog') return { ...response, newGameCatalog: catalog };
      if (engine.kind === 'create_session') rust.generation += 1;
      return { ...response, sessionGeneration: rust.generation };
    },
  },
};

// Two entries keep the output name `main.js`.
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

const $ = (selector) => W.document.querySelector(selector);
const byText = (text) => [...W.document.querySelectorAll('button')].find((b) => b.textContent === text);
async function until(what, predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) return;
    await new Promise((done) => setTimeout(done, 5));
  }
  assert.fail(`timeout: ${what}`);
}

const fields = Object.fromEntries(['input', 'textarea', 'select', 'contenteditable'].map((name) => {
  const field = W.document.createElement(name === 'contenteditable' ? 'div' : name);
  if (name === 'contenteditable') field.setAttribute(name, 'true');
  return [name, W.document.body.appendChild(field)];
}));
const PAN = ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
/**
 * Payloads sent by one DOM event of this window; the default action of a pan key (typing, scrolling) must stay. Ctrl or
 * Meta with S is the quick save, which keeps it (web `main.ts:44013-44014`).
 */
function fire(type, key, target = W.document.body, init = {}) {
  rust.sent = [];
  const event = new W.KeyboardEvent(type, { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  const save = type === 'keydown' && key === 's' && Boolean(init.ctrlKey || init.metaKey);
  if (PAN.includes(key)) assert.equal(event.defaultPrevented, save, `${type} ${key}: default action`);
  return rust.sent;
}
const tap = (key, target, init) => [...fire('keydown', key, target, init), ...fire('keyup', key, target, init)];
/** The other keys of a battle: [key, code]. */
const BATTLE = [['z', 'KeyW'], ['+', 'Equal'], ['-', 'Minus'], ['v', 'KeyV'], ['h', 'KeyH'], ['p', 'KeyP']];
const assertQuiet = () => {
  for (const key of PAN) assert.deepEqual(tap(key), []);
  for (const [key, code] of BATTLE) assert.deepEqual(tap(key, undefined, { code }), [], key);
};

/** Payload mapping of the map window (`public/map3d/input.js`). */
const map3d = { module: { exports: {} } };
vm.runInNewContext(read('public/map3d/input.js'), map3d);

test('start screen and wizard: no key is sent', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  await until('start screen', () => byText('Nowa gra'));
  assertQuiet();
  byText('Nowa gra').click();
  await until('wizard', () => globalThis.__flowConfig);
  assertQuiet();
});

test('game: every step of the shared fixture sends its payload', async () => {
  await globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('session view', () => $('[data-role="settings"]'));
  steps.forEach((step, i) => {
    const what = `step ${i}: ${JSON.stringify(step)}`;
    if (step.event === 'focus') {
      W.dispatchEvent(new W.Event(step.window === 'main' ? 'focus' : 'blur'));
      return;
    }
    const init = { key: step.key, ...step.init };
    if (step.window === 'map3d') {
      assert.deepEqual({ ...map3d.module.exports.toWindowInput(step.event, init, 1) }, step.sent, what);
      return;
    }
    const target = step.target ? fields[step.target] : undefined;
    if (step.target) assert.ok(target, what);
    assert.deepEqual(fire(step.event, step.key, target, step.init), step.sent ? [step.sent] : [], what);
  });
});

// The Rust tests `keyboard_layouts_pan_the_battle_and_the_map_like_the_web`,
// `no_key_stays_held_over_the_start_and_the_end_of_a_battle` (gpu3d/battle_camera.rs) and
// `keyboard_layouts_work_the_battle_keys_like_the_web` (gpu3d/siege_tests.rs) replay the payloads.
test('game: keyboard layouts send the payloads of the shared fixture', () => {
  let sent = 0;
  for (const { name, steps: events } of layouts) {
    events.forEach(({ event, dom: { key, ...init }, main }, i) => {
      const what = `${name} ${i}: ${event} ${key} ${init.code}`;
      if (event === 'blur') {
        W.dispatchEvent(new W.Event('blur'));
        return;
      }
      assert.deepEqual(fire(event, key, undefined, init), main, what);
      sent += main.length;
      for (const field of Object.values(fields)) {
        if (event === 'keydown') assert.deepEqual(fire(event, key, field, init), [], `${what} in a text field`);
      }
    });
  }
  assert.ok(sent > 100, String(sent));
});

test('game: a key of the map window played again here is not sent back', () => {
  // `input.js` has sent them itself: D of the Halmak layout is N too, `v` may stand on the physical N.
  for (const [key, code] of [['n', 'KeyD'], ['v', 'KeyN'], ['w', 'KeyN'], ['Escape', 'Escape']]) {
    rust.sent = [];
    rust.onKey({ payload: { key, code, repeat: false } });
    assert.deepEqual(rust.sent.filter((input) => input.key !== 'Escape'), [], key);
    assert.deepEqual(fire('keyup', key, undefined, { code: 'F13' }), key === 'w' ? [{ kind: 'codeUp', key, code: 'F13' }] : []);
  }
});

test('game: a key pans from any panel element, once per event', () => {
  const button = $('#app button');
  button.focus();
  for (const key of PAN) {
    assert.deepEqual(tap(key, button), [{ kind: 'keyDown', key }, { kind: 'keyUp', key }]);
  }
});

test('2D view: no key is sent, a key held through the switch is released', async () => {
  const toggle = $('[data-testid="map-view-toggle"]');
  assert.deepEqual(fire('keydown', 'w'), [{ kind: 'keyDown', key: 'w' }]);
  toggle.click();
  await until('2D', () => toggle.dataset.view === '2d' && !toggle.disabled);
  assert.deepEqual(fire('keydown', 'w', undefined, { repeat: true }), []);
  assert.deepEqual(fire('keyup', 'w'), [{ kind: 'keyUp', key: 'w' }]);
  assertQuiet();
  toggle.click();
  await until('3D', () => toggle.dataset.view === '3d' && !toggle.disabled);
  assert.deepEqual(tap('w').length, 2);
});

/** One DOM event: [payloads sent, default action prevented]. */
function press(type, key, code, target = W.document.body, init = {}) {
  rust.sent = [];
  const event = new W.KeyboardEvent(type, { key, code, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return [rust.sent, event.defaultPrevented];
}
const prevented = (...args) => press(...args)[1];
/** [key, code, pressed prevented, released prevented] in a web battle (`battleScene.ts:10802-10834`). */
const CAMERA = [
  ...PAN.map((key) => [key, key.length === 1 ? `Key${key.toUpperCase()}` : key, true, true]),
  ['W', 'KeyW', true, true], ['z', 'KeyW', true, true], ['ц', 'KeyW', true, true],
  ['+', 'Equal', true, false], ['=', 'Equal', true, false], ['+', 'NumpadAdd', true, false], ['Add', '', true, false],
  ['-', 'Minus', true, false], ['_', 'Minus', true, false], ['-', 'NumpadSubtract', true, false], ['Subtract', '', true, false],
];
/** These keep their action: the pan of a battle reads the `code` only. */
const FREE = [['w', 'KeyX'], ['ArrowUp', 'Numpad8'], ['PageDown', 'PageDown'], ['Home', 'Home'], ['Tab', 'Tab'], ['q', 'KeyQ'], ['5', 'Digit5']];
const battle = (open) => rust.onBattle({ payload: open });
function assertFree(what, target) {
  for (const [key, code] of [...CAMERA, ...FREE, ['v', 'KeyV'], ['h', 'KeyH'], ['p', 'KeyP']]) {
    assert.deepEqual([prevented('keydown', key, code, target), prevented('keyup', key, code, target)], [false, false], `${what}: ${key} ${code}`);
  }
}

test('battle: the camera keys do not scroll this window, the payloads stay the same', () => {
  const places = [W.document.body, $('#app button')];
  assertFree('before the battle');
  for (const target of places) {
    const before = CAMERA.map(([key, code]) => [press('keydown', key, code, target)[0], press('keyup', key, code, target)[0]]);
    battle(true);
    CAMERA.forEach(([key, code, down, up], i) => {
      assert.deepEqual(press('keydown', key, code, target), [before[i][0], down], `keydown ${key} ${code}`);
      assert.equal(prevented('keydown', key, code, target, { repeat: true, ctrlKey: true }), down, `repeat ${key} ${code}`);
      assert.deepEqual(press('keyup', key, code, target), [before[i][1], up], `keyup ${key} ${code}`);
    });
    for (const [key, code] of FREE) {
      assert.deepEqual([prevented('keydown', key, code, target), prevented('keyup', key, code, target)], [false, false], `${key} ${code}`);
    }
    // V, H, P (`:10869-10919`): not with Ctrl, Meta or Alt.
    for (const [key, code] of [['v', 'KeyV'], ['h', 'KeyH'], ['p', 'KeyP']]) {
      assert.equal(prevented('keydown', key, code, target), true, key);
      assert.equal(prevented('keydown', key, code, target, { altKey: true }), false, `Alt ${key}`);
      assert.equal(prevented('keyup', key, code, target), false, key);
    }
    battle(false);
    assertFree('after the battle', target);
  }
});

test('battle: a text field keeps its letters and arrows, + and - zoom from it too', () => {
  battle(true);
  for (const [name, field] of Object.entries(fields)) {
    for (const [key, code, , up] of CAMERA) {
      const zoom = !up;
      const what = `${name}: ${key} ${code}`;
      // `_onKeyZoom` (`:10802`) does not ask about the target, `_setPanKey` (`:10815`) does.
      assert.deepEqual(press('keydown', key, code, field), [zoom ? [{ kind: 'keyDown', key }] : [], zoom], what);
      assert.equal(prevented('keyup', key, code, field), false, what);
    }
    assert.deepEqual(press('keydown', 'v', 'KeyV', field), [[], false], name);
    // `+` on the place of D (a layout of the player): only the zoom.
    assert.deepEqual(press('keydown', '+', 'KeyD', field), [[{ kind: 'keyDown', key: '+' }], true], name);
  }
  battle(false);
  for (const field of Object.values(fields)) assertFree('a text field without a battle', field);
});

test('battle: in the 2D view the keys scroll the page', async () => {
  const toggle = $('[data-testid="map-view-toggle"]');
  battle(true);
  toggle.click();
  await until('2D', () => toggle.dataset.view === '2d' && !toggle.disabled);
  assertFree('2D');
  toggle.click();
  await until('3D', () => toggle.dataset.view === '3d' && !toggle.disabled);
  assert.equal(prevented('keydown', 'ArrowDown', 'ArrowDown'), true);
  battle(false);
  assertFree('3D after the battle');
});
