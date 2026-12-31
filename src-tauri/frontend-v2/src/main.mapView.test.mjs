// Behavioural test of the 2D/3D switch wiring in main.ts (R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223):
// the real entry point is bundled and run in jsdom against a fake Tauri with the rules of
// `get_map_view` / `set_map_view` (lib.rs, settings.rs); only the new-game wizard is a stub.
// A "restart" is a new evaluation of main.js with the stored settings kept.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-map-view-'));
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
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Event', 'CustomEvent', 'MouseEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}

const frame = JSON.parse(readFileSync(join(root, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
const sessionState = {
  sessionId: 's-1',
  turn: 1,
  map: { width: 4, height: 6, tileCount: 24 },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
  cities: [],
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Ateny', aiOwners: [] },
};
const catalog = {
  civs: { cywilizacje: [] },
  cityNamesPools: {},
  eStartParams: {},
  uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

/** Fake Rust side: `stored` = settings.json, `available` = working 3D window. */
const rust = { stored: null, available: true, language: 'pl', sets: [], listeners: new Map(), onListen: null };
const mapViewStatus = () => ({
  available: rust.available,
  stored: rust.stored,
  view: rust.available ? (rust.stored ?? '3d') : '2d',
});
/** `switch_to_2d` (gpu3d/mod.rs): stores 2D and tells `main`. */
function switchTo2d() {
  rust.stored = '2d';
  for (const handler of rust.listeners.get('map-view://changed') ?? []) handler({ payload: '2d' });
}

let generation = 0;
W.__TAURI__ = {
  event: {
    async listen(event, handler) {
      if (event === 'map-view://changed') rust.onListen?.();
      rust.listeners.set(event, [...(rust.listeners.get(event) ?? []), handler]);
      return () => {};
    },
  },
  core: {
    async invoke(command, args) {
      if (command === 'get_language_setting') return rust.language;
      if (command === 'set_language_setting') { rust.language = args.language; return args.language; }
      if (command === 'get_map_view') return mapViewStatus();
      if (command === 'set_map_view') {
        rust.sets.push(args.view);
        rust.stored = args.view;
        return mapViewStatus();
      }
      if (command === 'render_session') return { ...structuredClone(frame), sessionGeneration: args.sessionGeneration };
      assert.equal(command, 'engine_command');
      const { requestId, contractVersion, command: engine } = args.request;
      const response = { contractVersion, requestId, result: { kind: 'state', state: structuredClone(sessionState) } };
      if (engine.kind === 'get_new_game_catalog') return { ...response, newGameCatalog: catalog };
      if (engine.kind === 'save_game') return { ...response, sessionGeneration: generation, saveGame: '{"save":1}' };
      assert.ok(engine.kind === 'create_session' || engine.kind === 'load_game', engine.kind);
      generation += 1;
      return { ...response, sessionGeneration: generation };
    },
  },
};

await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

const $ = (selector) => W.document.querySelector(selector);
const toggles = () => [...W.document.querySelectorAll('[data-testid="map-view-toggle"]')];
const byText = (text) => [...W.document.querySelectorAll('button')].find((b) => b.textContent === text);
async function until(what, predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) return;
    await new Promise((done) => setTimeout(done, 5));
  }
  assert.fail(`timeout: ${what} (app: ${$('#app').textContent.slice(0, 200)})`);
}

let boots = 0;
/** Starts the application (again) and waits for the start screen. */
async function boot(settings) {
  Object.assign(rust, { sets: [], listeners: new Map(), onListen: null }, settings);
  globalThis.__flowConfig = null;
  $('#app').replaceChildren();
  // A loading board of an earlier boot never gets its first frame in this harness: drop it, as a restart would.
  W.document.querySelectorAll('.civ-map-load-overlay').forEach((el) => el.remove());
  boots += 1;
  await import(`${pathToFileURL(join(out, 'main.js')).href}?boot=${boots}`);
  await until('start screen', () => toggles().length === 1 && byText('Nowa gra'));
}
/** New game through the wizard callback; waits for the session view. */
async function startGame() {
  byText('Nowa gra').click();
  await until('wizard opened', () => globalThis.__flowConfig);
  await globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('session view', () => $('[data-role="settings"]'));
}
const view = () => {
  assert.equal(toggles().length, 1, 'exactly one switch on the screen');
  const [b] = toggles();
  return { view: b.dataset.view, text: b.textContent, disabled: b.disabled };
};
const IN_3D = { view: '3d', text: 'Widok 2D', disabled: false };
const IN_2D = { view: '2d', text: 'Widok 3D', disabled: false };
async function click(expected) {
  toggles()[0].click();
  await until(`view ${expected.view}`, () => toggles()[0].dataset.view === expected.view && !toggles()[0].disabled);
  assert.deepEqual(view(), expected);
}

test('no stored choice: 3D; the player switches 3D -> 2D -> 3D during the game', async () => {
  await boot({ stored: null, available: true });
  assert.deepEqual(view(), IN_3D);
  await startGame();
  assert.deepEqual(view(), IN_3D);
  assert.ok($('[data-role="settings"]').contains(toggles()[0]), 'the switch is in the Settings of the session view');
  assert.equal(rust.sets.length, 0, 'starting a game stores no choice');
  await click(IN_2D);
  assert.equal(rust.stored, '2d');
  await click(IN_3D);
  assert.equal(rust.stored, '3d');
  assert.deepEqual(rust.sets, ['2d', '3d']);
});

test('the choice made during the game is in effect after a restart (2D, then 3D)', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  await click(IN_2D);
  await boot({});
  assert.deepEqual(view(), IN_2D);
  await startGame();
  assert.deepEqual(view(), IN_2D);
  await click(IN_3D);
  await boot({});
  assert.deepEqual(view(), IN_3D);
});

test('loading a save rebuilds the view and keeps a working switch', async () => {
  await boot({ stored: '2d', available: true });
  await startGame();
  const before = $('#app > section');
  byText('Zapisz grę').click();
  await until('saved', () => byText('Wczytaj grę') && !byText('Wczytaj grę').disabled);
  byText('Wczytaj grę').click();
  await until('rebuilt view', () => $('#app > section') !== before);
  assert.deepEqual(view(), IN_2D);
  await click(IN_3D);
  assert.deepEqual(rust.sets, ['3d']);
});

test('closing the 3D window during the game switches the button to 2D and 3D can be shown again', async () => {
  await boot({ stored: '3d', available: true });
  await startGame();
  switchTo2d();
  await until('2D after the close', () => toggles()[0].dataset.view === '2d');
  assert.deepEqual(view(), IN_2D);
  await click(IN_3D);
  assert.deepEqual(rust.sets, ['3d']);
});

test('a 3D window that gave up during the game is no longer offered', async () => {
  await boot({ stored: '3d', available: true });
  await startGame();
  rust.available = false;
  switchTo2d();
  await until('2D after the failure', () => toggles()[0].dataset.view === '2d');
  assert.equal(toggles()[0].disabled, true);
  assert.equal(toggles()[0].title, 'Ta wersja nie ma okna mapy 3D');
  toggles()[0].click();
  assert.deepEqual(rust.sets, []);
});

test('a change between the first read and the listener is not lost', async () => {
  // The event is emitted before anybody listens.
  await boot({ stored: null, available: true, onListen: switchTo2d });
  await until('2D read again', () => toggles()[0].dataset.view === '2d');
  assert.deepEqual(view(), IN_2D);
});

test('without gpu3d the switch in the game is disabled, says why and keeps the stored choice', async () => {
  await boot({ stored: '3d', available: false });
  await startGame();
  assert.deepEqual(view(), { view: '2d', text: 'Widok 3D', disabled: true });
  assert.equal(toggles()[0].title, 'Ta wersja nie ma okna mapy 3D');
  toggles()[0].click();
  assert.deepEqual(rust.sets, []);
  assert.equal(rust.stored, '3d');
});

test('the switch in the game follows a language change', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  const select = $('[data-testid="language-select"]');
  select.value = 'en';
  select.dispatchEvent(new W.Event('change'));
  assert.equal(toggles()[0].textContent, '2D view');
  select.value = 'pl';
  select.dispatchEvent(new W.Event('change'));
  assert.equal(toggles()[0].textContent, 'Widok 2D');
});
