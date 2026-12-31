// R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230: the frame on the minimap of the real main.ts shows what the camera of the
// 3D window sees, and a click on the minimap aims that camera. testdata/minimap-view.json holds what the real window
// loop sent (`src-tauri/src/gpu3d/minimap_view_tests.rs`); here its events reach the real listener of main.ts. The
// numbers are compared with `computeViewport` of the web pin. main.ts is bundled and run in jsdom; only the wizard,
// the canvas and the Rust side are fake.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { transform } from 'esbuild';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';
import { NOBODY_KNOWN } from './diploList.fixture.mjs';
import { staticCatalogFixture } from './controller/staticCatalogFixture.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-minimap-view-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const DATA = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/minimap-view.json'), 'utf8'));
const [COLS, ROWS] = DATA.map;
const STEP = Object.fromEntries(DATA.steps.map((step) => [step.name, step]));
const VIEW_EVENT = 'map3d://minimap-view';

// ─── The web pin ─────────────────────────────────────────────────────────────

const PIN = '07d2fbd72';
const pinned = (path) => execFileSync('git', ['show', `${PIN}:gra/src/${path}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
const cut = (source, pattern) => {
  const found = source.match(pattern);
  assert.ok(found, String(pattern));
  return found[0];
};
const hexutil = pinned('render/hexutil.ts');
const webSource = [
  cut(hexutil, /^export const HEX_R = .*$/m),
  cut(hexutil, /^export const SQRT3 = .*$/m),
  cut(hexutil, /^export function axialToWorld\([\s\S]*?^}$/m),
  cut(hexutil, /^export function worldToAxial\([\s\S]*?^}$/m),
  cut(pinned('map/minimap.ts'), /^export function computeViewport\([\s\S]*?^}$/m),
].join('\n');
const web = await import(`data:text/javascript,${encodeURIComponent((await transform(webSource, { loader: 'ts' })).code)}`);
/** `camera.fov` of the game (`scene.ts`). */
const FOV = Number(cut(pinned('render/scene.ts'), /new THREE\.PerspectiveCamera\(\s*\d+/).match(/\d+$/)[0]);
/** The rectangle of the web for the camera of a step of the window. */
const webViewport = ({ camera, canvas }) => web.computeViewport(
  { szerokoscQ: COLS, wysokoscR: ROWS },
  { targetX: camera.x, targetZ: camera.z, distance: camera.dist, fov: (FOV * Math.PI) / 180, aspect: canvas[0] / canvas[1] },
) ?? null;

// ─── The page ────────────────────────────────────────────────────────────────

const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));

const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' });
const W = dom.window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 280, height: 170 });
/** A 2D context that keeps the outlines drawn since the last `drawImage`: the view frame of the minimap. */
W.HTMLCanvasElement.prototype.getContext = function getContext() {
  const canvas = this;
  return new Proxy({}, {
    get: (_, name) => {
      if (name === 'drawImage') return () => { canvas.frames = []; };
      if (name === 'strokeRect') return (...rect) => { canvas.frames?.push(rect); };
      return () => {};
    },
    set: () => true,
  });
};

const fixture = JSON.parse(readFileSync(join(root, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
const hexes = [];
for (let r = 0; r < ROWS; r += 1) {
  for (let q = 0; q < COLS; q += 1) hexes.push({ coord: { q, r }, rzekaKrawedzie: [], terenBazowy: 'laka' });
}
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

/** Fake Rust: the DTO shapes of `PlayableState` and `RenderLayersDto`, a map of the size of the window's game. */
const rust = { generation: 0, cities: [], mapView: { available: true, stored: '3d', view: '3d' }, sent: [], listeners: new Map() };
const state = () => ({
  sessionId: `s-${rust.generation}`,
  turn: 1,
  map: { width: COLS, height: ROWS, tileCount: COLS * ROWS },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
  selectedUnitId: null,
  units: [],
  cities: rust.cities.map((c) => ({ id: c.id, ownerId: 1, name: 'Ateny', position: { x: c.q, y: c.r } })),
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Ateny', aiOwners: [] },
});
const rendered = (sessionGeneration) => ({
  sessionGeneration,
  map: { ...fixture.map, width: COLS, height: ROWS, hexes, rivers: [], riverRenderPaths: [] },
  frame: {
    ...structuredClone(fixture.frame),
    viewer: { ownerId: 1, fogActive: true },
    owners: [{ ownerId: 1, color: 0x3b7dd8 }],
    units: [],
    cities: rust.cities.map((c) => ({ id: c.id, ownerId: 1, hex: { q: c.q, r: c.r } })),
    hexState: [],
    fog: { state: new Array(COLS * ROWS).fill(2) },
    territory: [],
    overlays: fixture.frame.overlays,
  },
});
W.__TAURI__ = {
  event: {
    async listen(name, handler) {
      rust.listeners.set(name, [...(rust.listeners.get(name) ?? []), handler]);
      return () => {};
    },
  },
  core: {
    async invoke(command, args) {
      if (command === 'get_language_setting') return 'pl';
      if (command === 'set_language_setting') return args.language;
      if (command === 'get_map_view') return { ...rust.mapView };
      if (command === 'gpu3d_input') { rust.sent.push(args.input); return null; }
      if (command === 'render_session') return rendered(args.sessionGeneration);
      assert.equal(command, 'engine_command');
      const { requestId, contractVersion, command: engine } = args.request;
      const extra = {};
      if (engine.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
      else if (engine.kind === 'save_game') extra.saveGame = '{"save":1}';
      else if (engine.kind === 'create_session' || engine.kind === 'load_game') {
        rust.generation += 1;
        rust.cities = [];
      } else if (engine.kind === 'found_first_city') rust.cities.push({ id: 1, q: 1, r: 1 });
      else if (engine.kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
      else if (engine.kind === 'get_static_catalog') extra.staticCatalog = staticCatalogFixture();
      return { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
    },
  },
};
const emit = (name, payload) => { for (const handler of rust.listeners.get(name) ?? []) handler({ payload: structuredClone(payload) }); };

// Two entries keep the output name `main.js`.
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

const $ = (selector) => W.document.querySelector(selector);
const $$ = (selector) => [...W.document.querySelectorAll(selector)];
const byText = (text) => $$('button').find((b) => b.textContent === text);
async function until(what, predicate) {
  for (let i = 0; i < 1000; i += 1) {
    if (predicate()) return;
    await new Promise((done) => setTimeout(done, 5));
  }
  assert.fail(`timeout: ${what}`);
}
async function rebuilt(action) {
  const before = $('#app > section');
  action();
  await until('new view', () => $('#app > section') !== before && $('.civ-minimap-hud'));
}
const startGame = () => rebuilt(() => { void globalThis.__flowConfig.onStart({ civId: 'grecja' }); });

const minimap = () => {
  const canvases = $$('.civ-minimap-hud canvas');
  assert.equal(canvases.length, 1, 'exactly one minimap');
  return canvases[0];
};
/** The view frame on the screen; `null` = none. */
const frame = () => {
  const frames = minimap().frames ?? [];
  assert.ok(frames.length <= 1, `one frame, not ${frames.length}`);
  return frames[0] ?? null;
};
/** The frame of the rectangle `v`, as the web minimap strokes it (`ui/minimapHud.ts`). */
const framed = (v) => v && [
  Math.floor(v.x * (280 / COLS)) + 0.5, Math.floor(v.y * (170 / ROWS)) + 0.5,
  Math.ceil(v.w * (280 / COLS)), Math.ceil(v.h * (170 / ROWS)),
];
const inGame = (event) => ({ ...event, sessionGeneration: rust.generation });

test('the frame appears with the view of the window and follows every view it sends', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  await until('start screen', () => byText('Nowa gra'));
  assert.ok(rust.listeners.get(VIEW_EVENT)?.length === 1, 'main listens before any game');
  byText('Nowa gra').click();
  await until('wizard', () => globalThis.__flowConfig);
  await startGame();
  assert.equal(frame(), null, 'no view of the window yet');

  let shown = null;
  for (const step of DATA.steps.filter((s) => s.name !== 'new-game')) {
    for (const event of step.events) {
      assert.equal(event.sessionGeneration, rust.generation, step.name);
      emit(VIEW_EVENT, event);
      shown = event.viewport;
      assert.deepEqual(frame(), framed(shown), step.name);
    }
    // The last view is the one of the web for the camera the window has after the step.
    assert.deepEqual(shown, webViewport(step), `${step.name}: the rectangle of the web`);
    assert.deepEqual(frame(), framed(shown), step.name);
  }
  const zooms = ['start', 'zoom-far', 'zoom-farther', 'zoom-farthest'].map((name) => webViewport(STEP[name]));
  assert.equal(new Set(zooms.map((v) => v.w * v.h)).size, 4, 'four sizes of the frame');
  assert.notDeepEqual(webViewport(STEP['resize-tall']), webViewport(STEP['resize-back']));
  assert.equal(webViewport(STEP['off-map']), null);
});

test('a click on the minimap sends the camera of the window to the hex, without a distance', async () => {
  const [q, r] = DATA.click.hex;
  const S = Math.sqrt(3);
  const pad = 0.55 * S;
  const spanX = S * (COLS - 1 + (ROWS - 1) / 2) + 2 * pad;
  const spanY = 1.5 * (ROWS - 1) + 2 * pad;
  const scale = Math.min(280 / spanX, 170 / spanY);
  rust.sent = [];
  minimap().dispatchEvent(new W.MouseEvent('click', {
    bubbles: true,
    clientX: 140 + (S * (q + r / 2) + pad - spanX / 2) * scale,
    clientY: 85 + (1.5 * r + pad - spanY / 2) * scale,
  }));
  await until('focus', () => rust.sent.length > 0);
  assert.deepEqual(rust.sent, [DATA.click.sent], 'the input that the loop of the window was given');
  // The window aimed the camera at the web target of the hex.
  const { x, z } = web.axialToWorld(q, r, web.HEX_R);
  assert.ok(Math.abs(STEP.click.camera.x - x) < 1e-6 && Math.abs(STEP.click.camera.z - z) < 1e-6);
});

test('panels built again for the same game keep the frame without a new view', async () => {
  const [event] = STEP['city-closed'].events;
  emit(VIEW_EVENT, inGame(event));
  const canvas = minimap();
  await rebuilt(() => $('[data-action="found-first-city"]').click());
  assert.notEqual(minimap(), canvas, 'a new minimap');
  assert.deepEqual(frame(), framed(event.viewport));
  // A change of the minimap itself keeps it too.
  W.document.querySelector('.civ-minimap-tools .mini-tool-btn:last-child').click();
  assert.deepEqual(frame(), framed(event.viewport));
});

const SAVE_LABEL = 'Zapisz grę'; // i18n-allow: button label of the Polish page under test
const LOAD_LABEL = 'Wczytaj grę'; // i18n-allow: button label of the Polish page under test

test('a loaded game shows the view that came before its panels, and no view of another game', async () => {
  const [event] = STEP['new-game'].events;
  byText(SAVE_LABEL).click();
  await until('saved', () => byText(LOAD_LABEL) && !byText(LOAD_LABEL).disabled);
  // The window shows the loaded game before this window has built its view.
  emit(VIEW_EVENT, { ...event, sessionGeneration: rust.generation + 1 });
  assert.equal(frame(), null, 'the shown game has no view of its own any more');
  await rebuilt(() => byText(LOAD_LABEL).click());
  assert.deepEqual(frame(), framed(event.viewport));
  emit(VIEW_EVENT, { ...event, sessionGeneration: rust.generation - 1 });
  assert.equal(frame(), null, 'a view of a game that is gone');
});

test('no frame once the 3D window has stopped to work', async () => {
  const [event] = STEP['city-closed'].events;
  emit(VIEW_EVENT, inGame(event));
  assert.deepEqual(frame(), framed(event.viewport));
  rust.mapView = { available: false, stored: '3d', view: '2d' };
  emit('map-view://changed', '2d');
  await until('frame gone', () => frame() === null);
});
