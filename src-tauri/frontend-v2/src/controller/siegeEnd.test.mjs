// R-CLAUDE-R3D-D2-BITWA-PANELE-20261224: the end screen of a siege battle on the real main.ts, bundled and run in
// jsdom; only the wizard and the Rust side are fake. The events and the answers are those of testdata/siege-end.json,
// which `gpu3d/siege_tests.rs` plays on the real engine and window loop. The look is compared with the web pin.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';
import { NOBODY_KNOWN } from '../diploList.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'siege-end-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const read = (path) => readFileSync(join(root, path), 'utf8');
const FIXTURE = JSON.parse(read('../src/gpu3d/testdata/siege-end.json'));
const scene = (name) => FIXTURE.scenes.find((s) => s.name === name).open;
const CITY_PICK = JSON.parse(read('../src/gpu3d/testdata/city-pick.json'));
const CITY_ATTACK = JSON.parse(read('../src/gpu3d/testdata/city-attack.json'));
const MAP_KEYS = JSON.parse(read('../src/gpu3d/testdata/map-keys.json'));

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

const frameFixture = JSON.parse(read('src/rendering/fixtures/render-session-full.json'));
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};
/** Fake Rust: `open` = the screen the 3D window waits for, `applied` = results it has sent to the engine. */
const rust = { generation: 0, view: '3d', open: 0, applied: 0, answers: [], calls: [], storms: [], hold: null, listeners: new Map() };
const units = [1, 2].map((id) => ({ id, ownerId: 1, position: { x: 1, y: 1 }, movement: 2, movementMax: 3 }));
const state = () => ({
  sessionId: `s-${rust.generation}`,
  turn: 1,
  map: { width: frameFixture.map.width, height: frameFixture.map.height, tileCount: 1 },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
  selectedUnitId: null,
  units,
  cities: [{ id: 1, ownerId: 1, name: 'Rzym', position: { x: 1, y: 1 } }],
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Rzym', aiOwners: [] },
});
const emit = (name, payload) => { for (const handler of rust.listeners.get(name) ?? []) handler({ payload: structuredClone(payload) }); };
/** `siege_end::answer`: only the first answer that closes the open screen counts. */
function windowInput(input) {
  rust.answers.push(input);
  if (input.kind !== 'siegeEndClosed' || input.id !== rust.open) return;
  rust.open = 0;
  rust.applied += 1;
  emit('map3d://state-changed', { sessionGeneration: rust.generation });
}
async function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  rust.calls.push(command.kind);
  if (command.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (command.kind === 'create_session' || command.kind === 'load_game') rust.generation += 1;
  else if (command.kind === 'start_siege_storm') rust.storms.push(command);
  else if (command.kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
  else if (command.kind === 'save_game') extra.saveGame = '{"save":1}';
  const answer = { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
  if (command.kind === 'load_game') await rust.hold;
  return answer;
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
      if (command === 'get_map_view' || command === 'focus_map3d') return { available: true, stored: rust.view, view: rust.view };
      // `boardUp` is the loading board's report for the window order (main.map3dBoard.test.mjs), no input of this screen.
      if (command === 'gpu3d_input' && args.input.kind === 'boardUp') return null;
      if (command === 'gpu3d_input') { windowInput(JSON.parse(JSON.stringify(args.input))); return null; }
      if (command === 'render_session') {
        rust.calls.push(command);
        if (args.sessionGeneration !== rust.generation) throw new Error('stale');
        const copy = structuredClone(frameFixture);
        Object.assign(copy.frame, { viewer: { ownerId: 1, fogActive: true }, owners: [{ ownerId: 1, color: 0x3b7dd8 }], units: [], cities: [] });
        return { ...copy, sessionGeneration: args.sessionGeneration };
      }
      assert.equal(command, 'engine_command');
      return engineCommand(args.request);
    },
  },
};

await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

const $ = (selector) => W.document.querySelector(selector);
const $$ = (selector) => [...W.document.querySelectorAll(selector)];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(what, predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) return;
    await wait(5);
  }
  assert.fail(`timeout: ${what}`);
}
/** What `main` answered and asked during `action`, after everything has settled. */
async function effect(action) {
  Object.assign(rust, { answers: [], calls: [], storms: [] });
  await action();
  await wait(40);
  return { answers: rust.answers, calls: rust.calls };
}
const wrap = () => $('[data-battle-end-screen="wrap"]');
const details = () => $('#battle-end-details');
const button = (text) => $$('[data-battle-end-screen] button, #battle-end-details button').find((b) => b.textContent === text);
const press = (key, code = key) => (W.document.activeElement ?? W.document.body).dispatchEvent(
  new W.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }),
);
/** The end of a storm in the 3D window: the event of the fixture for the session of this test. */
let seq = 0;
function endOf(name, generation = rust.generation, changed = {}) {
  seq += 1;
  rust.open = seq;
  const { end } = structuredClone(scene(name));
  emit(FIXTURE.event, { kind: 'open', end: { ...end, ...changed, id: seq, sessionGeneration: generation } });
}
const say = (what, id = seq) => ({ ...FIXTURE[what], id });
async function startGame() {
  const before = $('#app > section');
  void globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('session view', () => $('#app > section') !== before && $('.civ-minimap-hud'));
  await wait(20);
}
const REFRESH = ['get_state', 'render_session', 'get_diplo_list'];
/** Texts of an element, one per leaf. */
const texts = (el) => {
  const walker = W.document.createTreeWalker(el, 4);
  const found = [];
  while (walker.nextNode()) if (walker.currentNode.data.trim()) found.push(walker.currentNode.data.trim());
  return found;
};
const PLAIN = ['Powrót na mapę', 'Rozegraj ponownie', 'Szczegóły bitwy',
  'Wynik zapisze się na mapę dopiero po „Powrocie". „Rozegraj ponownie" nie jest jeszcze dostępne.'];

test('before a game is on the screen the end is refused, so the 3D window ends the battle itself', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  const newGame = () => $$('button').find((b) => b.textContent === 'Nowa gra');
  await until('start screen', () => newGame() && rust.listeners.has(FIXTURE.event));
  assert.deepEqual((await effect(() => endOf('victory', 1))).answers, [say('refused')]);
  assert.equal(wrap(), null);
  // The page was loaded again under the screen: it knows nothing about it.
  assert.deepEqual((await effect(() => emit(FIXTURE.event, say('ask')))).answers, [say('refused')]);
  newGame().click();
  await until('wizard', () => globalThis.__flowConfig);
  await startGame();
});

test('victory: the values of the engine, the details, one result after "Powrót na mapę"', async () => {
  const { end } = scene('victory');
  assert.deepEqual([end.winner, end.playerSide], ['atakujacy', 'atk']);
  const { answers, calls } = await effect(() => endOf('victory'));
  assert.deepEqual([answers, calls, rust.applied], [[say('shown')], [], 0], 'the result waits');
  const round = (x) => String(Math.round(x));
  const clock = `${String(Math.floor(end.elapsedMs / 60000)).padStart(2, '0')}:${String(Math.floor(end.elapsedMs / 1000) % 60).padStart(2, '0')}`;
  const title = `Tura ${end.roundNo} · ${clock}`;
  const { atk, def } = end.stats;
  assert.deepEqual(texts(wrap()), [
    'Zwycięstwo', title,
    `−${round(atk.hpMax - atk.hp)}`, 'Twoje straty', `−${round(def.hpMax - def.hp)}`, 'Straty wroga', '—', 'Łupy · brak danych',
    ...PLAIN.slice(3), ...PLAIN.slice(0, 3),
  ].sort((a, b) => texts(wrap()).indexOf(a) - texts(wrap()).indexOf(b)));
  const replay = button('Rozegraj ponownie');
  assert.ok(replay.disabled);
  assert.equal(replay.title, 'Powtórzenie bitwy nie jest jeszcze dostępne');
  assert.deepEqual((await effect(() => emit(FIXTURE.event, say('ask')))).answers, [say('shown')]);

  await effect(() => button('Szczegóły bitwy').click());
  assert.equal(wrap().style.visibility, 'hidden');
  const shown = texts(details());
  assert.ok(shown.includes('zwycięstwo Rzymianie'));
  for (const side of [end.atk, end.def]) {
    assert.ok(shown.includes(side.civLabel), side.civLabel);
    for (const u of side.units) {
      const pct = (hp) => Math.round((hp / u.maxHp) * 100);
      assert.ok(shown.includes(u.name));
      assert.ok(shown.some((s) => s.startsWith(`HP ${pct(u.hpBefore)}% → ${pct(u.hpAfter)}%`)), JSON.stringify(u));
    }
  }
  const fell = (fate) => [end.atk, end.def].map((s) => s.units.filter((u) => u.fate === fate).length);
  const heads = ['Zniszczone', 'Rozbite (rout)', 'Ocalałe'].map((h) => shown.filter((s) => s.startsWith(`${h} · `)).map((s) => Number(s.split(' · ')[1])));
  assert.deepEqual(heads, [fell('destroyed'), fell('routed'), fell('survived')]);
  assert.deepEqual(await effect(() => button('Wróć do podsumowania').click()), { answers: [], calls: [] });
  assert.deepEqual([details(), wrap().style.visibility], [null, '']);

  // A double click, and a third press of the button that is already gone.
  const back = button('Powrót na mapę');
  const closed = await effect(() => { back.click(); back.click(); back.click(); });
  assert.deepEqual(closed, { answers: [say('closed')], calls: REFRESH });
  assert.deepEqual([rust.applied, $$('[data-battle-end-screen]').length], [1, 0]);
});

test('defeat and draw', async () => {
  for (const [name, word, result, winner] of [
    ['defeat', 'Porażka', 'zwycięstwo Grecy', 'obronca'], ['draw', 'Remis', 'zwycięstwo Grecy', 'remis'],
  ]) {
    assert.equal(scene(name).end.winner, winner);
    await effect(() => endOf(name));
    assert.equal(texts(wrap())[0], word);
    button('Szczegóły bitwy').click();
    assert.ok(texts(details()).includes(result), name);
    // Back to the map only from the summary; the details go with it.
    button('Wróć do podsumowania').click();
    await effect(() => button('Powrót na mapę').click());
    assert.equal(rust.open, 0);
  }
});

test('the keys of the game wait under the screen', async () => {
  const start = W.document.createElement('button');
  let started = 0;
  start.addEventListener('click', () => { started += 1; });
  W.document.body.append(start);
  start.focus();
  await effect(() => endOf('draw'));
  assert.equal(W.document.activeElement, W.document.body, 'the button of the storm lost the focus');
  const pressed = await effect(() => { for (const [key, code] of [['n', 'KeyN'], ['Escape'], [' ', 'Space'], ['Enter']]) press(key, code); });
  assert.deepEqual([pressed, started], [{ answers: [], calls: [] }, 0]);
  assert.ok(wrap());
  await effect(() => button('Powrót na mapę').click());
  assert.deepEqual((await effect(() => press('n', 'KeyN'))).calls, ['get_state', 'advance_turn', 'render_session', 'get_diplo_list']);
  assert.deepEqual((await effect(() => press('Escape'))).answers, [{ kind: 'keyDown', key: 'Escape' }]);
  start.remove();
});

test('the 3D window ended the battle itself: the screen goes, a late click changes nothing', async () => {
  await effect(() => endOf('victory'));
  button('Szczegóły bitwy').click();
  const back = button('Powrót na mapę');
  const applied = rust.applied;
  assert.deepEqual(await effect(() => { emit(FIXTURE.event, say('close', seq - 1)); }), { answers: [], calls: [] });
  assert.ok(wrap(), 'the end of an older screen');
  assert.deepEqual(await effect(() => { emit(FIXTURE.event, say('close')); back.click(); }), { answers: [], calls: [] });
  assert.deepEqual([wrap(), details(), rust.applied], [null, null, applied]);
});

test('another session takes the screen away without a result', async () => {
  $('[data-action="save-game"]').click();
  await until('saved', () => !$('[data-action="load-game"]').disabled);
  await effect(() => endOf('victory'));
  const back = button('Powrót na mapę');
  let release;
  rust.hold = new Promise((done) => { release = done; });
  const view = $('#app > section');
  const loading = await effect(async () => {
    $('[data-action="load-game"]').click();
    await wait(20);
    release();
    await until('the loaded game', () => $('#app > section') !== view);
    back.click();
  });
  assert.deepEqual([loading.answers, wrap()], [[], null]);

  // An end of the replaced game, and one that comes while a game is being loaded.
  assert.deepEqual((await effect(() => endOf('draw', rust.generation - 1))).answers, [say('refused')]);
  rust.hold = new Promise((done) => { release = done; });
  assert.deepEqual((await effect(() => { $('[data-action="load-game"]').click(); endOf('draw'); })).answers, [say('refused')]);
  assert.equal(wrap(), null);
  const old = $('#app > section');
  release();
  await until('loaded again', () => $('#app > section') !== old);

  await effect(() => endOf('draw'));
  await startGame();
  assert.equal(wrap(), null, 'a new game');
});

test('a screen that cannot be drawn is refused and leaves nothing behind', async () => {
  const { error } = console;
  console.error = () => {};
  const { end } = structuredClone(scene('draw'));
  delete end.stats.def;
  seq += 1;
  const { answers } = await effect(() => emit(FIXTURE.event, { kind: 'open', end: { ...end, id: seq, sessionGeneration: rust.generation } }));
  console.error = error;
  assert.deepEqual([answers, $$('[data-battle-end-screen]').length], [[say('refused')], 0]);
});

test('the choice "city or unit?" works before and after the screen', async () => {
  const ask = () => emit('map3d://city-pick', { ...CITY_PICK.open, pick: { ...CITY_PICK.open.pick, sessionGeneration: rust.generation } });
  for (let i = 0; i < 2; i += 1) {
    assert.deepEqual((await effect(ask)).answers, [CITY_PICK.shown]);
    assert.ok($('.civ-cup'));
    assert.deepEqual((await effect(() => press('Escape'))).answers, [CITY_PICK.closed]);
    await effect(() => endOf('draw'));
    assert.equal(W.document.querySelectorAll('.civ-cup').length, 0);
    await effect(() => button('Powrót na mapę').click());
  }
});

const clickCity = () => emit('map3d://city-attack', { ...CITY_ATTACK.event, sessionGeneration: rust.generation });
const clickOwnCity = () => emit('map3d://city-pick', { ...CITY_PICK.open, pick: { ...CITY_PICK.open.pick, sessionGeneration: rust.generation } });
/** A key of this window and the same key passed on by the 3D window. */
const pressBoth = (key) => {
  const { event } = MAP_KEYS.find((s) => s.event?.key === key);
  press(key, event.code);
  emit('map3d://key', event);
};

// The same way in the 3D window and the engine: `from_the_click_on_the_city_to_the_map_through_the_end_screen`.
test('a click on a foreign city, the storm, the end screen, the map: one storm, one result, one refresh', async () => {
  assert.deepEqual((await effect(clickCity)).answers, [CITY_ATTACK.shown]);
  await effect(() => $('.civ-cac [data-act="storm"]').click());
  assert.deepEqual(rust.storms, [CITY_ATTACK.command]);
  assert.equal($('.civ-cac'), null);
  const applied = rust.applied;
  assert.deepEqual(await effect(() => endOf('victory')), { answers: [say('shown')], calls: [] });
  assert.deepEqual([rust.applied, texts(wrap())[0]], [applied, 'Zwycięstwo']);
  const back = button('Powrót na mapę');
  assert.deepEqual(await effect(() => { back.click(); back.click(); }), { answers: [say('closed')], calls: REFRESH });
  assert.deepEqual([rust.applied, wrap()], [applied + 1, null]);
  // The map works again: the next click asks again.
  assert.deepEqual((await effect(clickCity)).answers, [CITY_ATTACK.shown]);
  await effect(() => press('Escape'));
  assert.equal($('.civ-cac'), null);
});

test('nothing of the map gets through the screen: a press, a click on a city, the keys of the choices', async () => {
  const clear = () => assert.deepEqual([$('.civ-cac'), $('.civ-cup'), $('.civ-army-list-hud.open')], [null, null, null]);
  const attack = async () => {
    const { answers } = await effect(async () => {
      emit('map3d://map-press', { sessionGeneration: rust.generation });
      clickCity();
      clickOwnCity();
      await wait(20);
      clear();
      for (const key of ['2', '1', 'Enter', 'Escape', ' ', 'n']) pressBoth(key);
    });
    clear();
    assert.deepEqual(answers.filter((a) => a.kind !== 'cityPickClosed'), []);
    assert.deepEqual([rust.storms, rust.calls.filter((c) => c !== 'get_state')], [[], []]);
    assert.ok(wrap());
  };
  // The choices were on the screen when the fight ended.
  for (const [open, selector] of [[clickCity, '.civ-cac'], [clickOwnCity, '.civ-cup']]) {
    await effect(open);
    assert.ok($(selector));
    await effect(() => endOf('draw'));
    clear();
    await attack();
    button('Szczegóły bitwy').click();
    await attack();
    assert.ok(details());
    button('Wróć do podsumowania').click();
    const { answers } = await effect(() => button('Powrót na mapę').click());
    assert.deepEqual(answers, [say('closed')]);
    clear();
  }
});

test('in the 2D view the window of the 3D map is not brought to the front', async () => {
  rust.view = '2d';
  await effect(() => emit('map-view://changed', '2d'));
  await effect(() => endOf('draw'));
  const { answers } = await effect(() => button('Powrót na mapę').click());
  assert.deepEqual(answers, [{ ...say('closed'), focusMap: false }]);
});

// ─── The web pin ─────────────────────────────────────────────────────────────

const PIN = '07d2fbd72';
const pinned = (name) => execFileSync('git', ['show', `${PIN}:gra/src/battle/${name}.ts`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });

/** `BattleScene` of the pin, only with the methods that open the details, unchanged; `end` stands for the battle. */
const webScene = () => {
  const source = pinned('battleScene');
  const methods = ['_showEndDetails', '_buildEndDetailsSide', '_battleSummaryWinner', '_playerWonFromBattleWinner',
    '_playerControlSide', '_civLabelForSide', '_fmtBattleClock'].map((name) => {
    const found = source.match(new RegExp(`^  private ${name}\\([\\s\\S]*?^  }$`, 'm'));
    assert.ok(found, name);
    return found[0];
  });
  return `import { showEndDetails1E } from './endDetails1E';
export class WebScene {
  constructor(end) {
    const roster = (side) => side.units.map((u, id) => ({
      bu: { id, hp: u.hpAfter, maxHp: u.maxHp }, dead: u.fate === 'destroyed', routed: u.fate === 'routed', row: u,
    }));
    const snaps = (side) => side.units.map((u, id) => ({ id, hp: u.hpBefore, maxHp: u.maxHp }));
    Object.assign(this, {
      overlay: document.body, started: true, _battleStartVNow: 0, vNow: end.elapsedMs, roundNo: end.roundNo,
      _endWinner: end.winner, _deployPlayerSideOpt: end.playerSide,
      _attackerCivLabel: end.atk.civLabel, _defenderCivLabel: end.def.civLabel,
      atk: roster(end.atk), def: roster(end.def), _startAtkSnaps: snaps(end.atk), _startDefSnaps: snaps(end.def),
    });
  }
  _hideEndDetails() {}
  _unitDisplayLabel(ru) { return ru.row.name; }
  _unitBattleClass(ru) { return ru.row.kind; }
${methods.join('\n')}
}
`;
};

test('the same elements, styles and texts as the panels of the web', async () => {
  const webDir = mkdtempSync(join(out, 'web-'));
  const names = ['battleHudTheme', 'endScreen1E', 'endDetails1E'];
  for (const name of names) writeFileSync(join(webDir, `${name}.ts`), pinned(name));
  writeFileSync(join(webDir, 'webScene.ts'), webScene());
  await bundle([join(webDir, 'endScreen1E.ts'), join(webDir, 'webScene.ts')], join(webDir, 'out'));
  const web = {
    ...await import(pathToFileURL(join(webDir, 'out/endScreen1E.js')).href),
    ...await import(pathToFileURL(join(webDir, 'out/webScene.js')).href),
  };
  for (const [name, playerSide] of [['victory', 'atk'], ['defeat', 'atk'], ['draw', 'atk'], ['draw', 'def']]) {
    const end = { ...scene(name).end, playerSide };
    await effect(() => endOf(name, rust.generation, { playerSide }));
    const port = [$('[data-battle-end-screen="backdrop"]'), wrap()].map((el) => el.outerHTML);
    const battleTitle = texts(wrap())[1];
    button('Szczegóły bitwy').click();
    const portDetails = details().outerHTML;
    button('Wróć do podsumowania').click();
    await effect(() => button('Powrót na mapę').click());

    // As `_showEndScreen` calls it.
    const playerWon = end.winner === 'atakujacy';
    const cb = { onDetails() {}, onReplay() {}, onFinish() {} };
    const screen = web.showEndScreen1E(W.document.body, {
      playerWon, draw: end.winner === 'remis', playerSide, winnerLabel: '', battleTitle, atk: end.stats.atk, def: end.stats.def,
      lootGold: 0, lootNote: 'brak łupów', heroLabel: '—', heroPromo: '',
    }, cb);
    const webBattle = new web.WebScene(end);
    webBattle._showEndDetails();
    const webDetails = webBattle._endDetailsEl;

    // The known differences, each made once in the web text: loot and replay that the engine does not have.
    const change = (html, pairs) => pairs.reduce((s, [a, b]) => {
      assert.equal(s.split(a).length, 2, `${name}: once: ${a}`);
      return s.replace(a, b);
    }, html);
    const replay = [...screen.wrap.querySelectorAll('button')].find((b) => b.textContent === 'Rozegraj ponownie');
    replay.disabled = true;
    replay.title = 'Powtórzenie bitwy nie jest jeszcze dostępne';
    Object.assign(replay.style, { opacity: '0.45', cursor: 'not-allowed' });
    const want = change(screen.wrap.outerHTML, [
      ['>0</div>', '>—</div>'], ['>Łupy</div>', '>Łupy · brak danych</div>'],
      ['„Rozegraj ponownie": ta sama armia · pełne HP · wynik zapisze się na mapę dopiero po „Powrocie".', PLAIN[3]],
    ]);
    assert.deepEqual(port, [screen.backdrop.outerHTML, want], name);
    if (name === 'draw') assert.ok(portDetails.includes(`zwycięstwo ${playerSide === 'atk' ? 'Grecy' : 'Rzymianie'}</b>`));
    assert.equal(portDetails, webDetails.outerHTML, name);
    for (const el of [screen.wrap, screen.backdrop, webDetails]) el.remove();
  }
});

test('the texts: the same keys in both languages, all of them used', () => {
  const entries = (lang) => new Map([...read(`../../locales/${lang}/battle-end.ftl`).matchAll(/^([a-z-]+) = (.+)$/gm)]
    .map(([, key, text]) => [key, [...text.matchAll(/\{ \$(\w+) \}/g)].map((m) => m[1]).sort().join()]));
  assert.deepEqual(entries('en'), entries('pl'));
  const source = ['src/ui/endScreen1E.ts', 'src/ui/endDetails1E.ts', 'src/controller/siegeEnd.ts'].map(read).join('\n');
  for (const key of entries('pl').keys()) assert.ok(source.includes(`'${key}'`), key);
  for (const [, key, args] of source.matchAll(/\bt\('(bend-[a-z-]+)'(?:, \{([^}]*)\})?\)/g)) {
    const passed = [...(args ?? '').matchAll(/(\w+):/g)].map((m) => m[1]).sort().join();
    assert.equal(entries('pl').get(key), passed, key);
  }
});
