// R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224: the diplomacy list in the real main.ts. main.ts is bundled and run in
// jsdom; only the wizard and the Rust side are fake. The answers to `get_diplo_list` come from the real engine
// (diploList.fixture.mjs). Web lines: gra/src/main.ts @07d2fbd72.
import { staticCatalogFixture } from './controller/staticCatalogFixture.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';
import { EMPTY_CITY, UI_PARAMS } from './cityPanel.fixture.mjs';
import { DIPLO_STEPS, diploStep } from './diploList.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-diplo-list-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));

const W = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement', 'getComputedStyle']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => {} });
/** Which window has the focus of the system. */
let focused = true;
W.document.hasFocus = () => focused;

const testdata = (name) => JSON.parse(readFileSync(join(root, `../src/gpu3d/testdata/${name}.json`), 'utf8'));
const NOBODY = DIPLO_STEPS[0].name;
const KNOWN = DIPLO_STEPS[1].name;
const MORE = DIPLO_STEPS[2].name;
const ATHENS = [57, 54];
const CUSCO = [41, 34];

const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: UI_PARAMS,
  constants: {
    newGameDefaultPlayerCivId: 'rzymianie', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};
const COLS = 140;
const ROWS = 70;
/** `step` = the answer of the engine now, `found` = hexes that the player has explored. */
const rust = { generation: 0, turn: 1, step: diploStep(NOBODY), found: [ATHENS], calls: [], inputs: [], refuse: null, hold: {}, listeners: new Map() };
const HOME = { q: 126, r: 63 };
const state = () => ({
  sessionId: `s-${rust.generation}`, turn: rust.turn, map: { width: COLS, height: ROWS, tileCount: COLS * ROWS },
  params: { civId: 'rzymianie', civName: 'Rzymianie', unsupportedFeatures: [] }, selectedUnitId: null,
  units: [{ id: 1, ownerId: 1, position: { x: HOME.q, y: HOME.r }, movement: 2, movementMax: 2 }],
  cities: rust.step.cities,
  startPlan: { playerStartHex: { x: HOME.q, y: HOME.r }, playerStartCityName: 'Rzym', aiOwners: [] },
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
    fog: { state: hexes.map(({ coord: { q, r } }) => (rust.found.some(([x, y]) => x === q && y === r) ? 1 : 0)) },
    hexState: [],
    owners: [{ ownerId: 1, color: 0x3b7dd8 }],
    units: [{ id: 1, ownerId: 1, typeId: 'Wojownik', hex: HOME, ruchMax: 2, ruchLeft: 2, hp: 10, hpMax: 10, inGarnizon: false, isGeneral: false }],
    cities: rust.step.cities.map((c) => ({ id: c.id, ownerId: c.ownerId, hex: { q: c.position.x, r: c.position.y }, population: 1 })),
  },
});
function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  if (command.kind === rust.refuse) throw new Error(`refused ${command.kind}`);
  if (command.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (command.kind === 'get_static_catalog') extra.staticCatalog = staticCatalogFixture();
  else if (command.kind === 'create_session' || command.kind === 'load_game') Object.assign(rust, { generation: rust.generation + 1, turn: 1 });
  else if (command.kind === 'save_game') extra.saveGame = '{"save":1}';
  else if (command.kind === 'advance_turn') rust.turn += 1;
  else if (command.kind === 'get_diplo_list') {
    assert.deepEqual(command, { kind: 'get_diplo_list' });
    extra.diploList = structuredClone(rust.step.diploList);
  } else if (command.kind === 'get_city_panel') extra.cityPanel = EMPTY_CITY.game.cityPanel;
  else assert.ok(['get_state', 'clear_selection', 'select_unit'].includes(command.kind), command.kind);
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
      if (command === 'set_language_setting') return args.language;
      if (command === 'get_map_view' || command === 'focus_map3d') return { available: true, stored: '3d', view: '3d' };
      if (command === 'gpu3d_input') { rust.inputs.push(structuredClone(args.input)); return null; }
      const kind = command === 'render_session' ? command : args.request.command.kind;
      rust.calls.push(kind);
      const answer = command === 'render_session' ? rendered(args.sessionGeneration) : engineCommand(args.request);
      await rust.hold[kind]?.shift();
      return answer;
    },
  },
};
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts'), join(root, 'src/ui/diploUiSkin.ts')], out, {
  language: null,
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
/** What `action` did, after everything it started has settled. */
async function effect(action) {
  Object.assign(rust, { calls: [], inputs: [] });
  await action();
  await wait(40);
  return { calls: rust.calls, inputs: rust.inputs };
}
const quietly = async (action) => {
  const { warn } = console;
  console.warn = () => {};
  try { return await action(); } finally { console.warn = warn; }
};
const press = (key, code = key, target = W.document.activeElement ?? W.document.body) => target.dispatchEvent(
  new W.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }),
);
const list = () => $('.civ-diplo-list-hud.open');
const armies = () => $('.civ-army-list-hud.open');
const medallion = (act = 'diplo') => $(`.civ-map-toolbar [data-act="${act}"]`);
const rows = () => $$('.civ-diplo-list-hud.open .dl-item');
const nameIn = (row) => row.querySelector('.dl-name').textContent;
const row = (name) => rows().find((r) => nameIn(r) === name);
const toast = () => {
  const el = W.document.getElementById('civ-hint-toast');
  return el && el.style.display !== 'none' ? el.textContent : '';
};
const clearToast = () => W.document.getElementById('civ-hint-toast')?.remove();
const session = () => ({ sessionGeneration: rust.generation });
const stateChanged = () => emit('map3d://state-changed', session());
const setStep = (name) => { rust.step = diploStep(name); };
async function rebuilt(action) {
  const before = $('#app > section');
  action();
  await until('new view', () => $('#app > section') !== before && $('.civ-map-toolbar'));
  await wait(30);
}
const newGame = () => rebuilt(() => { void globalThis.__flowConfig.onStart({ civId: 'rzymianie' }); });
/** A game in the state of the fixture with the list closed. */
async function start(name) {
  setStep(name);
  rust.found = [ATHENS];
  focused = true;
  await newGame();
  clearToast();
}
async function open() {
  medallion().click();
  await until('diplomacy list', list);
  await wait(20);
}
const NOT_FOR_THE_PLAYER = /[Ss]ilnik|DTO|[Rr]ozkaz|[Ee]ngine|undefined|NaN|null|GAP_|dlist-|dlhd-/;

test('start: before a game nothing is mounted or read', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  const button = () => $$('button').find((b) => b.textContent === 'Nowa gra');
  await until('start screen', button);
  assert.ok(!rust.calls.includes('get_diplo_list'));
  assert.equal(medallion(), null);
  button().click();
  await until('wizard', () => globalThis.__flowConfig);
});

test('the medallion: web place and tooltip, next to the army; the list of a player who knows nobody', async () => {
  await start(NOBODY);
  assert.deepEqual($$('.civ-map-toolbar .tb').filter((b) => b.style.visibility !== 'hidden').map((b) => [b.dataset.act, b.title]),
    [['cities', 'Miasto — lista i produkcja'], ['diplo', 'Dyplomacja'], ['army', 'Wojsko']]);
  assert.equal(medallion().querySelector('.badge'), null);
  const { calls } = await effect(open);
  assert.deepEqual(calls, ['clear_selection', 'get_diplo_list']);
  assert.ok(medallion().classList.contains('on'));
  assert.match(list().textContent, /^DyplomacjaTHE GAME.*Nie spotkałeś jeszcze obcej cywilizacji/);
  assert.equal(rows().length, 0);
  await effect(() => medallion().click());
  assert.equal(list(), null);
  assert.ok(!medallion().classList.contains('on'));
});

test('the rows show the answer of the engine: web order, lines, treaties, wars; no field with a gap', async () => {
  await start(KNOWN);
  assert.equal(medallion().querySelector('.badge').textContent, '1', 'wars: web getWarBadge');
  assert.ok(medallion().classList.contains('at-war'));
  await open();
  const lines = rows().map((r) => [...r.querySelectorAll('.dl-body > *, .dl-rel-row')]
    .filter((n) => !n.matches('.dl-rel-rows')).map((n) => n.textContent.replace(/\s+/g, ' ').trim()));
  assert.deepEqual(lines, [
    ['Chińczycy', 'Neutralny', 'Obywatele: 0 · Armia: 0', 'Zaufanie: 22 · Relacja: Neutralny', 'Wojny: Grecy', 'Sojusze: brak', 'Handel: Inkowie'],
    ['Grecy', 'Wojna', 'Obywatele: 7 · Armia: 3', 'Zaufanie: 12 · Relacja: Wojna',
      'Wojny: Ty, Grecy · miasto-państwo, Inkowie +2', 'Sojusze: brak', 'Handel: brak'],
    ['Inkowie', 'PrzyjaznyPakt nieagresji', 'Obywatele: 4 · Armia: 0', 'Zaufanie: 45 · Relacja: Przyjazny', 'Wojny: Grecy', 'Sojusze: brak', 'Handel: Chińczycy'],
    ['Zulusi', 'Neutralny', 'Obywatele: 0 · Armia: 0', 'Zaufanie: 5 · Relacja: Neutralny', 'Wojny: Grecy', 'Sojusze: brak', 'Handel: brak'],
    ['Grecy · miasto-państwo', 'SojuszSojusz wojskowyTraktat handlowy', 'Obywatele: 0 · Armia: 0', 'Zaufanie: 90 · Relacja: Sojusz',
      'Wojny: Grecy', 'Sojusze: Ty', 'Handel: Ty'],
    ['Grecy · miasto-państwo', 'Neutralny', 'Obywatele: 0 · Armia: 0', 'Zaufanie: 17 · Relacja: Neutralny', 'Wojny: brak', 'Sojusze: brak', 'Handel: brak'],
  ]);
  assert.doesNotMatch(list().textContent, /respekt|Rekruci|Twoje państwo|Epoka/i, 'fields with a gap are left out');
  assert.doesNotMatch(list().outerHTML.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, ''), NOT_FOR_THE_PLAYER);
  assert.ok(row('Grecy').classList.contains('dl-war'));
  assert.ok(row('Inkowie').querySelector('.dl-name').style.color, 'colour of the civilization');
});

test('a row gives no order and says why; the list stays', async () => {
  await start(KNOWN);
  await open();
  const inkowie = row('Inkowie');
  const text = 'Inkowie — audiencja nie jest jeszcze dostępna w tej wersji gry.';
  assert.deepEqual([inkowie.title, inkowie.style.cursor], [text, 'default']);
  assert.match(list().querySelector('.dl-hint').textContent, /^Audiencja nie jest jeszcze dostępna/);
  for (const go of [() => inkowie.click(), () => { inkowie.focus(); press('Enter'); }, () => { inkowie.focus(); press(' ', 'Space'); }]) {
    clearToast();
    assert.deepEqual(await effect(go), { calls: [], inputs: [] });
    assert.equal(toast(), text);
    assert.ok(list());
  }
});

test('the crosshair moves the camera to a capital that the player has found', async () => {
  const locate = async (name) => {
    clearToast();
    await open();
    const got = await effect(() => row(name).querySelector('.dip-capital-locate').click());
    assert.deepEqual(got.calls, [], name);
    assert.equal(list(), null, `${name}: the list closes, as in the web`);
    return [got.inputs, toast()];
  };
  await start(KNOWN);
  assert.deepEqual(await locate('Grecy'), [[{ kind: 'focusHex', q: 57, r: 54 }], 'Stolica: Ateny'], 'the capital, not the other city');
  assert.deepEqual(await locate('Inkowie'), [[], 'Nie znasz jeszcze położenia stolicy tego państwa — zbadaj mapę.']);
  assert.deepEqual(await locate('Zulusi'), [[], 'Brak stolicy na mapie — to państwo nie ma jeszcze miasta-stolicy.']);
  rust.found = [ATHENS, CUSCO]; // a scout has come there
  await effect(stateChanged);
  assert.deepEqual(await locate('Inkowie'), [[{ kind: 'focusHex', q: 41, r: 34 }], 'Stolica: Cusco']);
});

test('no designated capital: the crosshair takes the oldest city, as the web and the engine do', async () => {
  await start(KNOWN);
  const locate = async (cities) => {
    rust.step.cities = cities;
    await effect(stateChanged);
    clearToast();
    await open();
    const { inputs } = await effect(() => row('Grecy').querySelector('.dip-capital-locate').click());
    return [inputs, toast()];
  };
  const [rome, athens, ephesus] = rust.step.cities;
  const plain = (city) => ({ ...city, isCapital: false });
  const toAthens = [[{ kind: 'focusHex', q: 57, r: 54 }], 'Stolica: Ateny'];
  assert.deepEqual(await locate([rome, plain(athens), ephesus]), toAthens);
  assert.deepEqual(await locate([ephesus, plain(athens), rome]), toAthens, 'the lowest id, not the first in the answer');
  rust.found = [[59, 54]];
  assert.deepEqual(await locate([rome, plain(athens), { ...ephesus, isCapital: true }]),
    [[{ kind: 'focusHex', q: 59, r: 54 }], 'Stolica: Efez'], 'a designated capital goes before an older city');
  assert.deepEqual(await locate([rome, plain(athens), ephesus]),
    [[], 'Nie znasz jeszcze położenia stolicy tego państwa — zbadaj mapę.'], 'the oldest city is not found yet');
  assert.deepEqual(await locate([rome]), [[], 'Brak stolicy na mapie — to państwo nie ma jeszcze miasta-stolicy.']);
});

test('the list follows the engine: one read, scroll and focus stay, a new state comes', async () => {
  await start(KNOWN);
  await open();
  const panel = list();
  panel.querySelector('.dl-scroll').scrollTop = 41;
  row('Zulusi').focus();
  const shows = () => {
    assert.equal(list(), panel);
    assert.equal(panel.querySelector('.dl-scroll').scrollTop, 41);
    assert.equal(nameIn(W.document.activeElement), 'Zulusi');
  };
  setStep(MORE);
  assert.deepEqual((await effect(stateChanged)).calls, ['get_state', 'render_session', 'get_diplo_list']);
  shows();
  assert.equal(rows().length, 7);
  assert.match(row('Zulusi · miasto-państwo').textContent, /Neutralny/);
  assert.match(row('Grecy').textContent, /Przyjazny.*Obywatele: 8/);
  assert.equal(medallion().querySelector('.badge').textContent, '2');
  // The end of the turn with N: the other panels are rebuilt, the list stays (web: nothing closes it on that path).
  setStep(KNOWN);
  assert.deepEqual((await effect(() => press('n', 'KeyN', W.document.body))).calls, ['get_state', 'advance_turn', 'render_session', 'get_diplo_list']);
  shows();
  assert.equal(rows().length, 6);
  assert.ok(medallion().classList.contains('on'), 'the medallion of the new view');
  assert.equal(medallion().querySelector('.badge').textContent, '1');
  // Many events: one read of the list after the last one, with the last state.
  const { calls } = await effect(() => { stateChanged(); setStep(MORE); stateChanged(); stateChanged(); });
  assert.equal(calls.filter((c) => c === 'get_diplo_list').length, 1);
  assert.equal(rows().length, 7);
  medallion().click();
  await until('closed', () => !list());
  assert.equal($$('.civ-diplo-list-hud').length, 1);
});

test('it closes and gives way like in the web', async () => {
  await start(KNOWN);
  const pick = testdata('city-pick').open;
  const attack = testdata('city-attack').event;
  const siege = testdata('siege-end');
  const ways = {
    'the cross': () => $('.civ-diplo-list-hud button').click(),
    'Escape here': () => press('Escape', 'Escape', W.document.body),
    'Escape in the 3D window': () => emit('map3d://key', { key: 'Escape', code: 'Escape', repeat: false }),
    'a press outside': () => $('#app').dispatchEvent(new W.Event('pointerdown', { bubbles: true })),
    'a press on the map': () => {
      focused = false;
      W.dispatchEvent(new W.Event('blur'));
      emit('map3d://map-press', session());
    },
    'the medallion': () => medallion().click(),
    'Space, the next army': () => press(' ', 'Space', W.document.body),
    'the city panel': () => emit('map3d://city-panel', { kind: 'open', ...session(), cityId: 1 }),
    '"city or unit?"': () => emit('map3d://city-pick', { ...pick, pick: { ...pick.pick, ...session() } }),
    '"besiege or storm?"': () => emit('map3d://city-attack', { ...attack, ...session() }),
    'the end of a battle': () => {
      const { end } = structuredClone(siege.scenes[0].open);
      emit(siege.event, { kind: 'open', end: { ...end, id: 1, ...session() } });
    },
  };
  const covers = { 'the city panel': '.civ-ux-frame', '"city or unit?"': '.civ-cup', '"besiege or storm?"': '#civ-city-attack-choice', 'the end of a battle': '[data-battle-end-screen]' };
  for (const [name, go] of Object.entries(ways)) {
    focused = true;
    await open();
    const { inputs } = await effect(go);
    assert.equal(list(), null, name);
    if (name.startsWith('Escape')) assert.deepEqual(inputs, [], `${name}: only the list, the selection stays`);
    if (covers[name]) {
      await until(name, () => $(covers[name]));
      if (name !== 'the city panel') await start(KNOWN); // a new game takes the choice away
      else await effect(() => $('#civ-v-map-close').click());
      assert.equal($(covers[name]), null, name);
    } else assert.ok(!medallion().classList.contains('on'), name);
  }
});

test('the army list and the diplomacy list are never open together', async () => {
  await start(KNOWN);
  await open();
  medallion('army').dispatchEvent(new W.Event('pointerdown', { bubbles: true }));
  assert.ok(list(), 'the click on the other medallion changes the lists');
  await effect(() => medallion('army').click());
  assert.deepEqual([list(), armies() !== null], [null, true]);
  await effect(() => medallion().click());
  assert.deepEqual([list() !== null, armies()], [true, null]);
  assert.deepEqual(['army', 'diplo'].map((act) => medallion(act).classList.contains('on')), [false, true]);
});

test('a press on the map while the engine answers: the list does not open', async () => {
  await start(KNOWN);
  const answer = holdNext('get_diplo_list');
  await effect(() => medallion().click());
  focused = false;
  W.dispatchEvent(new W.Event('blur'));
  emit('map3d://map-press', session());
  await effect(answer);
  assert.equal(list(), null);
});

test('a load and a new game close the list; a late answer of the old game is dropped', async () => {
  const button = (text) => $$('button').find((b) => b.textContent === text);
  await start(KNOWN);
  await effect(() => button('Zapisz grę').click());
  for (const [name, next] of [['load', () => button('Wczytaj grę').click()], ['new game', () => { void globalThis.__flowConfig.onStart({ civId: 'rzymianie' }); }]]) {
    setStep(KNOWN);
    focused = true;
    await effect(stateChanged);
    await open();
    const late = holdNext('get_diplo_list');
    await effect(stateChanged); // its answer still speaks of the old game
    const generation = rust.generation;
    setStep(NOBODY);
    await rebuilt(next);
    assert.equal(rust.generation, generation + 1);
    assert.equal(list(), null, name);
    assert.equal(medallion().querySelector('.badge'), null, name);
    const own = holdNext('get_diplo_list'); // the read of the new game, asked after the late answer
    await effect(late);
    assert.equal(medallion().querySelector('.badge'), null, `${name}: after the late answer`);
    await effect(own);
    await open();
    assert.equal(rows().length, 0, `${name}: nobody is known in the new game`);
    await effect(() => medallion().click());
  }
});

test('a new game that did not start: no list on the error screen and in the wizard, the second try has its own list', async () => {
  await start(KNOWN);
  await open();
  const late = holdNext('get_diplo_list');
  await effect(stateChanged); // its answer still speaks of the old game
  const { error } = console;
  console.error = () => {};
  rust.refuse = 'create_session';
  try {
    void globalThis.__flowConfig.onStart({ civId: 'rzymianie' });
    await until('error screen', () => $('#app > .civ-newgame-error'));
  } finally { Object.assign(rust, { refuse: null }); console.error = error; }
  const nothing = (where) => assert.deepEqual([list(), armies(), $('.civ-map-toolbar'), $('.civ-minimap-hud')], [null, null, null, null], where);
  nothing('error screen');
  await effect(late);
  const { calls } = await effect(stateChanged);
  assert.deepEqual(calls, [], 'the old game is not read any more');
  nothing('error screen, after the late answer');

  globalThis.__flowConfig = null;
  $$('button').find((b) => b.textContent === 'Wróć do kreatora').click();
  await until('wizard', () => globalThis.__flowConfig);
  nothing('wizard');
  setStep(MORE);
  await newGame();
  assert.equal(list(), null);
  await open();
  assert.equal(rows().length, diploStep(MORE).diploList.entries.length);
});

test('a language change redraws the open list in place, also the names and the emblems', async () => {
  await start(KNOWN);
  await open();
  const emblems = () => rows().map((r) => r.querySelector('.dip-pennant').outerHTML).sort();
  const before = [list(), emblems()];
  list().querySelector('.dl-scroll').scrollTop = 23;
  const select = $('[data-testid="language-select"]');
  const choose = (language) => { select.value = language; select.dispatchEvent(new W.Event('change')); };
  const { calls } = await effect(() => choose('en'));
  assert.deepEqual(calls, []);
  assert.deepEqual([list(), emblems()], before);
  assert.equal(list().querySelector('.dl-scroll').scrollTop, 23);
  assert.deepEqual(rows().map(nameIn), ['Chinese', 'Greeks', 'Incas', 'Zulu', 'Greeks · city-state', 'Greeks · city-state']);
  assert.match(row('Greeks').textContent, /War.*Citizens: 7 · Army: 3.*Trust: 12 · Relations: War.*Wars: You, Greeks · city-state, Incas \+2/);
  assert.match(row('Incas').textContent, /Non-aggression pact/);
  assert.doesNotMatch(`${list().textContent} ${rows().map((r) => r.title)}`, /[ąćęłńóśźż]|Wojna|Sojusz|Armia/i);
  assert.equal(medallion().title, 'Diplomacy');
  choose('pl');
  assert.equal(rows().length, 6);
  assert.ok(row('Grecy'));
});

test('the icons of all treaties are those of the Polish labels in both languages', async () => {
  await start(KNOWN);
  const kinds = ['pakt_nieagresji', 'sojusz_defensywny', 'sojusz_pelny', 'umowa_wymiany', 'umowa_szlakow', 'wasalizacja',
    'prawo_wojskowe_przemarszu', 'otwarte_granice', 'wspolna_walka_barbarzyncy'];
  rust.step.diploList.entries.find((e) => e.name === 'Inkowie').treatyKinds = kinds;
  await effect(stateChanged);
  await open();
  const chips = (name) => [...row(name).querySelectorAll('.dip-treaty-chip')];
  const icons = (list) => list.map((chip) => chip.querySelector('.dip-treaty-ic').outerHTML);
  const labels = chips('Inkowie').map((chip) => chip.textContent);
  // The rule of the web by the Polish words, straight from the ported panel skin.
  const { treatyChipsHtml } = await import(pathToFileURL(join(out, 'ui/diploUiSkin.js')).href);
  const web = W.document.createElement('div');
  web.innerHTML = treatyChipsHtml(labels);
  const expected = icons([...web.querySelectorAll('.dip-treaty-chip')]);
  assert.equal(expected.length, kinds.length);
  assert.equal(new Set(expected).size, 5);
  assert.deepEqual(icons(chips('Inkowie')), expected);
  const select = $('[data-testid="language-select"]');
  const choose = (language) => { select.value = language; select.dispatchEvent(new W.Event('change')); };
  choose('en');
  assert.equal(chips('Incas')[2].textContent, 'Military alliance');
  assert.deepEqual(icons(chips('Incas')), expected);
  choose('pl');
  assert.deepEqual(icons(chips('Inkowie')), expected);
});

test('a failed read says so and shows no old values', async () => {
  await start(KNOWN);
  await quietly(async () => {
    rust.refuse = 'get_diplo_list';
    await effect(() => medallion().click());
    assert.deepEqual([list(), toast()], [null, 'Nie udało się odczytać listy dyplomacji. Spróbuj ponownie.']);
    rust.refuse = null;
    await open();
    clearToast();
    rust.refuse = 'get_diplo_list';
    await effect(stateChanged);
    assert.deepEqual([list(), toast()], [null, 'Nie udało się odczytać listy dyplomacji. Spróbuj ponownie.']);
    assert.equal(medallion().querySelector('.badge'), null);
    rust.refuse = null;
  });
  await open();
  assert.equal(rows().length, 6);
});
