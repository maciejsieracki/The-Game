// Behavioural test of the loading board of the 3D window in main.ts (R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231):
// the board sits in the game window from the start of a 3D session until its first frame (`map3d://first-frame`).
// Harness shared with main.mapView.test.mjs (R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223):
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
const rust = { stored: null, available: true, language: 'pl', sets: [], board: [], listeners: new Map(), onListen: null, onRender: null };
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
      if (command === 'gpu3d_input') {
        if (args.input.kind === 'boardUp') rust.board.push(args.input);
        return;
      }
      if (command === 'render_session') {
        rust.onRender?.(args.sessionGeneration);
        return { ...structuredClone(frame), sessionGeneration: args.sessionGeneration };
      }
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
  Object.assign(rust, { sets: [], board: [], listeners: new Map(), onListen: null, onRender: null }, settings);
  globalThis.__flowConfig = null;
  $('#app').replaceChildren();
  // A board left by a failed test must not leak into the next one (the overlay is mounted outside #app).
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

const BOARD = '.civ-map-load-overlay';
/** The Rust side tells `main` that the first frame of the session is on screen (`EVENT_MAP3D_FIRST_FRAME`). */
function firstFrame(sessionGeneration = generation) {
  for (const handler of rust.listeners.get('map3d://first-frame') ?? []) handler({ payload: { sessionGeneration } });
}

test('a 3D session shows the loading board in the game window until its first frame', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  assert.ok($(BOARD), 'the board is in the game window when the session starts in 3D');
  assert.match($(BOARD).textContent, /Tworzenie świata/, 'the board shows the create title (Fluent PL)'); // i18n-allow: expected PL copy of mlo-create-title
  assert.equal($(`${BOARD} .civ-map-load-meta`).textContent, '4×6', 'the meta line has no dangling separator without a map type');
  firstFrame();
  assert.equal($(BOARD), null, 'the first frame of the session takes the board down');
});

test('loading a save in 3D shows the load title until the first frame of the loaded session', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  $('[data-action="save-game"]').click();
  await until('save stored', () => !$('[data-action="load-game"]').disabled);
  $('[data-action="load-game"]').click();
  await until('load title', () => $(BOARD) && /Wczytywanie zapisu/.test($(BOARD).textContent)); // i18n-allow: expected PL copy of mlo-load-title
  assert.doesNotMatch($(BOARD).textContent, /Tworzenie świata/, 'the load board does not show the create title'); // i18n-allow: expected PL copy of mlo-create-title
  firstFrame();
  assert.equal($(BOARD), null, 'the first frame of the loaded session takes the board down');
});

test('a session started in 2D shows no board; the board waits for the first frame after a switch to 3D', async () => {
  await boot({ stored: '2d', available: true });
  await startGame();
  assert.equal($(BOARD), null, 'no 3D window is shown, so no board');
  await click(IN_3D);
  assert.ok($(BOARD), 'the first switch to 3D shows the board of the pending first frame');
  firstFrame();
  assert.equal($(BOARD), null);
});

test('a switch to 2D hides the board; a switch back to 3D shows it again while the frame is pending', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  assert.ok($(BOARD));
  await click(IN_2D);
  assert.equal($(BOARD), null, 'the 2D view has no board');
  await click(IN_3D);
  assert.ok($(BOARD), 'the frame is still pending, so the board comes back');
  firstFrame();
  assert.equal($(BOARD), null);
});

test('after the first frame of a session the board stays down on later switches to 3D', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  firstFrame();
  await click(IN_2D);
  await click(IN_3D);
  assert.equal($(BOARD), null, 'no new session, no new board');
});

test('a failure that switches back to 2D takes the board down', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  assert.ok($(BOARD));
  switchTo2d();
  await until('view 2d', () => toggles()[0].dataset.view === '2d');
  assert.equal($(BOARD), null, 'the 3D window is gone, so the board goes too');
});

// main.ts arms the board limit with window.setTimeout. These tests record the timers instead of running them,
// so the 90 s limit can be fired on demand and the test stays instant.
const LIMIT_MS = 90_000;
/** Runs `body` with recorded timers; returns the recorded timers still pending (id -> { fn, ms }). */
async function withRecordedTimers(body) {
  const realSetTimeout = W.setTimeout;
  const realClearTimeout = W.clearTimeout;
  const timers = new Map();
  let nextId = 1;
  W.setTimeout = (fn, ms) => {
    const id = nextId;
    nextId += 1;
    timers.set(id, { fn, ms });
    return id;
  };
  W.clearTimeout = (id) => { timers.delete(id); };
  try {
    await body(timers);
  } finally {
    W.setTimeout = realSetTimeout;
    W.clearTimeout = realClearTimeout;
  }
}

test('the 90 s limit takes the board down when no first frame comes', async () => {
  await boot({ stored: null, available: true });
  await withRecordedTimers(async (timers) => {
    await startGame();
    assert.ok($(BOARD), 'the board is shown while the first frame is pending');
    const limits = [...timers.entries()].filter(([, timer]) => timer.ms === LIMIT_MS);
    assert.equal(limits.length, 1, 'exactly one 90 s limit is armed with the board');
    limits[0][1].fn();
    assert.equal($(BOARD), null, 'the limit fired without a first frame: the board is taken down');
  });
});

test('the first frame clears the pending 90 s limit', async () => {
  await boot({ stored: null, available: true });
  await withRecordedTimers(async (timers) => {
    await startGame();
    assert.equal([...timers.values()].filter((timer) => timer.ms === LIMIT_MS).length, 1, 'the limit is armed');
    firstFrame();
    assert.equal($(BOARD), null, 'the first frame takes the board down');
    assert.equal(
      [...timers.values()].filter((timer) => timer.ms === LIMIT_MS).length,
      0,
      'the first frame clears the 90 s limit',
    );
  });
});

test('the board is reported to the window order: up while it is shown, down with the first frame', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  assert.deepEqual(rust.board.at(-1), { kind: 'boardUp', up: true }, 'the board is up in the game window');
  firstFrame();
  assert.deepEqual(rust.board.at(-1), { kind: 'boardUp', up: false }, 'the first frame takes the board down');
});

test('the board is taken down in the window order on a switch to 2D and on the 90 s limit', async () => {
  await boot({ stored: null, available: true });
  await withRecordedTimers(async (timers) => {
    await startGame();
    await click(IN_2D);
    assert.deepEqual(rust.board.at(-1), { kind: 'boardUp', up: false }, 'the switch to 2D takes the board down');
    await click(IN_3D);
    assert.deepEqual(rust.board.at(-1), { kind: 'boardUp', up: true }, 'the board is up again while the frame is pending');
    const [limit] = [...timers.values()].filter((timer) => timer.ms === LIMIT_MS);
    limit.fn();
    assert.deepEqual(rust.board.at(-1), { kind: 'boardUp', up: false }, 'the limit takes the board down');
  });
});

// The render thread gets the new session before `main` gets the answer (lib.rs `engine_command`), so the
// signal may arrive while `main` still waits for `render_session`.
test('a first frame announced before the new game answer arrives leaves no board', async () => {
  await boot({ stored: null, available: true });
  rust.onRender = (sessionGeneration) => firstFrame(sessionGeneration);
  await startGame();
  assert.equal($(BOARD), null, 'the map of this session is already on screen');
  assert.deepEqual(rust.board, [], 'main was never raised over the 3D window');
});

test('a first frame announced before the load answer arrives leaves no board', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  firstFrame();
  $('[data-action="save-game"]').click();
  await until('save stored', () => !$('[data-action="load-game"]').disabled);
  const before = generation;
  rust.board.length = 0;
  let announced = false;
  rust.onRender = (sessionGeneration) => {
    if (sessionGeneration === before) return;
    firstFrame(sessionGeneration);
    announced = true;
  };
  $('[data-action="load-game"]').click();
  await until('loaded session rendered', () => announced);
  await new Promise((done) => setTimeout(done, 50));
  assert.equal(generation, before + 1, 'the load started a new session');
  assert.equal($(BOARD), null);
  assert.deepEqual(rust.board, []);
});

test('a late first frame of an earlier session leaves the board of the new one', async () => {
  await boot({ stored: null, available: true });
  await startGame();
  const earlier = generation;
  firstFrame();
  $('[data-action="save-game"]').click();
  await until('save stored', () => !$('[data-action="load-game"]').disabled);
  $('[data-action="load-game"]').click();
  await until('load board', () => $(BOARD));
  rust.board.length = 0;
  firstFrame(earlier);
  assert.ok($(BOARD), 'the signal of the earlier session does not take this board down');
  assert.deepEqual(rust.board, [], 'main stays over the 3D window');
  firstFrame();
  assert.equal($(BOARD), null);
});
