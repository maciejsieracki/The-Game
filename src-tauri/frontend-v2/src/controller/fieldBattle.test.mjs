// R-CLAUDE-D6-BITWA-OKNO-20261231: a field battle in the state opens the window before the battle in `main`; Auto and
// Cancel send the commands of the bridge. The real main.ts runs in jsdom; only the wizard and Rust are fake. State,
// frame, unit cards, outcome and commands come from fixtures/field-battle.json, which `gpu3d/field_battle.rs` compares
// with the answers of the real engine.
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
const out = mkdtempSync(join(tmpdir(), 'field-battle-'));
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

const pl = translator('pl');
const FIXTURE = JSON.parse(read('src/controller/fixtures/field-battle.json'));
const PLAIN = 'Równina'; // i18n-allow: the name of the fixture terrain `rownina`
const WINDOW = FIXTURE.state.fieldBattle;
const frameFixture = JSON.parse(read('src/rendering/fixtures/render-session-full.json'));
const civs = JSON.parse(read('../../rust-port/engine/data/civs.json'));
const catalog = {
  civs, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

/** Fake Rust. `log` = the orders and what moved a window. */
const rust = { generation: 0, turn: 1, view: '3d', phase: 'none', log: [], hold: {}, refuse: {}, failRender: false, listeners: new Map() };
const state = () => {
  const { fieldBattle, ...base } = FIXTURE.state;
  return {
    ...base,
    ...(rust.phase === 'battle' ? { fieldBattle } : {}),
    ...(rust.phase === 'after' ? FIXTURE.after : {}),
    turn: rust.turn,
    sessionId: `s-${rust.generation}`,
    map: { width: frameFixture.map.width, height: frameFixture.map.height, tileCount: 1 },
    params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
    selectedUnitId: null,
    startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Rzym', aiOwners: [] },
  };
};
const rendered = (sessionGeneration) => {
  const copy = structuredClone(frameFixture);
  const now = rust.phase === 'after' ? FIXTURE.after.frame : FIXTURE.frame;
  Object.assign(copy.frame, { turn: rust.turn, ...structuredClone(now), cities: [] });
  return { ...copy, sessionGeneration };
};
const engineRefuses = (message) => ({ code: 'engine_rejected', message }); // Tauri rejects with the plain object
async function engineCommand({ requestId, contractVersion, command }) {
  const { kind } = command;
  const extra = {};
  const answered = state();
  if (kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (kind === 'create_session' || kind === 'load_game') Object.assign(rust, { generation: rust.generation + 1, phase: rust.next ?? 'none' });
  else if (kind === 'get_unit_card') {
    if (rust.refuse[kind]) throw engineRefuses('not available');
    extra.unitCard = FIXTURE.cards[command.unit_id].unitCard;
  } else if (kind === 'get_field_power') extra.fieldPower = FIXTURE.cards[command.unit_ids[0]].fieldPower;
  else if (kind === 'resolve_field_battle' || kind === 'cancel_field_battle') {
    rust.log.push(command);
    await rust.hold[kind];
    if (rust.refuse[kind]) throw engineRefuses(rust.refuse[kind]);
    assert.equal(rust.phase, 'battle');
    rust.phase = kind === 'resolve_field_battle' ? 'after' : 'none';
    if (kind === 'resolve_field_battle') extra.fieldBattle = rust.outcome ?? FIXTURE.outcome;
  } else if (kind === 'advance_turn') { rust.turn += 1; rust.log.push(kind); }
  else if (kind === 'save_game') { extra.saveGame = '{"save":1}'; rust.log.push(kind); }
  else if (kind === 'get_diplo_list') extra.diploList = NOBODY_KNOWN;
  else assert.ok(kind === 'get_state' || kind === 'clear_selection', kind);
  const fresh = kind === 'get_state' ? answered : state();
  if (kind === 'get_state') await rust.hold[kind];
  return { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: fresh }, ...extra };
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
      if (command === 'get_language_setting') return rust.language ?? 'pl';
      if (command === 'set_language_setting') return null;
      if (command === 'get_map_view') return { available: rust.view === '3d', stored: rust.view, view: rust.view };
      if (command === 'focus_map3d') {
        rust.log.push('focus');
        return { available: true, stored: '3d', view: '3d' };
      }
      if (command === 'gpu3d_input') {
        if (args.input.kind.startsWith('field')) rust.log.push(args.input);
        return null;
      }
      if (command === 'render_session') {
        if (rust.failRender || args.sessionGeneration !== rust.generation) throw new Error('stale');
        return rendered(args.sessionGeneration);
      }
      if (command === 'write_save') {
        if (rust.refuse[command]) throw new Error('disk');
        return {
          slotId: args.slot, label: args.label, tura: rust.turn, savedAt: args.savedAt, mapSize: 'm', worldType: 'w', civId: 'c',
          unitsCount: 1, citiesCount: 1, seed: 1, saveOrigin: 'x',
        };
      }
      if (command === 'set_last_played') return null;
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
function hold(command) {
  let release;
  rust.hold[command] = new Promise((done) => { release = done; });
  return () => { delete rust.hold[command]; release(); };
}
/** The engine has no label of the player; the web shows the civilization. */
const label = (id) => (id === 1 ? 'Rzymianie' : FIXTURE.state.ownerLabels.find((l) => l.ownerId === id).label);
const losses = (n) => `${pl('pbsy-straty-lacznie')} ${n} ${pl('pbsy-jednostek-zniszczonych')}`;
const overlay = () => $('.pb-overlay');
const button = (act) => $(`.pb-overlay [data-act="${act}"]`);
const text = (selector) => $(selector)?.textContent;
const press = (key) => W.document.body.dispatchEvent(new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
const summary = () => [...W.document.querySelectorAll('button')].find((b) => b.textContent === 'Kontynuuj') ?? null;
const orders = () => rust.log.filter((entry) => entry !== 'focus' && entry.kind !== 'fieldBattleShown');
/** The march of the 3D window is over. */
const marched = () => { rust.phase = 'battle'; emit('map3d://state-changed', { sessionGeneration: rust.generation }); };

async function startGame({ view = '3d', phase = 'none' } = {}) {
  Object.assign(rust, { turn: 1, view, next: phase, hold: {}, refuse: {}, failRender: false });
  emit('map-view://changed', '2d');
  await wait(5);
  const before = $('#app > section');
  void globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('session view', () => $('#app > section') !== before && $('.civ-minimap-hud'));
  rust.next = 'none';
  await wait(20);
  rust.log = [];
}
async function openBattle(options) {
  await startGame(options);
  marched();
  await until('window', overlay);
  await wait(10);
}

await import(pathToFileURL(join(out, 'main.js')).href);
await until('start screen', () => W.document.querySelector('#app button'));
[...W.document.querySelectorAll('#app button')].find((b) => b.textContent === 'Nowa gra').click();
await until('wizard', () => globalThis.__flowConfig);

test('K1: the state with a battle opens the window with the values of the engine', async () => {
  await openBattle();
  const chance = WINDOW.preBattleSzanseAtkPct;
  assert.ok(text('.pb-lbl').startsWith(`${pl('pbe-szansa-zwyciestwa')}: ${chance}% ${pl('pbe-ty')}${100 - chance}${pl('pbe-wrog-2')}`));
  assert.equal(text('.pb-ttl'), `Atakujesz: ${PLAIN}`);
  assert.match(text('.pb-meta'), new RegExp(`Teren: ${PLAIN}·Tura 1`));
  // The player is owner 1 here: without `isMe` both sides would be the enemy.
  assert.ok(text('.pb-cmd.pb-you .pb-role').startsWith(`${label(1)} · ${pl('pbe-atakujacy')} — ${pl('pbe-ty')}`), text('.pb-cmd.pb-you .pb-role'));
  assert.ok(text('.pb-cmd.pb-foe .pb-role').startsWith(`${label(30)} · ${pl('pbe-obronca')}`), text('.pb-cmd.pb-foe .pb-role'));
  for (const [side, id] of [['you', 2], ['foe', 3]]) {
    const { unitCard, fieldPower } = FIXTURE.cards[id];
    const rows = W.document.querySelectorAll(`.pb-roster.pb-${side} .pb-uc`);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].querySelector('.pb-nm').textContent, unitCard.unitType);
    const { category } = FIXTURE.frame.units.find((u) => u.id === id);
    const mounted = /kawaleria|konnica/i.test(category);
    assert.match(rows[0].querySelector('.pb-sub').textContent, new RegExp(`${mounted ? fieldPower.units[0].power.total : unitCard.combat.atakBase}$`));
  }
  const [you, foe] = ['you', 'foe'].map((side) => $(`.pb-cmd.pb-${side} .pb-leader`).textContent);
  assert.ok(you && foe && you !== foe, 'two owners of one civilization have rulers of their own');
  assert.ok($('.pb-cmd.pb-you .pb-por img'), 'the portrait of the ruler');
  assert.equal($('.pb-cmd.pb-foe .pb-por img'), null, 'a city-state has the sign of its culture');
  assert.deepEqual(rust.log, [FIXTURE.shown], 'the window comes in front of the 3D map');
});

test('K2: the manual battle is off and says so; Enter means Auto', () => {
  assert.equal(button('deploy').disabled, true);
  assert.equal(button('deploy').title, pl('bpan-auto'));
  button('deploy').click();
  assert.ok(overlay(), 'the button that is off closes nothing');
  assert.match(text('.pb-keys'), /Enter = Auto/);
  assert.equal(orders().length, 0);
});

test('N, Space and a new state event do not disturb the open window', async () => {
  const shown = overlay();
  press('n');
  press(' ');
  marched();
  await wait(40);
  assert.equal(overlay(), shown, 'the same window');
  assert.deepEqual(orders(), []);
});

test('K2: Auto sends resolve_field_battle once, shows the result and gives the map back', async () => {
  rust.log = [];
  const auto = button('auto');
  auto.click();
  auto.click();
  assert.equal(overlay(), null);
  await until('summary', summary);
  assert.deepEqual(rust.log, [FIXTURE.resolve]);
  const page = W.document.body.textContent;
  const { deadAttackerIds, deadDefenderIds, winner } = FIXTURE.outcome;
  const dead = deadAttackerIds.length + deadDefenderIds.length;
  assert.ok(page.includes(dead > 0 ? losses(dead) : pl('pbsy-brak-zniszczonych-jednostek-ty')));
  const winnerId = { attacker: 1, defender: 30 }[winner];
  assert.ok(page.includes(winnerId ? pl('bend-result-victory', { civ: label(winnerId) }) : pl('bend-draw')));
  for (const [id, lost] of [[2, deadAttackerIds.includes(2)], [3, deadDefenderIds.includes(3)]]) {
    const { hp, hpMax } = FIXTURE.cards[id].unitCard.vitals;
    const now = lost ? 0 : FIXTURE.after.frame.units.find((u) => u.id === id)?.hp;
    if (now !== undefined) assert.ok(page.includes(`HP ${Math.round(hp)} → ${Math.round(now)}/${Math.round(hpMax)}`), `unit ${id}`);
  }
  press('n');
  await wait(20);
  assert.deepEqual(orders(), [FIXTURE.resolve], 'no end of turn under the result');
  summary().click();
  await wait(10);
  assert.equal(summary(), null);
  assert.deepEqual(rust.log, [FIXTURE.resolve, 'focus']);
  press('n');
  await until('the next order is taken', () => orders().includes('advance_turn'));
  assert.equal(overlay(), null);
});

test('K2: Cancel and Escape send cancel_field_battle; the next orders work', async () => {
  for (const cancel of [() => button('cancel').click(), () => press('Escape')]) {
    await openBattle();
    rust.log = [];
    cancel();
    await until('back to the map', () => rust.log.includes('focus'));
    assert.deepEqual(rust.log, [FIXTURE.cancel, 'focus']);
    assert.equal(overlay(), null);
    assert.equal(summary(), null);
    press('n');
    await until('the next order is taken', () => orders().includes('advance_turn'));
  }
});

test('Enter sends the same command as Auto', async () => {
  await openBattle();
  press('Enter');
  await until('summary', summary);
  assert.deepEqual(orders(), [FIXTURE.resolve]);
  press('Enter');
  assert.equal(summary(), null);
});

test('a battle opened under the result waits for its end; one key serves one window', async () => {
  const closings = [() => summary().click(), () => press('Enter'), () => press('Escape')];
  const answers = [['Enter', FIXTURE.resolve], ['Escape', FIXTURE.cancel]];
  for (const close of closings) {
    for (const [key, command] of answers) {
      await openBattle();
      button('auto').click();
      await until('summary', summary);
      rust.log = [];
      rust.turn += 1; // another battle than the resolved one
      marched();
      await wait(40);
      marched(); // the same state again
      await wait(40);
      assert.equal(overlay(), null, 'no window under the result');
      assert.ok(summary());
      assert.deepEqual(rust.log, [FIXTURE.shown], 'the result comes in front of the 3D map, once');
      close();
      assert.equal(summary(), null);
      await until('the window of the next battle', overlay);
      await wait(10);
      assert.deepEqual(rust.log, [FIXTURE.shown, FIXTURE.shown], 'no order, and the map does not take the focus');
      press(key);
      await until('the answer', () => orders().length > 0);
      await wait(20);
      assert.deepEqual(orders(), [command]);
      summary()?.click();
    }
  }
});

test('a battle that is over before the result closes does not open', async () => {
  await openBattle();
  button('auto').click();
  await until('summary', summary);
  rust.turn += 1;
  marched();
  await wait(40);
  rust.phase = 'none';
  emit('map3d://state-changed', { sessionGeneration: rust.generation });
  await wait(40);
  rust.log = [];
  press('Enter');
  await wait(40);
  assert.equal(overlay(), null);
  assert.deepEqual(rust.log, ['focus']);
});

test('a state read before the answer does not open the window again', async () => {
  await openBattle();
  const release = hold('get_state');
  emit('map3d://state-changed', { sessionGeneration: rust.generation }); // the read has the battle and waits
  await wait(10);
  button('cancel').click();
  await wait(20);
  release();
  await wait(60);
  assert.equal(overlay(), null);
  assert.deepEqual(orders(), [FIXTURE.cancel]);
});

test('a refused order brings the window back, also when nothing can be read', async () => {
  for (const failRender of [false, true]) {
    await openBattle();
    rust.refuse.resolve_field_battle = 'field battle: test refusal';
    rust.failRender = failRender;
    button('auto').click();
    assert.equal(overlay(), null);
    await until('the window again', overlay);
    assert.equal(text('#civ-hint-toast'), 'field battle: test refusal');
    rust.refuse = {};
    rust.failRender = false;
    button('auto').click();
    await until('summary', summary);
    summary().click();
  }
});

test('K3: a view opened on a state with a battle shows the window, in the 2D view too', async () => {
  for (const view of ['3d', '2d']) {
    await startGame({ view, phase: 'battle' });
    await until(`window in ${view}`, overlay);
    await wait(10);
    button('auto').click();
    await until('summary', summary);
    summary().click();
    await wait(10);
    assert.deepEqual(rust.log.filter((e) => e === 'focus').length, view === '3d' ? 1 : 0);
    assert.ok(view === '3d' || !rust.log.some((e) => e.kind === 'fieldBattleShown'), 'no window moves in the 2D view');
  }
});

test('another game closes the window and drops the late answer', async () => {
  await openBattle();
  await startGame();
  assert.equal(overlay(), null);
  await openBattle();
  const release = hold('resolve_field_battle');
  button('auto').click();
  rust.next = 'none';
  void globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await wait(30);
  rust.phase = 'battle';
  release();
  await wait(40);
  assert.equal(summary(), null, 'the result of the old game');
});

test('units without a card leave the battle to be decided', async () => {
  await startGame();
  rust.refuse.get_unit_card = true;
  marched();
  await until('window', overlay);
  assert.equal(W.document.querySelectorAll('.pb-uc').length, 0);
  assert.match(text('.pb-lbl'), new RegExp(`${WINDOW.preBattleSzanseAtkPct}%`));
  button('cancel').click();
  await wait(40);
  assert.deepEqual(orders(), [FIXTURE.cancel]);
});

test('Save saves the game and leaves the window', async () => {
  await openBattle();
  button('save').click();
  await until('toast', () => $('.pb-toast'));
  assert.match(text('.pb-toast'), /Zapisano · tura 1/);
  assert.ok(overlay());
  rust.refuse.write_save = true;
  button('save').click();
  await until('refusal', () => /Zapis nieudany/.test(text('.pb-toast') ?? ''));
  assert.ok(overlay());
  assert.deepEqual(orders(), ['save_game', 'save_game']);
});

test('a won battle names the winner and the lost unit', async () => {
  await openBattle();
  // Not from the engine: the battle of the fixture is a draw without losses.
  rust.outcome = { ...FIXTURE.outcome, winner: 'attacker', deadDefenderIds: [3] };
  button('auto').click();
  await until('summary', summary);
  rust.outcome = null;
  const page = W.document.body.textContent;
  assert.ok(page.includes(pl('bend-result-victory', { civ: label(1) })));
  assert.ok(page.includes(losses(1)));
  const { hp, hpMax } = FIXTURE.cards[3].unitCard.vitals;
  assert.ok(page.includes(`HP ${hp} → 0/${hpMax}`));
  summary().click();
});

test('the open window follows a change of the language', async () => {
  await openBattle();
  const choose = async (language) => {
    const select = $('#app select');
    select.value = language;
    select.dispatchEvent(new W.Event('change', { bubbles: true }));
    await wait(30);
  };
  await choose('en');
  assert.match(text('.pb-ttl'), /Plain/);
  assert.equal(W.document.querySelectorAll('.pb-overlay').length, 1);
  assert.equal(button('deploy').disabled, true);
  await choose('pl');
  assert.equal(text('.pb-ttl'), `Atakujesz: ${PLAIN}`);
  // Every other label of `terrain_label` (`ai_turn_attack.rs`); the battle of the fixture is on a plain.
  const en = translator('en');
  const { terrain } = WINDOW;
  try {
    for (const [name, key] of [
      ['laka', 'terrain-laka'], ['wzgorza', 'terrain-wzgorza'], ['gory', 'terrain-gory'], ['plytkie_morze', 'terrain-plytkie_morze'], // i18n-allow: engine values
      ['morze', 'terrain-morze'], ['pustynia', 'terrain-pustynia'], ['polarny', 'terrain-polarny'], // i18n-allow: engine values
    ]) {
      WINDOW.terrain = name;
      marched();
      await until(name, () => text('.pb-ttl') === `Atakujesz: ${translator('pl')(key)}`);
      await choose('en');
      assert.notEqual(en(key), name);
      assert.ok(text('.pb-ttl').endsWith(`: ${en(key)}`), text('.pb-ttl'));
      assert.ok(text('.pb-meta').includes(`Terrain: ${en(key)}`), text('.pb-meta'));
      await choose('pl');
    }
  } finally {
    WINDOW.terrain = terrain;
  }
  marched();
  await until('the battle of the fixture', () => text('.pb-ttl') === `Atakujesz: ${PLAIN}`);
  await wait(10);
  button('auto').click();
  await until('summary', summary);
  assert.deepEqual(orders(), [FIXTURE.resolve], 'the buttons of the redrawn window work');
});
