// R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224: a click on a foreign city with a wall in the 3D window opens "besiege or
// storm?" in `main`, and its button starts the battle. The real main.ts runs in jsdom; only the wizard and Rust are
// fake. The event, the command and the refusals come from testdata/city-attack.json: `gpu3d/siege_tests.rs` gets the
// event from a click in the real window, gives the command to the real engine and compares its refusals.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';
import { translator } from '../i18n/testTranslator.mjs';
import { NOBODY_KNOWN } from '../diploList.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'city-attack-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const read = (path) => readFileSync(join(root, path), 'utf8');
const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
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

const testdata = (name) => JSON.parse(read(`../src/gpu3d/testdata/${name}`));
const FIXTURE = testdata('city-attack.json');
const KEYS = testdata('map-keys.json');
const frameFixture = JSON.parse(read('src/rendering/fixtures/render-session-full.json'));
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};
const IN_3D = { available: true, stored: '3d', view: '3d' };
const IN_2D = { available: true, stored: '2d', view: '2d' };
const NO_3D = { available: false, stored: '3d', view: '2d' };

/** Fake Rust. `log` = what `main` asked for that can start, end or show a battle, and the ends of turns. */
const rust = {
  generation: 0, turn: 1, view: IN_3D, focused: null, refusal: null, log: [], reads: 0, hold: {}, listeners: new Map(),
};
const state = () => ({
  sessionId: `s-${rust.generation}`,
  turn: rust.turn,
  map: { width: frameFixture.map.width, height: frameFixture.map.height, tileCount: 1 },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
  selectedUnitId: 7001,
  units: [{ id: 7001, ownerId: 1, position: { x: 5, y: 3 }, movement: 1, movementMax: 1 }],
  cities: [{ id: 1, ownerId: 1, name: 'Rzym', position: { x: 1, y: 1 } }],
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Rzym', aiOwners: [] },
});
const rendered = (sessionGeneration) => {
  const copy = structuredClone(frameFixture);
  Object.assign(copy.frame, {
    turn: rust.turn, viewer: { ownerId: 1, fogActive: true }, owners: [{ ownerId: 1, color: 0x3b7dd8 }], units: [], cities: [],
  });
  return { ...copy, sessionGeneration };
};
async function engineCommand({ requestId, contractVersion, command }) {
  const { kind } = command;
  const extra = {};
  if (kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (kind === 'create_session' || kind === 'load_game') Object.assign(rust, { generation: rust.generation + 1, turn: 1 });
  else if (kind === 'save_game') extra.saveGame = '{"save":1}';
  else if (kind === 'advance_turn') { rust.turn += 1; rust.log.push(kind); }
  else if (kind === 'start_siege_storm') {
    rust.log.push(command);
    if (rust.refusal) throw rust.refusal; // Tauri rejects with the plain object
    if (rust.noBattle) extra.siegeBattle = { cityId: command.city_id, phase: 'applied', actions: [], noBattleCapture: { consumedMachines: [], capture: { captured: true, oldOwnerId: 101, newOwnerId: 1 } } };
  } else if (kind === 'abort_siege_battle') rust.log.push(kind);
  else if (kind === 'get_state') rust.reads += 1;
  else if (kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
  else assert.equal(kind, 'clear_selection');
  const response = { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
  await rust.hold[kind];
  if (rust.failing === kind) throw new Error(`no ${kind}`);
  return response;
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
      if (command === 'get_map_view') {
        const { view } = rust;
        await rust.hold[command];
        if (view === null) throw new Error('no settings folder');
        return view;
      }
      if (command === 'focus_map3d') {
        rust.log.push('focus');
        if (rust.focused === 'error') throw new Error('window');
        return rust.focused ?? rust.view;
      }
      if (command === 'gpu3d_input') {
        if (args.input.kind.startsWith('city')) rust.log.push(args.input);
        return null;
      }
      if (command === 'render_session') {
        if (args.sessionGeneration !== rust.generation) throw new Error('stale');
        return rendered(args.sessionGeneration);
      }
      assert.equal(command, 'engine_command');
      return engineCommand(args.request);
    },
  },
};
const emit = (name, payload) => { for (const handler of rust.listeners.get(name) ?? []) handler({ payload: structuredClone(payload) }); };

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
/** What `action` did, after everything it started has settled. */
async function effect(action) {
  rust.log = [];
  await action();
  await wait(40);
  return rust.log;
}
function holdAnswer(command) {
  let release;
  rust.hold[command] = new Promise((done) => { release = done; });
  return () => { delete rust.hold[command]; release(); };
}
const choice = () => $('.civ-cac');
const button = (act) => $(`.civ-cac [data-act="${act}"]`);
const toast = () => { const el = W.document.getElementById('civ-hint-toast'); return el && el.style.display !== 'none' ? el.textContent : null; };
const press = (key, code = key) => (W.document.activeElement ?? W.document.body).dispatchEvent(
  new W.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }),
);
/** The same key pressed in the 3D window; Rust passes it on as in testdata/map-keys.json. */
const pressInMap = (key) => {
  const step = KEYS.find((s) => s.event?.key === key);
  assert.ok(step, key);
  emit('map3d://key', step.event);
};
const click = (generation = rust.generation) => emit('map3d://city-attack', { ...FIXTURE.event, sessionGeneration: generation });
const STARTED = [FIXTURE.command, 'focus'];
async function startGame() {
  Object.assign(rust, { view: IN_3D, focused: null, refusal: null, failing: null, hold: {}, noBattle: false });
  const before = $('#app > section');
  void globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('session view', () => $('#app > section') !== before && $('.civ-minimap-hud'));
  assert.equal(choice(), null, 'a new game closes the choice of the last one');
  const old = W.document.getElementById('civ-hint-toast');
  if (old) old.style.display = 'none';
}
async function ask() {
  await startGame();
  assert.deepEqual(await effect(click), [FIXTURE.shown]);
  assert.ok(choice());
}

test('start: a click before a game opens nothing', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  const newGame = () => [...W.document.querySelectorAll('button')].find((b) => b.textContent === 'Nowa gra');
  await until('start screen', () => newGame() && rust.listeners.has('map3d://city-attack'));
  assert.deepEqual(await effect(() => click(0)), []);
  assert.equal(choice(), null);
  newGame().click();
  await until('wizard', () => globalThis.__flowConfig);
});

test('the click opens the choice of the web with the values of the engine and sends no order', async () => {
  await ask();
  const text = choice().textContent.replace(/\s+/g, ' ').trim();
  assert.match(text, /^Atak na miasto Atakujesz: Twierdza Mur miejski\s?Garnizon\s?Ludność 3 Atakujesz jednostką Wojownik /);
  emit('map3d://city-attack', { ...FIXTURE.event, sessionGeneration: rust.generation, garrison: null });
  await wait(10);
  assert.equal(W.document.querySelectorAll('.civ-cac').length, 1, 'the later click replaces the choice');
  assert.match(choice().textContent, /Pusty garnizon/);
});

const ways = {
  'the button': () => button('storm').click(),
  'the key 2': () => press('2', 'Digit2'),
  'the key 2 of the 3D window': () => pressInMap('2'),
};
for (const [name, storm] of Object.entries(ways)) {
  test(`${name} sends the command of the fixture once and gives the focus to the 3D window`, async () => {
    await ask();
    assert.deepEqual(await effect(storm), STARTED);
    assert.deepEqual([choice(), toast()], [null, null]);
    rust.reads = 0;
    emit('map3d://state-changed', { sessionGeneration: rust.generation });
    await wait(40);
    assert.equal(rust.reads, 1, 'one refresh after the battle');
  });
}

test('double click, Enter and 2 at once, another click on the city: one command', async () => {
  await ask();
  const storm = button('storm');
  const log = await effect(() => {
    storm.click();
    storm.click();
    press('2', 'Digit2');
    press('Enter');
    click();
    pressInMap('2');
  });
  assert.deepEqual(log, STARTED);
  assert.equal(choice(), null);
});

test('Besiege is off and says why; the key 1 of both windows does nothing', async () => {
  await ask();
  const siege = button('siege');
  assert.equal(siege.disabled, true);
  assert.match(siege.textContent, /OBLEGAJ\s*Niedostępne: oblężenia jeszcze nie ma/);
  assert.doesNotMatch($('.civ-cac-keys').textContent, /Oblegaj/);
  assert.match($('.civ-cac-keys').textContent, /^2 = Szturm · Esc = Wycofaj$/);
  assert.deepEqual(await effect(() => { siege.click(); press('1', 'Digit1'); pressInMap('1'); }), []);
  assert.ok(choice());
  assert.deepEqual(await effect(() => button('storm').click()), STARTED, 'the choice still works');
});

const cancels = {
  Withdraw: () => button('cancel').click(),
  Escape: () => press('Escape'),
  'Escape of the 3D window': () => pressInMap('Escape'),
};
for (const [name, cancel] of Object.entries(cancels)) {
  test(`${name} closes the choice only, without an order; later keys do nothing`, async () => {
    await ask();
    assert.deepEqual(await effect(cancel), ['focus']);
    assert.equal(choice(), null);
    assert.deepEqual(await effect(() => { press('2', 'Digit2'); press('1', 'Digit1'); }), []);
  });
}

test('a click beside the choice and a press on the map leave it open, as in the web', async () => {
  await ask();
  await effect(() => {
    $('#app').click();
    emit('map3d://map-press', { sessionGeneration: rust.generation });
    emit('map3d://state-changed', { sessionGeneration: rust.generation });
  });
  assert.ok(choice());
  assert.equal(W.getComputedStyle($('.civ-cac-overlay')).pointerEvents, 'none');
});

test('without the 3D window no command is sent and the player sees why', async () => {
  // `null`: the state of the window cannot be read.
  for (const view of [NO_3D, IN_2D, null]) {
    await ask();
    rust.view = view;
    assert.deepEqual(await effect(() => button('storm').click()), [], JSON.stringify(view));
    assert.match(toast(), /oknie mapy 3D/);
    assert.equal(choice(), null);
    rust.view = IN_3D;
    assert.deepEqual(await effect(click), [FIXTURE.shown], 'the city can be clicked again');
  }
});

test('the 3D window that goes away right after the start leaves no battle behind', async () => {
  for (const focused of [IN_2D, NO_3D]) {
    await ask();
    rust.focused = focused;
    assert.deepEqual(await effect(() => button('storm').click()), [...STARTED, 'abort_siege_battle']);
    assert.match(toast(), /oknie mapy 3D/);
  }
  await ask();
  rust.focused = 'error'; // the window works, only the focus has failed
  assert.deepEqual(await effect(() => button('storm').click()), STARTED);
  assert.equal(toast(), null);
});

test('every refusal of the engine is explained and nothing stays open', async () => {
  const said = {
    peace: /sytuacja na mapie się zmieniła/,
    'the unit has moved': /sytuacja na mapie się zmieniła/,
    'the unit has no movement': /sytuacja na mapie się zmieniła/,
    'the unit is gone': /brak miasta lub jednostki atakującej na mapie/,
    'the wall is gone': /^Miasto bez muru — użyj zwykłej potyczki, nie szturmu\.$/,
    'no defenders': /^Twierdza: mur\/palisada nienaruszone — bez machin/,
    "the city is the player's": /sytuacja na mapie się zmieniła/,
  };
  assert.deepEqual(FIXTURE.refusals.map((r) => r.name), Object.keys(said));
  for (const { name, error } of FIXTURE.refusals) {
    await ask();
    rust.refusal = error;
    assert.deepEqual(await effect(() => button('storm').click()), [FIXTURE.command], name);
    assert.match(toast(), said[name], name);
    assert.equal(choice(), null, name);
    rust.refusal = null;
    assert.deepEqual(await effect(click), [FIXTURE.shown], name);
  }
  const others = [
    [{ code: 'engine_rejected', message: 'x', siegeBattle: { code: 'not_human_besieger', unitId: 7001 } }, /tylko oblegający/],
    [{ code: 'engine_rejected', message: 'x', siegeBattle: { code: 'battle_in_progress', cityId: 1 } }, /^Szturm się nie rozpoczął: x$/],
    [{ code: 'internal', message: 'engine lock poisoned' }, /nie rozpoczął: engine lock poisoned/],
    ['no answer', /nie rozpoczął: no answer/],
  ];
  for (const [error, text] of others) {
    await ask();
    rust.refusal = error;
    await effect(() => button('storm').click());
    assert.match(toast(), text);
  }
});

test('a city taken without a battle: the notice of the capture, no 3D check and no abort', async () => {
  await ask();
  rust.noBattle = true;
  assert.deepEqual(await effect(() => button('storm').click()), [FIXTURE.command]);
  rust.noBattle = false;
  assert.equal(choice(), null);
  assert.equal(toast(), null);
  assert.equal($('.civ-ccn-title')?.textContent, 'Miasto zdobyte'); // i18n-allow: the notice title and city name as the Polish UI shows them
  assert.equal($('.civ-ccn-name')?.textContent, 'Twierdza'); // i18n-allow: the notice title and city name as the Polish UI shows them
  $('.civ-ccn [data-close]').click();
  assert.equal($('.civ-ccn'), null);
});

test('another game: the click of the old one opens nothing, the open choice sends nothing', async () => {
  await ask();
  await effect(() => press('Escape'));
  assert.deepEqual(await effect(() => click(rust.generation - 1)), []);
  assert.equal(choice(), null);

  // The engine has another game, `main` does not know yet.
  await effect(click);
  rust.generation += 1;
  assert.deepEqual(await effect(() => button('storm').click()), []);
  assert.match(toast(), /sytuacja na mapie się zmieniła/);
  rust.generation -= 1;

  // A load closes the choice, also one that began before the storm.
  for (const early of [false, true]) {
    await ask();
    $('[data-action="save-game"]').click();
    await until('saved', () => !$('[data-action="load-game"]').disabled);
    const before = rust.generation;
    const log = await effect(() => {
      $('[data-action="load-game"]').click();
      if (early) button('storm').click();
    });
    assert.equal(rust.generation, before + 1);
    assert.deepEqual([log, choice()], [[], null]);
  }
});

test('the state of the engine cannot be read: nothing is sent', async () => {
  await ask();
  rust.failing = 'get_state';
  const { warn } = console;
  console.warn = () => {};
  try {
    assert.deepEqual(await effect(() => button('storm').click()), []);
  } finally { console.warn = warn; }
  assert.match(toast(), /sytuacja na mapie się zmieniła/);
});

test('N leaves the choice open; a storm given while the turn is ending waits for the new turn', async () => {
  await ask();
  assert.deepEqual(await effect(() => press('n', 'KeyN')), ['advance_turn']);
  assert.ok(choice());
  assert.deepEqual(await effect(() => button('storm').click()), STARTED);

  await ask();
  const log = await effect(async () => {
    const finish = holdAnswer('advance_turn');
    press('n', 'KeyN');
    await wait(20);
    button('storm').click();
    await wait(20);
    assert.deepEqual(rust.log, ['advance_turn'], 'the turn is still ending');
    finish();
  });
  assert.deepEqual(log, ['advance_turn', ...STARTED]);

  // The turn begins to end while the state is being read.
  await ask();
  const later = await effect(async () => {
    const read3d = holdAnswer('get_map_view');
    button('storm').click();
    await wait(10);
    press('n', 'KeyN');
    const finish = holdAnswer('advance_turn');
    read3d();
    await wait(20);
    assert.ok(!rust.log.includes(FIXTURE.command));
    finish();
  });
  assert.deepEqual(later, ['advance_turn', ...STARTED]);
});

test('the choice "city or unit?" closes this one, so that 2 starts no storm', async () => {
  await ask();
  const { pick } = testdata('city-pick.json').open;
  await effect(() => emit('map3d://city-pick', { kind: 'open', pick: { ...pick, sessionGeneration: rust.generation } }));
  assert.equal(choice(), null);
  assert.ok($('.civ-cup'));
  const log = await effect(() => press('Escape'));
  assert.ok(!log.some((l) => l.kind === 'start_siege_storm'));
});

test('own texts have the same keys and variables in both languages', () => {
  const shape = (lang) => read(`../../locales/${lang}/city-attack.ftl`).split('\n').filter((l) => /^[a-z]/.test(l))
    .map((l) => [l.split(' = ')[0], ...l.match(/\$\w+/g) ?? []]);
  assert.deepEqual(shape('pl'), shape('en'));
  assert.equal(shape('pl').length, 9);
});

// The storm texts as they stood at base 35f34c28a, before the move to locales/: [args, PL, EN].
const STORM_TEXTS = {
  'storm-wall-intact': [{ city: 'Ur' }, 'Ur: mur/palisada nienaruszone \u2014 bez machin obl\u0119\u017cniczych miasta nie zdob\u0119dziesz (brama lub mur musz\u0105 run\u0105\u0107).', 'Ur: the wall or palisade is intact \u2014 without siege engines you cannot take the city (the gate or the wall has to fall).'],
  'storm-no-defenders': [{ city: 'Ur' }, 'Ur: miasto nie ma obro\u0144c\u00f3w, a zdobycie go tym szturmem nie jest mo\u017cliwe.', 'Ur: the city has no defenders, but this storm cannot take it.'], // i18n-allow: Polish storm text as the locale file holds it
  'storm-target-gone': [{}, 'Szturm: brak miasta lub jednostki atakuj\u0105cej na mapie.', 'Storm: the city or the attacking unit is no longer on the map.'],
  'storm-no-wall': [{}, 'Miasto bez muru \u2014 u\u017cyj zwyk\u0142ej potyczki, nie szturmu.', 'The city has no wall \u2014 fight an ordinary skirmish, not a storm.'],
  'storm-only-besieger': [{}, 'Szturm mo\u017ce rozpocz\u0105\u0107 tylko oblegaj\u0105cy. To obl\u0119\u017cenie wroga \u2014 bro\u0144 miasta (OBLEGAJ / Kontynuuj tur\u0119).', 'Only the besieger can start a storm. This is an enemy siege \u2014 defend the city (BESIEGE / Continue the turn).'],
  'storm-outdated': [{ city: 'Ur' }, 'Ur: sytuacja na mapie si\u0119 zmieni\u0142a, szturm nie jest ju\u017c mo\u017cliwy. Kliknij miasto ponownie.', 'Ur: the situation on the map has changed and the storm is no longer possible. Click the city again.'],
  'storm-needs-3d': [{}, 'Szturm toczy si\u0119 w oknie mapy 3D, a to okno jest teraz niedost\u0119pne. W\u0142\u0105cz widok 3D i kliknij miasto ponownie.', 'The storm is fought in the 3D map window, which is not available now. Switch to the 3D view and click the city again.'],
  'storm-failed': [{ message: 'boom {x}' }, 'Szturm si\u0119 nie rozpocz\u0105\u0142: boom {x}', 'The storm did not start: boom {x}'],
  'storm-siege-off': [{}, 'Niedost\u0119pne: obl\u0119\u017cenia jeszcze nie ma w tej wersji gry', 'Not available: there is no siege in this version of the game yet'],
};

test('the storm texts read through t are the same as before the move to locales/, in both languages', () => {
  for (const [lang, index] of [['pl', 1], ['en', 2]]) {
    const tr = translator(lang);
    for (const [key, texts] of Object.entries(STORM_TEXTS)) assert.equal(tr(key, texts[0]), texts[index], `${lang} ${key}`);
  }
});
