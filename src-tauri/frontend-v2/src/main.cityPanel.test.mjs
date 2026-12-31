// R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224: the city panel in the real main.ts, from the click in the 3D window to
// the DOM. testdata/city-panel.json (events of the window, answers of the engine, camera inputs) is played on the real
// window and engine by `own_city_opens_its_panel_and_the_panel_gets_the_clicks` in `gpu3d/map_click.rs`. Fake here: the
// wizard and the transport.
import { staticCatalogFixture } from './controller/staticCatalogFixture.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';
import { CITY_WITH_UNITS, EMPTY_CITY, KEYS, MARCHES, panelValues, UI_PARAMS } from './cityPanel.fixture.mjs';
import { NOBODY_KNOWN } from './diploList.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-city-panel-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));

const W = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement', 'HTMLButtonElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getContext = () => null;
// jsdom has no layout: keep the scroll position of each element.
const scrolls = new WeakMap();
Object.defineProperty(W.Element.prototype, 'scrollTop', {
  get() { return scrolls.get(this) ?? 0; }, set(top) { scrolls.set(this, top); }, configurable: true,
});
const errors = [];
W.addEventListener('error', (event) => { errors.push(event.message); });
const consoleError = console.error;
console.error = (...args) => { errors.push(args.map(String).join(' ')); };
test.after(() => { console.error = consoleError; });

const frameFixture = JSON.parse(readFileSync(join(root, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
const SIEGE_END = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/siege-end.json'), 'utf8')).scenes[0].open;
const CITY_ATTACK = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/city-attack.json'), 'utf8'));
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: UI_PARAMS,
  constants: {
    newGameDefaultPlayerCivId: 'rzymianie', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

// Played on the real window by `the_state_of_main_changes_the_picture` in `gpu3d/map_ui_tests.rs`.
const MAP_UI = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/map-ui.json'), 'utf8')).steps;
/**
 * Fake Rust: answers with `game` of the fixture. `calls` = commands of `main`, `inputs` = its `gpu3d_input` without the
 * states of the map, which are in `mapUi`; `mapCity` = the only city on the map after them.
 */
const rust = { available: true, mapUi: [], mapCity: null, generation: 0, turn: 1, game: null, calls: [], inputs: [], shown3d: 0, hold: {}, refuse: null, listeners: new Map() };
const state = () => ({
  sessionId: `s-${rust.generation}`,
  turn: rust.turn,
  map: { width: frameFixture.map.width, height: frameFixture.map.height, tileCount: 1 },
  params: { civId: 'rzymianie', civName: 'Rzymianie', unsupportedFeatures: [] },
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Rzym', aiOwners: [] },
  ...structuredClone(rust.game.state),
});
const rendered = (sessionGeneration) => {
  const copy = structuredClone(frameFixture);
  Object.assign(copy.frame, {
    turn: rust.turn, viewer: { ownerId: 1, fogActive: true }, owners: [{ ownerId: 1, color: 0x3b7dd8 }],
    ...structuredClone(rust.game.frame),
  });
  return { ...copy, sessionGeneration };
};
function panelOf(cityId) {
  const city = rust.game.state.cities.find((c) => c.id === cityId && c.ownerId === 1);
  if (!city) throw Object.assign(new Error(`get_city_panel: city ${cityId} refused`), { code: 'engine_rejected' });
  return {
    ...structuredClone(rust.game.cityPanel),
    cityId, name: city.name, population: city.population, hex: { q: city.position.x, r: city.position.y },
  };
}
function newSession(game = EMPTY_CITY.game) {
  Object.assign(rust, { generation: rust.generation + 1, turn: 1, game: structuredClone(game), mapCity: null });
}
function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  if (command.kind === rust.refuse) throw new Error(`refused ${command.kind}`);
  if (command.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (command.kind === 'get_static_catalog') extra.staticCatalog = staticCatalogFixture();
  else if (command.kind === 'create_session' || command.kind === 'load_game') newSession();
  else if (command.kind === 'save_game') extra.saveGame = '{"save":1}';
  else if (command.kind === 'advance_turn') rust.turn += 1;
  else if (command.kind === 'select_unit') rust.game.state.selectedUnitId = command.unit_id;
  else if (command.kind === 'clear_selection') rust.game.state.selectedUnitId = null;
  else if (command.kind === 'get_city_panel') extra.cityPanel = panelOf(command.city_id);
  else if (command.kind === 'start_siege_storm') assert.deepEqual(command, CITY_ATTACK.command);
  else if (command.kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
  else assert.equal(command.kind, 'get_state');
  return {
    contractVersion, requestId, sessionGeneration: rust.generation,
    result: { kind: 'state', state: rust.game ? state() : {} }, ...extra,
  };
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
      if (command === 'set_language_setting') return null;
      if (command === 'focus_map3d') rust.shown3d += 1;
      if (command === 'get_map_view' || command === 'focus_map3d') return { available: rust.available, stored: '3d', view: rust.available ? '3d' : '2d' };
      if (command === 'gpu3d_input' && args.input.kind === 'mapUi') {
        rust.mapUi.push(JSON.parse(JSON.stringify(args.input)));
        if (args.input.sessionGeneration === rust.generation) rust.mapCity = args.input.cityPanel;
        return null;
      }
      if (command === 'gpu3d_input') {
        rust.inputs.push(JSON.parse(JSON.stringify(args.input)));
        if (args.input.key === 'Escape' && rust.game) rust.game.state.selectedUnitId = null;
        return null;
      }
      const kind = command === 'render_session' ? command : args.request.command.kind;
      rust.calls.push(kind);
      // The engine answers at the moment of the question; the answer may travel long.
      const answer = command === 'render_session' ? rendered(args.sessionGeneration) : engineCommand(args.request);
      await rust.hold[kind]?.shift();
      return answer;
    },
  },
};
// Views that main.ts imports with the panel but does not show: their list is in the exceptions of `harness:i18n`. Every
// call of one of them is counted, and so is one view that the panel does show, to prove that the counting works.
const NOT_SHOWN = JSON.parse(readFileSync(join(root, 'tools/dom-harness/i18n-panels.exceptions.json'), 'utf8')).importedNotShown;
const SHOWN_VIEW = { file: 'ui/cityPanel/k09a-rerender.ts', symbols: ['renderCityIconRightRail'] };
const viewCalls = new Map();
globalThis.__viewCalls = viewCalls;
const countViewCalls = {
  name: 'count-view-calls',
  setup(build) {
    build.onLoad({ filter: /[\\/]src[\\/].*\.ts$/ }, ({ path }) => {
      const views = [...NOT_SHOWN, SHOWN_VIEW].filter(({ file }) => path === join(root, 'src', file));
      if (views.length === 0) return undefined;
      let contents = readFileSync(path, 'utf8');
      for (const name of new Set(views.flatMap(({ symbols }) => symbols))) {
        contents = contents.replace(`export const ${name}`, `export let ${name}`);
        assert.match(contents, new RegExp(`export (function|let) ${name}\\b`), path);
        contents += `\n{ const real: any = ${name}; const calls = (globalThis as any).__viewCalls; calls.set('${name}', 0);
          (${name} as any) = (...args: any[]) => { calls.set('${name}', calls.get('${name}') + 1); return real(...args); }; }\n`;
      }
      return { contents, loader: 'ts' };
    });
  },
};
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  extraPlugins: [countViewCalls],
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

const $ = (selector) => W.document.querySelector(selector);
const $$ = (selector) => [...W.document.querySelectorAll(selector)];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(what, predicate) {
  for (let i = 0; i < 600; i += 1) {
    if (predicate()) return;
    await wait(5);
  }
  assert.fail(`timeout: ${what}`);
}
const emit = (name, payload) => { for (const handler of rust.listeners.get(name) ?? []) handler({ payload: structuredClone(payload) }); };
function holdNext(kind) {
  let release;
  (rust.hold[kind] ??= []).push(new Promise((done) => { release = done; }));
  return release;
}
const frame = () => $('.civ-ux-frame');
const mapControls = () => ['.civ-minimap-hud', '.civ-map-toolbar'].filter((selector) => {
  for (let n = $(selector); n; n = n.parentElement) if (n.style.display === 'none') return false;
  return true;
});
const pageHidden = () => $('#app').style.visibility === 'hidden' && $('#app').hasAttribute('inert');
const toast = () => W.document.getElementById('civ-hint-toast')?.textContent ?? '';
const press = (key, code = key) => (W.document.activeElement ?? W.document.body).dispatchEvent(
  new W.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }),
);
/** The event of a click in the 3D window on the capital of `fixture`, in this session. */
function clickCity(fixture, generation = rust.generation) {
  const [name, payload] = structuredClone(fixture.event);
  (payload.pick ?? payload).sessionGeneration = generation;
  emit(name, payload);
}
const clickHex = (q, r) => emit('map3d://city-panel', { kind: 'hex', sessionGeneration: rust.generation, q, r });
const stateChanged = () => emit('map3d://state-changed', { sessionGeneration: rust.generation });
/** What `action` did, after everything it started has settled. The map shows only the city of the panel, or all cities. */
async function effect(action) {
  Object.assign(rust, { calls: [], inputs: [], mapUi: [], shown3d: 0 });
  await action();
  await wait(60);
  const name = $('.civ-v-w3-city-name')?.textContent;
  assert.equal(rust.mapCity, rust.game?.state.cities.find((c) => c.name === name)?.id ?? null, 'the city on the map');
  return { calls: rust.calls, inputs: rust.inputs, shown3d: rust.shown3d };
}
async function startGame(game = EMPTY_CITY.game) {
  if (!globalThis.__flowConfig) {
    await import(pathToFileURL(join(out, 'main.js')).href);
    const newGame = () => $$('button').find((b) => b.textContent === 'Nowa gra');
    await until('start screen', () => newGame() && rust.listeners.size > 1);
    newGame().click();
    await until('wizard', () => globalThis.__flowConfig);
  }
  const before = $('#app > section');
  void globalThis.__flowConfig.onStart({ civId: 'rzymianie' });
  await until('session view', () => $('#app > section') !== before && $('.civ-minimap-hud'));
  rust.game = structuredClone(game);
  await effect(stateChanged);
}
async function startAndOpen() {
  await startGame();
  clickCity(EMPTY_CITY);
  await until('panel', frame);
  await wait(30);
}
const tabs = () => $$('.civ-v-icon-btn');
const source = (name) => $$(`.civ-ux-frame [data-source="${name}"]`).map((n) => n.textContent.trim());
const quietly = async (action) => {
  const { warn } = console;
  console.warn = () => {};
  try { return await action(); } finally { console.warn = warn; }
};
const choose = (language) => {
  const select = $('[data-testid="language-select"]');
  select.value = language;
  select.dispatchEvent(new W.Event('change'));
  return wait(30);
};
const RESTORE = [{ kind: 'restoreFocus' }];

test('a click on an empty own city opens its panel with the values of the engine', async () => {
  await startGame();
  const got = await effect(async () => { clickCity(EMPTY_CITY); await until('panel', frame); });
  assert.deepEqual(got.calls, ['get_city_panel'], 'one read');
  assert.deepEqual(got.inputs, [...EMPTY_CITY.inputs, EMPTY_CITY.shown], 'the camera, then the window');
  const { name, population, garrisonCount } = EMPTY_CITY.game.cityPanel;
  assert.equal($('.civ-v-w3-city-name').textContent, name);
  assert.equal($('.civ-v-w3-city-pop').textContent, String(population));
  assert.ok($('.civ-v-w3-capital-badge'));
  assert.deepEqual(source('engine:frame.units'), [String(garrisonCount)]);
  assert.ok(pageHidden());
  assert.deepEqual(mapControls(), []);
});

test('"City" in the choice "city or unit?" opens the same panel, with its garrison and buildings', async () => {
  await startGame(CITY_WITH_UNITS.game);
  clickCity(CITY_WITH_UNITS);
  await until('choice', () => $('.civ-cup [data-act="city"]'));
  const { inputs } = await effect(async () => { $('.civ-cup [data-act="city"]').click(); await until('panel', frame); });
  assert.deepEqual(inputs, [{ kind: 'cityPickClosed', id: 1, focusMap: false }, ...CITY_WITH_UNITS.inputs]);
  const units = CITY_WITH_UNITS.game.frame.units;
  assert.equal(units.length, CITY_WITH_UNITS.game.cityPanel.garrisonCount);
  assert.deepEqual(source('engine:frame.units'), [String(units.length)]);
  assert.deepEqual(source('engine:builtBuildingIds'), CITY_WITH_UNITS.game.cityPanel.builtBuildingIds);
  $('.civ-v-garrison-label').click();
  assert.deepEqual($$('.civ-v-garrison-chip .gn').map((n) => n.textContent), units.map((u) => u.typeId));
  assert.deepEqual($$('.civ-v-garrison-chip').map((n) => n.title), units.map((u) => `${u.typeId} · ${u.hp}/${u.hpMax} HP`));
  // The rest of the card is the help of the web about a garrison, the same for every city.
  const card = $('.civ-v-garrison-detail-close').closest('.detail-card');
  const help = readFileSync(join(root, '../../locales/pl/ui-city.ftl'), 'utf8') + readFileSync(join(root, '../../locales/pl/ui-city2.ftl'), 'utf8')
    + readFileSync(join(root, '../../locales/pl/ui-city3.ftl'), 'utf8');
  const shown = $$('.civ-ux-frame .detail-card *').filter((n) => card.contains(n) && n.children.length === 0 && /\d/.test(n.textContent))
    .map((n) => n.textContent.trim().replace(/^\d\. /, ''));
  assert.deepEqual(shown.filter((text) => !help.includes(` = ${text}\n`)), [String(units.length)]);
});

// The engine always sends `hpMax` today; the contract allows `null`.
test('a garrison that is not fully known reads "no data", not "empty"', async () => {
  const game = structuredClone(CITY_WITH_UNITS.game);
  game.frame.units[0].hpMax = null;
  await startGame(game);
  emit('map3d://city-panel', { kind: 'open', sessionGeneration: rust.generation, cityId: 1 });
  await until('panel', frame);
  assert.deepEqual([source('engine:frame.units'), source('gap:jednostkiGarnizonu')], [[], ['brak danych']]);
  const label = $('.civ-v-garrison-label');
  const why = 'Nie wiadomo, jakie jednostki są w mieście.';
  assert.deepEqual([label.title, label.getAttribute('aria-label')], [why, `Garnizon: brak danych. ${why}`]);
  panelValues(W.document);
  label.click();
  const card = $('.civ-v-garrison-detail-close').closest('.detail-card');
  assert.match(card.textContent, /— \(brak danych\)/);
  assert.doesNotMatch(card.textContent, /silnik/i);
  assert.doesNotMatch(card.textContent, /Brak garnizonu/);
  assert.deepEqual(errors, []);
});

test('in every tab each number names its field of the engine and every gap reads "no data"', async () => {
  for (const fixture of [EMPTY_CITY, CITY_WITH_UNITS]) {
    await startGame(fixture.game);
    emit('map3d://city-panel', { kind: 'open', sessionGeneration: rust.generation, cityId: 1 });
    await until('panel', frame);
    const seen = new Set();
    assert.equal(tabs().length, 9);
    for (let i = 0; i < 9; i += 1) {
      tabs()[i].click();
      assert.ok(tabs()[i].classList.contains('on'));
      $('#cs-okhead-ux .okolica-info-link').click(); // the card of the fields
      const values = panelValues(W.document);
      for (const [name, text] of values) seen.add(name.startsWith('gap:') ? name : `${name}=${text}`);
      assert.ok(values.filter(([name]) => name.startsWith('gap:')).length >= 9, `tab ${i}`);
    }
    const panel = fixture.game.cityPanel;
    for (const value of [
      `engine:population=${panel.population}`, `engine:rangeRadius=${panel.rangeRadius}`,
      `engine:garrisonCount=${panel.garrisonCount} jedn.`,
      ...panel.gaps.filter((gap) => gap !== 'populacjaWTurze').map((gap) => `gap:${gap}`),
      'gap:porzadek', 'gap:zdrowie', 'gap:zamoznosc', 'gap:okolica', 'gap:rekruci',
    ]) assert.ok(seen.has(value), `${value} in ${[...seen].join(', ')}`);
  }
  assert.deepEqual(errors, []);
});

test('a button without an order in the engine is off and says why; no control of the panel gives an order', async () => {
  await startAndOpen();
  const live = '.civ-v-icon-btn, .civ-v-garrison-label, .okolica-info-link, .civ-v-exit-map-btn, .civ-v-w3-chip';
  const { calls, inputs } = await effect(() => {
    for (let i = 0; i < 9; i += 1) {
      tabs()[i].click();
      assert.equal($$('.civ-ux-frame :is(input, select, textarea)').length, 0);
      for (const button of $$('.civ-ux-frame button')) {
        if (!button.matches(live)) {
          assert.ok(button.disabled, button.outerHTML);
          assert.ok(button.title.length > 10, button.outerHTML);
        }
      }
      const others = $$('.civ-ux-frame *').filter((n) => !n.closest('.civ-v-icon-btn, .civ-v-exit-map-btn'));
      for (const node of others) {
        node.dispatchEvent(new W.MouseEvent('mouseenter'));
        node.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
      }
    }
  });
  await wait(400); // cards that open after a delay
  assert.deepEqual([calls, inputs, errors], [[], [], []]);
  assert.ok(frame());
});

test('the player closes the panel: the button, Escape in both windows, a click on the map beyond the range', async () => {
  const { q, r } = EMPTY_CITY.game.cityPanel.hex;
  const range = EMPTY_CITY.game.cityPanel.rangeRadius;
  const ways = [
    ['button', () => $('#civ-v-map-close').click(), 1],
    ['Escape', () => press('Escape'), 1],
    ['Escape in the 3D window', () => emit('map3d://key', { key: 'Escape', code: 'Escape', repeat: false }), 1],
    // The map window has the focus already.
    ['the city itself', () => clickHex(q, r), 0],
    ['beyond the range', () => clickHex(q + range + 1, r), 0],
  ];
  for (const [name, close, shown3d] of ways) {
    await startAndOpen();
    tabs()[4].click();
    const got = await effect(close);
    assert.deepEqual(got, { calls: [], inputs: RESTORE, shown3d }, name);
    assert.deepEqual([frame(), $('#civ-ux-dim-full'), pageHidden()], [null, null, false], name);
    assert.equal(mapControls().length, 2, name);
    assert.deepEqual((await effect(() => press('Escape'))).inputs.map((i) => i.kind), ['keyDown'], 'the next Escape is for the map');
  }
  await startAndOpen();
  for (const [dq, dr] of [[range, 0], [0, -1], [range, -range]]) {
    assert.deepEqual((await effect(() => clickHex(q + dq, r + dr))).inputs, []);
    assert.ok(frame(), 'a field of the city');
  }
});

test('other windows and other games close the panel; the camera is given back once', async () => {
  const load = async () => {
    $('[data-action="save-game"]').click();
    await until('saved', () => !$('[data-action="load-game"]').disabled);
  };
  const ways = [
    ['the choice "city or unit?"', () => clickCity(CITY_WITH_UNITS)],
    ['a battle', () => emit('map3d://siege-end', { kind: 'open', end: { ...SIEGE_END.end, sessionGeneration: rust.generation } })],
    ['a loaded game', () => $('[data-action="load-game"]').click(), load],
    ['a new game', () => { void globalThis.__flowConfig.onStart({ civId: 'rzymianie' }); }],
  ];
  for (const [name, close, before] of ways) {
    await startGame();
    await before?.();
    clickCity(EMPTY_CITY);
    await until('panel', frame);
    const { calls, inputs } = await effect(close);
    assert.equal(frame(), null, name);
    assert.ok(!calls.includes('get_city_panel'), `${name}: at once, without a read`);
    assert.deepEqual(inputs.filter((i) => i.kind === 'restoreFocus'), RESTORE, name);
    assert.equal(pageHidden(), false, name);
  }
  $$('[data-battle-end-screen]').forEach((n) => n.remove());
});

test('a new game that did not start: no panel on the error screen and in the wizard, the second try has its own panel', async () => {
  await startAndOpen();
  const logged = errors.length;
  rust.refuse = 'create_session';
  const { inputs } = await effect(async () => {
    void globalThis.__flowConfig.onStart({ civId: 'rzymianie' });
    await until('error screen', () => $('#app > .civ-newgame-error'));
  });
  rust.refuse = null;
  assert.match(errors.splice(logged).join(), /^frontend-v2: the new game did not start Error: refused create_session$/);
  const nothing = (where) => {
    assert.equal(frame(), null, where);
    assert.equal(pageHidden(), false, `${where}: the page is visible`);
    assert.deepEqual([$('.civ-minimap-hud'), $('.civ-map-toolbar')], [null, null], where);
  };
  nothing('error screen');
  assert.deepEqual(inputs.filter((i) => i.kind === 'restoreFocus'), RESTORE);
  // The 3D window still shows the old game.
  const { calls } = await effect(() => clickCity(EMPTY_CITY));
  assert.deepEqual(calls, [], 'a click there opens nothing');
  nothing('error screen, after the click');

  globalThis.__flowConfig = null;
  $$('button').find((b) => b.textContent === 'Wróć do kreatora').click();
  await until('wizard', () => globalThis.__flowConfig);
  nothing('wizard');
  await startAndOpen();
  assert.equal($('.civ-v-w3-city-name').textContent, EMPTY_CITY.game.cityPanel.name);
  assert.ok(pageHidden());
});

test('a panel opened between the storm button and the order closes when the battle starts', async () => {
  await startGame();
  emit('map3d://city-attack', { ...CITY_ATTACK.event, sessionGeneration: rust.generation });
  await until('choice', () => $('#civ-city-attack-choice [data-act="storm"]'));
  const read = holdNext('get_state'); // the storm waits for it before the order
  $('#civ-city-attack-choice [data-act="storm"]').click();
  clickCity(EMPTY_CITY);
  await until('panel', frame);
  await wait(30);
  assert.ok(!rust.calls.includes('start_siege_storm'), 'the order is still waiting');
  const { calls, inputs } = await effect(read);
  assert.deepEqual(calls, ['start_siege_storm']);
  assert.deepEqual([frame(), inputs, pageHidden()], [null, RESTORE, false]);
  assert.equal(mapControls().length, 2);
});

test('a new state repaints the panel in place: same tab, same scroll, one read', async () => {
  await startAndOpen();
  tabs()[3].click();
  const node = frame();
  $('.civ-w4-tab-body--scroll').scrollTop = 40;
  tabs()[5].focus();
  for (const [name, change, reads] of [
    ['an order in the 3D window', stateChanged, ['get_state', 'render_session', 'get_city_panel', 'get_diplo_list']],
    ['the end of the turn', () => press('n', 'KeyN'), ['get_state', 'advance_turn', 'render_session', 'get_diplo_list', 'get_city_panel']],
  ]) {
    rust.game.state.cities[0].population += 3;
    assert.deepEqual((await effect(change)).calls, reads, name);
    assert.equal(frame(), node, name);
    assert.equal($('.civ-v-w3-city-pop').textContent, String(rust.game.state.cities[0].population), name);
    assert.deepEqual([tabs()[3].classList.contains('on'), $('.civ-w4-tab-body--scroll').scrollTop], [true, 40], name);
    assert.equal(W.document.activeElement, tabs()[5], name);
  }
  assert.deepEqual(mapControls(), [], 'also in the new session view');
  assert.ok(pageHidden());
  // Events during a read share the next one.
  const answer = holdNext('get_city_panel');
  const { calls } = await effect(async () => {
    stateChanged();
    await wait(30);
    stateChanged();
    stateChanged();
    await wait(30);
    answer();
  });
  assert.equal(calls.filter((c) => c === 'get_city_panel').length, 2);
});

// R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224: the engine moves the unit with the order, its event comes when the
// figure has arrived. The panel drops the selection of the unit on the way, which is the second event at the same moment.
test('a march under the panel: one read of the city when the figure arrives, with the new garrison', async () => {
  const count = (game) => game.cityPanel.garrisonCount;
  assert.deepEqual(MARCHES.map(({ before, after }) => Math.sign(count(after) - count(before))), [0, 1, 1, -1]);
  for (const { name, select, opened, quiet, before, after, inputs, events } of MARCHES) {
    await startGame(before);
    assert.equal(rust.game.state.selectedUnitId, select, name);
    const order = () => { rust.game = structuredClone(after); rust.game.state.selectedUnitId = select; };
    if (opened > 1) order();
    const opening = await effect(async () => {
      emit('map3d://city-panel', { kind: 'open', sessionGeneration: rust.generation, cityId: 1 });
      if (opened === 1) order(); // the city was read just before it
      await until('panel', frame);
    });
    assert.deepEqual(opening.inputs.filter((i) => i.kind !== 'cityPanelShown'), inputs, name);
    const node = frame();
    assert.deepEqual(source('engine:frame.units'), [String(count(before))], `${name}: the figure is on its way`);
    assert.deepEqual((await effect(() => wait(quiet * 20))).calls, [], name);
    const { calls } = await effect(() => {
      for (const event of events) emit('map3d://state-changed', { ...event, sessionGeneration: rust.generation });
    });
    assert.deepEqual(calls, [...events.flatMap(() => ['get_state', 'render_session']), 'get_city_panel', 'get_diplo_list'], name);
    assert.equal(frame(), node, name);
    assert.deepEqual(source('engine:frame.units'), [String(count(after))], `${name}: arrived`);
    tabs().find((tab) => { tab.click(); return source('engine:garrisonCount').length > 0; });
    assert.deepEqual(source('engine:garrisonCount'), [`${count(after)} jedn.`], name);
    assert.deepEqual((await effect(() => wait(100))).calls, [], `${name}: later`);
  }
});

// R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-20261224: `codeDown` / `codeUp` of the 3D window.
test('keys of the 3D window under the panel: the arrows change the city, Escape closes, the others are for the map', async () => {
  const page = { exports: {} };
  vm.runInNewContext(readFileSync(join(root, 'public/map3d/input.js'), 'utf8'), { module: page });
  const sends = (type, dom) => [page.exports.toWindowInput(type, dom, 1), page.exports.toMainCopy(type, dom)]
    .map((sent) => sent && { ...sent });
  const game = structuredClone(EMPTY_CITY.game);
  const [rome] = game.state.cities;
  game.state.cities.push({ ...rome, id: 7, name: 'Ostia', isCapital: false, position: { x: rome.position.x + 5, y: rome.position.y } });
  game.frame.cities.push({ ...game.frame.cities[0], id: 7, hex: { q: rome.position.x + 5, r: rome.position.y } });
  assert.ok(KEYS.some(({ down }) => down.kind === 'codeDown'));
  for (const { dom, down, up, copy, effect: what } of KEYS) {
    const name = `${dom.key} at ${dom.code}`;
    assert.deepEqual(sends('keydown', { ...dom, repeat: false }), [down, copy && { kind: 'keyDown', ...copy }], name);
    assert.deepEqual(sends('keyup', dom), [up, null], name);
    await startGame(game);
    clickCity(EMPTY_CITY);
    await until('panel', frame);
    await wait(30);
    // Rust passes on the game keys (`down` with all the fields) and the copy.
    const { calls, inputs } = await effect(() => {
      const heard = copy ?? (what === 'close' ? { key: down.key, code: down.code, repeat: down.repeat } : null);
      if (heard) emit('map3d://key', heard);
    });
    assert.deepEqual(calls, what === 'city' ? ['get_city_panel'] : [], name);
    assert.deepEqual(inputs.map((i) => i.kind), { city: ['saveFocus', 'focusHex'], close: ['restoreFocus'] }[what] ?? [], name);
    assert.equal(frame() === null, what === 'close', name);
    if (frame()) assert.equal($('.civ-v-w3-city-name').textContent, what === 'city' ? 'Ostia' : rome.name, name);
  }
});

// R-CLAUDE-R3D-D2-BITWA-STRZALKI-PANEL-MIASTA-20261224. `panel_and_battle_share_the_keys_like_the_web`
// (gpu3d/battle_camera.rs) plays the same file on the real window, with its battles: this window does not know of them.
test('keys under the panel, with and without a battle: the web keys change the city once, whichever window has the focus', async () => {
  const scenes = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/battle-city-keys.json'), 'utf8'));
  const page = { exports: {} };
  vm.runInNewContext(readFileSync(join(root, 'public/map3d/input.js'), 'utf8'), { module: page });
  const game = structuredClone(EMPTY_CITY.game);
  const [rome] = game.state.cities;
  // From left to right; three, so that a key taken twice shows another city than the one before.
  const names = [rome.name, 'Ostia', 'Veii'];
  for (const at of [1, 2]) {
    const [id, x, y] = [6 + at, rome.position.x + 5 * at, rome.position.y];
    game.state.cities.push({ ...rome, id, name: names[at], isCapital: false, position: { x, y } });
    game.frame.cities.push({ ...game.frame.cities[0], id, hex: { q: x, r: y } });
  }
  let switched = 0;
  for (const { name, focus, steps } of scenes) {
    if (frame()) press('Escape');
    await startGame(game);
    let at = 0;
    for (const [i, step] of steps.entries()) {
      const what = `${name}, step ${i}: ${step.on} ${step.dom?.key}`;
      const shown = rust.mapCity;
      const { inputs } = await effect(async () => {
        if (step.on === 'open') {
          clickCity(EMPTY_CITY);
          await until('panel', frame);
        } else if (step.on === 'close') press('Escape');
        else if (step.dom && focus === 'main') {
          W.document.body.dispatchEvent(new W.KeyboardEvent(step.on, { ...step.dom, bubbles: true, cancelable: true }));
        } else if (step.dom) {
          const { toWindowInput, toMainCopy } = page.exports;
          const sent = [toWindowInput(step.on, step.dom, 1), toMainCopy(step.on, step.dom)].filter((p) => p);
          assert.deepEqual(JSON.parse(JSON.stringify(sent)), step.sent, what);
          if (step.event) emit('map3d://key', step.event);
        }
      });
      const own = focus === 'main' || !step.dom ? step.sent ?? [] : [];
      assert.deepEqual(inputs.filter((input) => input.kind !== 'cityPanelShown'), [...own, ...step.follows ?? []], what);
      // The map of the 3D window changes with the panel: once with its city, else not.
      const cities = rust.mapUi.map(({ cityPanel }) => cityPanel);
      assert.deepEqual(cities, rust.mapCity === shown ? [] : [rust.mapCity], what);
      if (step.city) assert.notEqual(rust.mapCity, shown, what);
      if (step.on === 'open') at = 0;
      if (step.city) {
        at = (at + step.city + names.length) % names.length;
        switched += 1;
      }
      if (frame()) assert.equal($('.civ-v-w3-city-name').textContent, names[at], what);
    }
  }
  assert.ok(switched > 50, String(switched));
  if (frame()) press('Escape');
  assert.deepEqual(errors, []);
});

// R-CLAUDE-R3D-D2-PANEL-MIASTA-ESC-DVORAK-20261225. What the keys of the same file do to the panel, the selection and the
// turn. The key goes from the page of the 3D window (the real input.js) to `main` as Rust passes it on; `event` is
// checked on the real window by `panel_keys_over_a_storm_like_the_web` (gpu3d/window_keys.rs).
test('Escape and the keys with two jobs, with and without a battle: one thing happens, the one of the web', async () => {
  const scenes = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/battle-city-keys.json'), 'utf8'))
    .filter(({ name, steps }) => steps.some((s) => s.dom?.key === 'Escape') || /two jobs/.test(name));
  const page = { exports: {} };
  vm.runInNewContext(readFileSync(join(root, 'public/map3d/input.js'), 'utf8'), { module: page });
  const game = structuredClone(EMPTY_CITY.game);
  const [rome] = game.state.cities;
  for (const at of [1, 2]) {
    const [id, x, y] = [6 + at, rome.position.x + 5 * at, rome.position.y];
    game.state.cities.push({ ...rome, id, name: `City ${at}`, isCapital: false, position: { x, y } });
    game.frame.cities.push({ ...game.frame.cities[0], id, hex: { q: x, r: y } });
  }
  const seen = { closes: 0, city: 0, turn: 0, drops: 0 };
  for (const { name, focus, steps } of scenes) {
    if (frame()) press('Escape');
    emit('map3d://battle', false);
    await startGame(game);
    for (const [i, step] of steps.entries()) {
      const what = `${name}, step ${i}: ${step.on} ${step.dom?.key} at ${step.dom?.code}`;
      const open = frame() !== null;
      if (step.on === 'keyup') continue; // `main` hears of no release in the 3D window; those of its own are above
      const { calls, inputs } = await effect(async () => {
        if (step.on === 'battle' || step.on === 'peace') emit('map3d://battle', step.on === 'battle');
        else if (step.on === 'open') {
          clickCity(EMPTY_CITY);
          await until('panel', frame);
        } else if (step.on === 'close') press('Escape');
        else if (focus === 'main') {
          W.document.body.dispatchEvent(new W.KeyboardEvent(step.on, { ...step.dom, bubbles: true, cancelable: true }));
        } else {
          const { toWindowInput, toMainCopy } = page.exports;
          const sent = [toWindowInput(step.on, step.dom, 1), toMainCopy(step.on, step.dom)].filter((p) => p);
          assert.deepEqual(JSON.parse(JSON.stringify(sent)), step.sent, what);
          // One payload for the cameras and at most one for `main`.
          assert.ok(sent.length <= 2 && sent.filter((p) => p.kind === 'keyDown' && 'code' in p).length <= 1, what);
          if (step.event) emit('map3d://key', step.event);
        }
      });
      if (!step.dom) continue;
      const kinds = inputs.map((input) => input.kind);
      const count = (list, one) => list.filter((x) => x === one).length;
      assert.equal(count(calls, 'get_city_panel'), step.city ? 1 : 0, `${what}: the city`);
      assert.equal(count(calls, 'advance_turn'), step.turn ? 1 : 0, `${what}: the turn`);
      assert.equal(count(kinds, 'restoreFocus'), step.closes ? 1 : 0, `${what}: the panel`);
      assert.equal(frame() !== null, open && !step.closes, what);
      // `main` asks the map to drop the selection only for an Escape that no panel took.
      const asks = step.follows?.some((input) => input.key === 'Escape') ? 1 : 0;
      assert.equal(inputs.filter((input) => input.key === 'Escape').length, asks, `${what}: the selection`);
      if (step.drops) assert.equal(asks, 1, what);
      for (const key of Object.keys(seen)) if (step[key]) seen[key] += 1;
    }
  }
  assert.ok(seen.closes >= 10 && seen.city >= 100 && seen.turn >= 4 && seen.drops >= 4, JSON.stringify(seen));
  if (frame()) press('Escape');
  emit('map3d://battle', false);
  assert.deepEqual(errors, []);
});

test('an answer that comes late opens and changes nothing', async () => {
  // Closed, or replaced by a load, before the city was read.
  for (const [name, change] of [
    ['a click on a city with units', () => clickCity(CITY_WITH_UNITS)],
    ['a load', () => $('[data-action="load-game"]').click()],
  ]) {
    await startGame();
    $('[data-action="save-game"]').click();
    await until('saved', () => !$('[data-action="load-game"]').disabled);
    const answer = holdNext('get_city_panel');
    clickCity(EMPTY_CITY);
    await wait(20);
    const { inputs } = await effect(async () => { change(); await wait(40); answer(); });
    assert.equal(frame(), null, name);
    assert.ok(!inputs.some((i) => /Focus|focusHex|cityPanelShown/.test(i.kind)), name);
    if ($('.civ-cup [data-act="cancel"]')) $('.civ-cup [data-act="cancel"]').click();
  }
  // The engine already has another game, this window still shows the old one.
  await startGame();
  rust.generation += 1;
  await effect(() => clickCity(EMPTY_CITY, rust.generation - 1));
  assert.equal(frame(), null, 'another game in the engine');
  rust.generation -= 1;
  // A click made on the map of an older game.
  assert.deepEqual((await effect(() => clickCity(EMPTY_CITY, rust.generation - 1))).calls, []);
  assert.equal(frame(), null);
});

test('a foreign city or a refusal opens no panel; a lost city closes it', async () => {
  await startGame();
  rust.game.state.cities[0].ownerId = 2;
  const { inputs } = await quietly(() => effect(() => clickCity(EMPTY_CITY)));
  assert.deepEqual([frame(), inputs, pageHidden()], [null, [], false]);
  assert.match(toast(), /Nie można otworzyć panelu miasta/);

  await startAndOpen();
  rust.game.state.cities[0].ownerId = 2;
  rust.game.frame.cities[0].ownerId = 2;
  const lost = await effect(stateChanged);
  assert.deepEqual([frame(), lost.inputs, pageHidden()], [null, RESTORE, false]);
  assert.ok(!lost.calls.includes('get_city_panel'));
  assert.match(toast(), /Miasto nie należy już do ciebie/);
});

// The engine founds one city, so the second one is made here.
test('the arrows and the buttons go to the next city; the last one asked for is shown', async () => {
  const game = structuredClone(EMPTY_CITY.game);
  const [rome] = game.state.cities;
  const ostia = { ...rome, id: 7, name: 'Ostia', isCapital: false, population: 2, position: { x: rome.position.x + 5, y: rome.position.y } };
  game.state.cities.push(ostia);
  game.frame.cities.push({ ...game.frame.cities[0], id: 7, hex: { q: ostia.position.x, r: ostia.position.y } });
  await startGame(game);
  clickCity(EMPTY_CITY);
  await until('panel', frame);
  tabs()[6].click();
  const name = () => $('.civ-v-w3-city-name').textContent;
  const arrow = (key) => emit('map3d://key', { key, code: key, repeat: false });
  for (const [what, go, want] of [
    ['button', () => $('#civ-v-city-next').click(), 'Ostia'],
    ['key', () => press('ArrowLeft'), rome.name],
    ['key in the 3D window', () => arrow('ArrowRight'), 'Ostia'],
  ]) {
    const { calls, inputs } = await effect(go);
    assert.deepEqual([name(), calls], [want, ['get_city_panel']], what);
    assert.deepEqual(inputs.map((i) => i.kind), ['saveFocus', 'focusHex'], what); // a second save keeps the first camera
    assert.ok(tabs()[6].classList.contains('on'), what);
  }
  assert.ok($$('.civ-v-w3-capital-btn').every((b) => b.disabled));
  const first = holdNext('get_city_panel');
  await effect(async () => { press('ArrowRight'); press('ArrowRight'); await wait(40); first(); });
  assert.equal(name(), 'Ostia');
  assert.deepEqual((await effect(() => press('Escape'))).inputs, RESTORE);
});

test('Space switches no army under the panel; a selected unit is dropped; the language changes in place', async () => {
  await startGame();
  rust.game.state.selectedUnitId = 1;
  const { inputs } = await effect(async () => { clickCity(EMPTY_CITY); await until('panel', frame); });
  assert.deepEqual(inputs.filter((i) => i.kind === 'keyDown'), [{ kind: 'keyDown', key: 'Escape' }]);
  assert.deepEqual(await effect(() => press(' ', 'Space')), { calls: [], inputs: [], shown3d: 0 });
  await choose('en');
  for (const tab of tabs().keys()) {
    tabs()[tab].click();
    assert.ok(panelValues(W.document).some(([, text]) => text === 'no data'));
  }
  await choose('pl');
  press('Escape');
  await wait(20);
  assert.equal(frame(), null);
  assert.deepEqual(errors, []);
});

/** Every text of the open panel that the player can read, with the attributes that show or speak it. */
function panelTexts() {
  const texts = [];
  const walk = (node) => {
    if (node.nodeType === 3 && node.data.trim()) texts.push(node.data.trim());
    if (node.nodeType !== 1 || node.tagName === 'STYLE') return;
    for (const name of ['title', 'aria-label']) if (node.getAttribute(name)) texts.push(`${name}: ${node.getAttribute(name)}`);
    node.childNodes.forEach(walk);
  };
  walk(frame());
  return texts;
}

/**
 * Texts that the EN panel may share with the PL panel: names the engine sends (city name `Rzym`, units `Wojownik` and
 * `Zwiadowca`, building `stolarnia`), where the name is the only text (or in the title of a unit, `· 22/22 HP`); the
 * numbers and signs of the panel. `Prod.` is no longer an exception: the EN values of k01a-fundament-prod
 * (`locales/en/ui-city.ftl:11`) and k07b-p2-prod (`locales/en/ui-city2.ftl:559`) are `Production`, so a Polish `Prod.`
 * left in the EN panel is reported like any other Polish text.
 * Any other text that the EN panel shares with the PL panel is a Polish frontend text that was not moved to a key.
 *
 * The engine names are NOT translated by the frontend: they come from the engine data and stay Polish in EN for now.
 * Whether to translate the engine data is an open owner decision (owner decision pending, D5 round 2).
 * Sources: `Rzym` ← rust-port/engine/data/city-names-pools.json:120 (also civs.json:181);
 * `Wojownik` ← rust-port/engine/data/units.json:3; `Zwiadowca` ← units.json:299;
 * `stolarnia` ← rust-port/engine/data/buildings.json:3. The list covers the CITY_WITH_UNITS fixture only; the test
 * below asserts that exactly these names are shared, so a new or vanished engine name makes it fail.
 *
 * SCOPE NOTE (round 4, Final Control item 4): this test measures ONE state of the city, CITY_WITH_UNITS (9 tabs, garrison
 * card open, no buildings with a converter, no production queue). The key `k01b-r-prod` (EN `Output:`, PL `Prod.:`,
 * rendered in k01b-r.ts only next to a converter building) is NOT in that state, so this test does not see it. Other
 * states (buildings, queue) are not measured; a fixture for them is an owner decision (BLOCKER 2 in the run report).
 */
const ENGINE_NAMES = ['Rzym', 'Wojownik', 'Zwiadowca', 'stolarnia'];
const ENGINE_NAME = new RegExp(`^(title: )?(${ENGINE_NAMES.join('|')})( · \\d+\\/\\d+ HP)?$`);
const EN_SHARED_OK = (text) => /^[\d\s‹›×+\-·.:]*$/.test(text);

test('the EN panel repeats no Polish text of the frontend, in every tab (the engine names listed above excepted)', async () => {
  await startGame(CITY_WITH_UNITS.game);
  emit('map3d://city-panel', { kind: 'open', sessionGeneration: rust.generation, cityId: 1 });
  await until('panel', frame);
  const paintTab = (i) => {
    tabs()[i].click();
    if (!$('.civ-v-garrison-detail-close')) $('.civ-v-garrison-label').click();
    assert.ok($('.civ-v-garrison-detail-close'), `tab ${i}`);
  };
  const tabCount = tabs().length;
  assert.equal(tabCount, 9);
  const shared = [];
  const engineNames = new Set();
  try {
    for (let i = 0; i < tabCount; i += 1) {
      paintTab(i);
      const polish = new Set(panelTexts());
      await choose('en');
      paintTab(i);
      for (const text of panelTexts()) {
        if (!polish.has(text)) continue;
        if (ENGINE_NAME.test(text)) engineNames.add(text.replace(/^title: /, '').replace(/ · \d+\/\d+ HP$/, ''));
        else if (!EN_SHARED_OK(text)) shared.push(`tab ${i}: ${text}`);
      }
      await choose('pl');
    }
  } finally {
    await choose('pl');
  }
  assert.deepEqual(shared, []);
  assert.deepEqual([...engineNames].sort(), [...ENGINE_NAMES].sort());
  assert.deepEqual(errors, []);
});

/**
 * Writes the texts of the open city panel per tab, in PL and in EN, to the file named in D5_DUMP_FILE (a JSON with the
 * keys `pl` and `en`, each a list of `{ tab, texts }`). Without the variable the test is skipped. Used to take the
 * measurement in dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/ (command in 22-operator-r4.md).
 * Scope: one state only, the CITY_WITH_UNITS fixture (no buildings, no production queue).
 */
test('dump: the open city panel texts per tab in PL and EN, to D5_DUMP_FILE', { skip: !process.env.D5_DUMP_FILE }, async () => {
  await startGame(CITY_WITH_UNITS.game);
  emit('map3d://city-panel', { kind: 'open', sessionGeneration: rust.generation, cityId: 1 });
  await until('panel', frame);
  const paintTab = (i) => {
    tabs()[i].click();
    if (!$('.civ-v-garrison-detail-close')) $('.civ-v-garrison-label').click();
    assert.ok($('.civ-v-garrison-detail-close'), `tab ${i}`);
  };
  const tabCount = tabs().length;
  const dump = { pl: [], en: [] };
  try {
    for (let i = 0; i < tabCount; i += 1) {
      paintTab(i);
      dump.pl.push({ tab: i, texts: panelTexts() });
    }
    await choose('en');
    for (let i = 0; i < tabCount; i += 1) {
      paintTab(i);
      dump.en.push({ tab: i, texts: panelTexts() });
    }
  } finally {
    await choose('pl');
  }
  writeFileSync(process.env.D5_DUMP_FILE, `${JSON.stringify(dump, null, 1)}\n`);
});

test('a new language changes every text of the open panel at once, in every tab, and back', async () => {
  await startGame(CITY_WITH_UNITS.game);
  emit('map3d://city-panel', { kind: 'open', sessionGeneration: rust.generation, cityId: 1 });
  await until('panel', frame);
  const paintTab = (i) => {
    tabs()[i].click();
    if (!$('.civ-v-garrison-detail-close')) $('.civ-v-garrison-label').click(); // with an open card
    assert.ok($('.civ-v-garrison-detail-close'), `tab ${i}`);
  };
  const tabCount = tabs().length;
  assert.equal(tabCount, 9);
  try {
    for (let i = 0; i < tabCount; i += 1) {
      paintTab(i);
      const polish = panelTexts();
      assert.ok(polish.includes('brak danych'), `tab ${i}`);
      await choose('en');
      const english = panelTexts();
      // The panel painted anew in this language is the measure: nothing old may be left.
      paintTab(i);
      assert.deepEqual(english, panelTexts(), `tab ${i}`);
      assert.ok(english.includes('no data') && !english.includes('brak danych'), `tab ${i}`);
      assert.deepEqual(english.filter((text) => /[ąćęłńóśźż]/i.test(text)), [], `tab ${i}`);
      await choose('pl');
      assert.deepEqual(panelTexts(), polish, `tab ${i}`);
    }
  } finally {
    await choose('pl');
  }
  assert.deepEqual(errors, []);
});

test('the views that harness:i18n calls "imported, not shown" are never called by the panel', async () => {
  await startGame(CITY_WITH_UNITS.game);
  emit('map3d://city-panel', { kind: 'open', sessionGeneration: rust.generation, cityId: 1 });
  await until('panel', frame);
  for (const tab of tabs().keys()) {
    tabs()[tab].click();
    for (const node of $$('.civ-ux-frame *').filter((n) => !n.closest('.civ-v-icon-btn, .civ-v-exit-map-btn'))) {
      node.dispatchEvent(new W.MouseEvent('mouseenter'));
      node.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
    }
    await wait(260); // cards that open after a delay
  }
  const names = [...new Set(NOT_SHOWN.flatMap(({ symbols }) => symbols))];
  // Counted since the start of this file: all tests above played on the panel too.
  assert.deepEqual(names.map((name) => [name, viewCalls.get(name)]), names.map((name) => [name, 0]));
  assert.ok(viewCalls.get(SHOWN_VIEW.symbols[0]) > 0, 'the counter counts');
  assert.deepEqual(errors, []);
});

// R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224: the interface state of the map in the 3D window.
const mapTools = () => $$('.civ-minimap-tools .mini-tool-btn');
const lit = () => mapTools().map((b) => b.classList.contains('on'));
const toggleBorders = () => mapTools()[0].click();
const toggleRoutes = () => mapTools()[1].click();
const states = async (action) => { await effect(action); return rust.mapUi; };
async function openPanel() {
  clickCity(EMPTY_CITY);
  await until('panel', frame);
  await wait(30);
}

test('the buttons at the minimap and the city panel send the state of the map', async () => {
  const game = structuredClone(EMPTY_CITY.game);
  const [rome] = game.state.cities;
  const position = { x: rome.position.x + 5, y: rome.position.y };
  game.state.cities.push({ ...rome, id: 2, name: 'Ostia', isCapital: false, position });
  game.frame.cities.push({ ...game.frame.cities[0], id: 2, hex: { q: position.x, r: position.y } });
  await startGame(game);
  assert.deepEqual(rust.mapUi, [], 'the web values need no message');
  const act = {
    borders: toggleBorders,
    routes: toggleRoutes,
    open: openPanel,
    next: () => emit('map3d://key', { key: 'ArrowRight', code: 'ArrowRight', repeat: false }),
    close: () => press('Escape'),
  };
  for (const [i, step] of MAP_UI.entries()) {
    assert.deepEqual(await states(act[step.do]), [{ ...step.sent, sessionGeneration: rust.generation }], `step ${i}, ${step.do}`);
  }
  assert.deepEqual(await states(stateChanged), [], 'a new state of the game');
  assert.deepEqual(errors, []);
});

test('every way out of the panel gives back the map as it was before it', async () => {
  const { q, r } = EMPTY_CITY.game.cityPanel.hex;
  const ways = [
    ['button', () => $('#civ-v-map-close').click()],
    ['Escape', () => press('Escape')],
    ['the map', () => clickHex(q, r)],
    ['the choice "city or unit?"', () => clickCity(CITY_WITH_UNITS)],
    ['the error screen', async () => {
      rust.refuse = 'create_session';
      void globalThis.__flowConfig.onStart({ civId: 'rzymianie' });
      await until('error screen', () => $('#app > .civ-newgame-error'));
      rust.refuse = null;
      errors.length = 0;
    }],
  ];
  for (const [name, close] of ways) {
    await startGame();
    toggleBorders();
    await openPanel();
    const sent = await states(close);
    assert.equal(sent.length, 1, name);
    assert.deepEqual([sent[0].borders, sent[0].tradeRoutes, sent[0].cityPanel], [false, true, null], name);
    assert.equal(sent[0].sessionGeneration, rust.generation, `${name}: the game in the 3D window`);
  }
  globalThis.__flowConfig = null;
  $$('button').find((b) => b.textContent === 'Wróć do kreatora').click(); // i18n-allow: button label as the Polish UI shows it
  await until('wizard', () => globalThis.__flowConfig);
});

test('a new game and a loaded one start with everything on', async () => {
  const load = async () => {
    $('[data-action="save-game"]').click();
    await until('saved', () => !$('[data-action="load-game"]').disabled);
    const old = $('#app > section');
    $('[data-action="load-game"]').click();
    await until('loaded', () => $('#app > section') !== old);
  };
  for (const again of [() => startGame(), load]) {
    await startGame();
    toggleBorders();
    toggleRoutes();
    await openPanel();
    await effect(again);
    assert.deepEqual(lit(), [true, true]);
    const [sent] = await states(toggleRoutes);
    assert.deepEqual([sent.borders, sent.tradeRoutes, sent.cityPanel, sent.sessionGeneration], [true, false, null, rust.generation]);
  }
});

test('a battle that ends closes the panel on the map too; another game under its end screen starts with everything on', async () => {
  for (const load of [false, true]) {
    await startGame();
    if (load) {
      $('[data-action="save-game"]').click();
      await until('saved', () => !$('[data-action="load-game"]').disabled);
    }
    toggleBorders();
    toggleRoutes();
    await openPanel();
    const end = { ...SIEGE_END.end, sessionGeneration: rust.generation };
    const [closed, ...more] = await states(() => emit('map3d://siege-end', { kind: 'open', end }));
    assert.deepEqual([closed.borders, closed.tradeRoutes, closed.cityPanel, more], [false, false, null, []]);
    assert.ok($('[data-battle-end-screen]'));
    const old = $('#app > section');
    const sent = await states(async () => {
      if (!load) return startGame();
      $('[data-action="load-game"]').click();
      return until('loaded', () => $('#app > section') !== old);
    });
    assert.deepEqual(sent, [], 'the 3D window starts with the same values');
    assert.equal($('[data-battle-end-screen]'), null);
    assert.deepEqual(lit(), [true, true]);
    const [next] = await states(toggleRoutes);
    assert.deepEqual([next.borders, next.tradeRoutes, next.sessionGeneration], [true, false, rust.generation]);
  }
  assert.deepEqual(errors, []);
});

// Web: only the trade routes mark the minimap as changed (`:15414`); the borders wait for its next drawing.
test('the buttons light up as in the web, in both languages', async () => {
  await startGame();
  assert.deepEqual(lit(), [true, true]);
  toggleRoutes();
  assert.deepEqual(lit(), [true, false]);
  toggleBorders();
  assert.deepEqual(lit(), [true, false], 'the borders are off, their button waits');
  await effect(stateChanged);
  assert.deepEqual(lit(), [false, false], 'a new state draws the minimap');
  toggleBorders();
  toggleRoutes();
  assert.deepEqual(lit(), [true, true]);
  const titles = () => mapTools().map((b) => b.title);
  assert.deepEqual(titles(), ['Zasięg państwa (klik)', 'Pokaż trasy handlowe (klik)']); // i18n-allow: expected Polish UI tooltips
  await choose('en');
  assert.deepEqual(titles(), ['State range (click)', 'Show trade routes (click)']);
  await choose('pl');
  assert.deepEqual(titles(), ['Zasięg państwa (klik)', 'Pokaż trasy handlowe (klik)']); // i18n-allow: expected Polish UI tooltips
});

test('without a working 3D window there are no buttons for its layers', async () => {
  await startGame();
  const shown = () => $('.civ-minimap-tools').style.display !== 'none';
  assert.ok(shown());
  for (const available of [false, true]) {
    rust.available = available;
    emit('map-view://changed', '2d');
    await wait(30);
    assert.equal(shown(), available);
  }
});
