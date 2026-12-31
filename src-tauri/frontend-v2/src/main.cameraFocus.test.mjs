// R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223: in the real main.ts a click or key in the session view moves
// the 3D camera (`gpu3d_input`). main.ts is bundled and run in jsdom; only the wizard and the Rust side are fake.
// One boot for the whole file, so a listener left by an earlier view would show up as a second jump.
import { staticCatalogFixture } from './controller/staticCatalogFixture.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';
import { NOBODY_KNOWN } from './diploList.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-camera-focus-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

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
// No pixels in jsdom. The context only records the dots of the minimap: each arc filled with its colour, once the
// test has given the canvas an `arcs` list.
W.HTMLCanvasElement.prototype.getContext = function getContext() {
  const canvas = this;
  return new Proxy({}, {
    set: (target, name, value) => {
      if (name === 'fillStyle') canvas.fillColor = value;
      target[name] = value;
      return true;
    },
    get: (_, name) => {
      if (name === 'then') return undefined; // not a thenable: `await` on the context must not hang
      if (name === 'arc') return (x, y, r) => { canvas.arc = { x, y, r }; };
      if (name === 'fill') {
        return () => {
          if (canvas.arcs && canvas.arc) canvas.arcs.push({ ...canvas.arc, color: canvas.fillColor });
          canvas.arc = null;
        };
      }
      return () => {};
    },
  });
};
W.HTMLCanvasElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 280, height: 170 });

const fixture = JSON.parse(readFileSync(join(root, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
const { width: COLS, height: ROWS } = fixture.map;
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

const unit = (id, q, r, moves, ownerId = 1, typeId = 'Wojownik') => ({ id, q, r, moves, ownerId, typeId });
// Order of armies on the map (q + r, q, r): 12 (1,1), 11 (3,0), 13 + 14 (2,2). 21 is a rival.
const START_UNITS = [unit(11, 3, 0, 2, 1, 'Zwiadowca'), unit(12, 1, 1, 2), unit(13, 2, 2, 1), unit(14, 2, 2, 1), unit(21, 0, 0, 2, 2)];
const SAVED_UNITS = [unit(31, 5, 3, 2), unit(32, 4, 1, 2)];

/** Fake Rust: one session with the DTO shapes of `PlayableState` and `RenderLayersDto`. */
const rust = { generation: 0, units: [], cities: [], selected: null, siege: {}, commands: [], focus: [], refuse: null };
const state = () => ({
  sessionId: `s-${rust.generation}`,
  turn: 1,
  map: { width: COLS, height: ROWS, tileCount: COLS * ROWS },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
  selectedUnitId: rust.selected,
  units: rust.units.map((u) => ({ id: u.id, ownerId: u.ownerId, position: { x: u.q, y: u.r }, movement: u.moves, movementMax: 2 })),
  cities: rust.cities.map((c) => ({ id: c.id, ownerId: c.ownerId, name: c.name, position: { x: c.q, y: c.r } })),
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Ateny', aiOwners: [] },
  ...rust.siege,
});
const rendered = (sessionGeneration) => {
  const copy = structuredClone(fixture);
  Object.assign(copy.frame, {
    viewer: { ownerId: 1, fogActive: true },
    owners: [{ ownerId: 1, color: 0x3b7dd8 }, { ownerId: 2, color: 0xaa0000 }],
    units: rust.units.map((u) => ({
      id: u.id, ownerId: u.ownerId, typeId: u.typeId, hex: { q: u.q, r: u.r }, ruchMax: 2, ruchLeft: u.moves, hp: 10, hpMax: 10,
      inGarnizon: false, isGeneral: false,
    })),
    cities: rust.cities.map((c) => ({ id: c.id, ownerId: c.ownerId, hex: { q: c.q, r: c.r } })),
  });
  return { ...copy, sessionGeneration };
};
W.__TAURI__ = {
  event: { async listen() { return () => {}; } },
  core: {
    async invoke(command, args) {
      if (command === 'get_language_setting') return 'pl';
      if (command === 'set_language_setting') return args.language;
      if (command === 'get_map_view') return { available: true, stored: '3d', view: '3d' };
      if (command === 'gpu3d_input') { rust.focus.push(args.input); return null; }
      if (command === 'render_session') return rendered(args.sessionGeneration);
      assert.equal(command, 'engine_command');
      const { requestId, contractVersion, command: engine } = args.request;
      rust.commands.push(engine.kind);
      if (rust.refuse === engine.kind) throw new Error(`refused ${engine.kind}`);
      const extra = {};
      if (engine.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (engine.kind === 'get_static_catalog') extra.staticCatalog = staticCatalogFixture();
      else if (engine.kind === 'save_game') extra.saveGame = '{"save":1}';
      else if (engine.kind === 'create_session' || engine.kind === 'load_game') {
        rust.generation += 1;
        const units = engine.kind === 'load_game' ? SAVED_UNITS : START_UNITS;
        Object.assign(rust, { units: structuredClone(units), cities: [], selected: null, siege: {} });
      } else if (engine.kind === 'found_first_city') {
        rust.cities.push({ id: 1, ownerId: 1, name: 'Ateny', q: 1, r: 1 });
      } else if (engine.kind === 'select_unit') {
        assert.equal(rust.units.find((u) => u.id === engine.unit_id)?.ownerId, 1, 'only an own unit can be selected');
        rust.selected = engine.unit_id;
      } else if (engine.kind === 'clear_selection') rust.selected = null;
      else if (engine.kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
      else assert.equal(engine.kind, 'get_state');
      return { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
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
const byText = (text) => $$('button').find((b) => b.textContent === text);
async function until(what, predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) return;
    await new Promise((done) => setTimeout(done, 5));
  }
  assert.fail(`timeout: ${what}`);
}
/** Focus inputs sent by `action`, after everything it started has settled. */
async function focusOf(action) {
  rust.focus = [];
  await action();
  await new Promise((done) => setTimeout(done, 40));
  return rust.focus;
}
const hex = (q, r) => ({ kind: 'focusHex', q, r }); // no `dist`: the web keeps the zoom in all these places
const press = (init = {}, target = W.document.body) => {
  const event = new W.KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};
/** Clicks the minimap where it draws the hex: pointy-top axial layout fitted into 280 x 170. */
function clickMinimap(q, r) {
  const canvases = $$('.civ-minimap-hud canvas');
  assert.equal(canvases.length, 1, 'exactly one minimap');
  const S = Math.sqrt(3);
  const pad = 0.55 * S;
  const spanX = S * (COLS - 1 + (ROWS - 1) / 2) + 2 * pad;
  const spanY = 1.5 * (ROWS - 1) + 2 * pad;
  const scale = Math.min(280 / spanX, 170 / spanY);
  canvases[0].dispatchEvent(new W.MouseEvent('click', {
    bubbles: true,
    clientX: 140 + (S * (q + r / 2) + pad - spanX / 2) * scale,
    clientY: 85 + (1.5 * r + pad - spanY / 2) * scale,
  }));
}
/** Canvas pixel of the centre of a hex on the minimap: the point `clickMinimap` clicks. */
function minimapPoint(q, r) {
  const S = Math.sqrt(3);
  const pad = 0.55 * S;
  const spanX = S * (COLS - 1 + (ROWS - 1) / 2) + 2 * pad;
  const spanY = 1.5 * (ROWS - 1) + 2 * pad;
  const scale = Math.min(280 / spanX, 170 / spanY);
  return { x: 140 + (S * (q + r / 2) + pad - spanX / 2) * scale, y: 85 + (1.5 * r + pad - spanY / 2) * scale };
}
const OWN_UNIT_COLOR = '#3b7dd8'; // the colour of owner 1 in `rendered`
const near = (dot, point) => Math.hypot(dot.x - point.x, dot.y - point.y) < 2;
const armyButton = () => {
  assert.equal($$('.civ-map-toolbar').length, 1, 'exactly one toolbar');
  return $('.civ-map-toolbar [data-act="army"]');
};
const rows = () => $$('.civ-army-list-hud.open .sl-item');
const row = (text) => rows().find((r) => r.textContent.includes(text));
async function openArmies() {
  armyButton().click();
  await until('army list', () => rows().length > 0);
}
async function rebuilt(action) {
  const before = $('#app > section');
  action();
  await until('new view', () => $('#app > section') !== before && $('.civ-minimap-hud'));
}
const startGame = () => rebuilt(() => { void globalThis.__flowConfig.onStart({ civId: 'grecja' }); });

test('start screen: no panels, Space moves nothing', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  await until('start screen', () => byText('Nowa gra'));
  assert.equal($$('.civ-minimap-hud, .civ-map-toolbar, .civ-army-list-hud').length, 0);
  assert.deepEqual(await focusOf(() => assert.equal(press(), false)), []);
  byText('Nowa gra').click();
  await until('wizard', () => globalThis.__flowConfig);
});

test('minimap: click focuses the clicked hex', async () => {
  await startGame();
  for (const [q, r] of [[4, 2], [0, 0], [COLS - 1, ROWS - 1]]) {
    assert.deepEqual(await focusOf(() => clickMinimap(q, r)), [hex(q, r)]);
  }
});

test('army list: rows from the frame; click selects the unit in Rust, then focuses it', async () => {
  await startGame();
  assert.deepEqual($$('.civ-map-toolbar .tb').filter((b) => b.style.visibility !== 'hidden').map((b) => b.dataset.act), ['cities', 'diplo', 'army']);
  assert.deepEqual(await focusOf(openArmies), []);
  assert.deepEqual(rows().map((r) => r.querySelector('.sl-name').textContent), ['Wojownik', 'Wojownik ×2', 'Zwiadowca']);
  assert.match(row('×2').textContent, /\(2, 2\).*20\/20.*1\/2.*armia/);
  assert.deepEqual(await focusOf(() => row('Zwiadowca').click()), [hex(3, 0)]);
  assert.equal(rust.selected, 11);
  assert.ok(row('Zwiadowca').classList.contains('selected'));
  // Space on a focused row selects that row only.
  row('×2').focus();
  assert.deepEqual(await focusOf(() => press({}, row('×2'))), [hex(2, 2)]);
  assert.equal(rust.selected, 13);
  armyButton().click();
  await until('closed list', () => rows().length === 0);
  assert.equal(rust.selected, null, 'the medallion clears the selection like in the web');
});

test('army list shows units where the 3D window moved them', async () => {
  await startGame();
  Object.assign(rust.units.find((u) => u.id === 11), { q: 5, r: 0, moves: 0 });
  await openArmies();
  assert.match(row('Zwiadowca').textContent, /\(5, 0\).*Ruch wykorzystany w tej turze/);
  assert.deepEqual(await focusOf(() => row('Zwiadowca').click()), [hex(5, 0)]);
});

test('army list opened: the minimap draws the units where the 3D window moved them', async () => {
  await startGame();
  const canvas = $('.civ-minimap-hud canvas');
  // The 3D window moves a unit without a message to main: the minimap keeps the old hex until the list opens.
  Object.assign(rust.units.find((u) => u.id === 11), { q: 5, r: 0 });
  canvas.arcs = [];
  await openArmies();
  const own = canvas.arcs.filter((dot) => dot.color === OWN_UNIT_COLOR);
  assert.ok(own.some((dot) => near(dot, minimapPoint(5, 0))), 'the unit on its new hex');
  assert.ok(!own.some((dot) => near(dot, minimapPoint(3, 0))), 'no unit on its old hex');
});

test('Space goes round the armies with moves and closes the list', async () => {
  await startGame();
  await openArmies();
  assert.deepEqual(await focusOf(() => assert.equal(press(), true)), [hex(1, 1)]);
  assert.equal(rows().length, 0);
  assert.deepEqual(await focusOf(() => press()), [hex(3, 0)]);
  assert.deepEqual(await focusOf(() => { press(); press(); }), [hex(2, 2), hex(1, 1)], 'quick presses do not repeat an army');
  // The 3D window used up the moves of one army and cleared the selection.
  rust.units.find((u) => u.id === 12).moves = 0;
  rust.selected = null;
  assert.deepEqual(await focusOf(() => press()), [hex(3, 0)]);
  // A stack moves with its slowest unit.
  rust.units.find((u) => u.id === 14).moves = 0;
  assert.deepEqual(await focusOf(() => press()), [hex(3, 0)]);
  assert.deepEqual(await focusOf(() => press({ repeat: true })), []);
});

test('Space: sieges without moves are visited, an empty queue clears the selection', async () => {
  await startGame();
  for (const u of rust.units) u.moves = 0;
  rust.cities = [{ id: 7, ownerId: 2, name: 'Sparta', q: 3, r: 1 }, { id: 8, ownerId: 1, name: 'Ateny', q: 2, r: 2 }];
  rust.siege = { oblegane: [7, 8], oblegaCityByUnit: { 11: 7 } };
  assert.deepEqual(await focusOf(() => press()), [hex(3, 0)]); // besieging
  assert.deepEqual(await focusOf(() => press()), [hex(2, 2)]); // besieged
  rust.siege = {};
  assert.deepEqual(await focusOf(() => press()), []);
  assert.equal(rust.selected, null);
});

test('Space stays with a control reached by Tab and with a text field', async () => {
  await startGame();
  const save = byText('Zapisz grę');
  save.focus();
  press({ code: 'Tab', key: 'Tab' });
  assert.deepEqual(await focusOf(() => assert.equal(press({}, save), false)), []);
  W.document.body.dispatchEvent(new W.Event('pointerdown', { bubbles: true }));
  assert.deepEqual(await focusOf(() => assert.equal(press({}, save), true)), [hex(1, 1)]);
  const input = W.document.body.appendChild(W.document.createElement('input'));
  input.focus();
  assert.deepEqual(await focusOf(() => assert.equal(press({}, input), false)), []);
  input.remove();
});

test('a refused selection moves nothing and does not block the next action', async () => {
  await startGame();
  const { warn } = console;
  console.warn = () => {};
  rust.refuse = 'select_unit';
  assert.deepEqual(await focusOf(() => press()), []);
  rust.refuse = null;
  console.warn = warn;
  assert.deepEqual(await focusOf(() => press()), [hex(1, 1)]);
});

/** Every mounted trigger once: one jump each. */
async function eachJumpsOnce(armyName, armyHex, spaceHex) {
  assert.deepEqual(await focusOf(() => clickMinimap(2, 1)), [hex(2, 1)]);
  await openArmies();
  assert.equal($$('.civ-army-list-hud').length, 1);
  assert.deepEqual(await focusOf(() => row(armyName).click()), [armyHex]);
  assert.deepEqual(await focusOf(() => press()), [spaceHex]);
}

test('after the first city, a load and a new game each action jumps once, in the new session', async () => {
  await startGame();
  await eachJumpsOnce('Zwiadowca', hex(3, 0), hex(2, 2));
  await rebuilt(() => $('[data-action="found-first-city"]').click());
  await eachJumpsOnce('Zwiadowca', hex(3, 0), hex(2, 2));
  byText('Zapisz grę').click();
  await until('saved', () => byText('Wczytaj grę') && !byText('Wczytaj grę').disabled);
  await rebuilt(() => byText('Wczytaj grę').click());
  await eachJumpsOnce('(4, 1)', hex(4, 1), hex(5, 3));
  await startGame();
  await eachJumpsOnce('Zwiadowca', hex(3, 0), hex(2, 2));
});

test('a march order of the 3D window does not jump from here (the 3D window does it)', async () => {
  await startGame();
  await openArmies();
  await focusOf(() => row('Zwiadowca').click());
  assert.deepEqual(await focusOf(() => { Object.assign(rust.units[0], { q: 4, r: 0, moves: 1 }); }), []);
  assert.ok(!rust.commands.includes('move_unit') && !rust.commands.includes('advance_turn'));
});

test('language change redraws the panels in place', async () => {
  await startGame();
  await openArmies();
  const select = $('[data-testid="language-select"]');
  const choose = (language) => { select.value = language; select.dispatchEvent(new W.Event('change')); };
  choose('en');
  assert.equal(armyButton().title, 'Army');
  assert.match(row('×2').textContent, /army/);
  assert.equal($$('.civ-map-toolbar .tb').filter((b) => b.style.visibility !== 'hidden').length, 3);
  assert.deepEqual(await focusOf(() => row('Scout').click()), [hex(3, 0)]);
  choose('pl');
  assert.equal(armyButton().title, 'Wojsko');
});
