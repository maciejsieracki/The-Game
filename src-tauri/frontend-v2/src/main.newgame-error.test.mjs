// A new game that did not start (D2-62): the real main.ts with the real wizard; only the Rust answers are replaced.
// Every row of dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224/tabela-bledy.md has its test here.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundle } from '../tools/dom-harness/build.mjs';
import { translator } from './i18n/testTranslator.mjs';
import { wizardCatalog } from './newGameWizard.fixture.mjs';
import { bootMain, openWizard, waitStartScreen } from './viewRefresh.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const pl = translator('pl');
const en = translator('en');
const SCREEN = '#app > .civ-newgame-error';
const engineKind = (args) => args?.request?.command?.kind;
const logged = [];
const consoleError = console.error;
test.before(() => { console.error = (...args) => logged.push(args); });
test.after(() => { console.error = consoleError; });

const wizard = (app) => app.$('.civ-newgame');
/** The wizard renders after its queries answer (async): a step can take longer than one `app.until` budget. */
async function untilWithin(what, predicate, ms = 10_000) {
  for (let waited = 0; waited < ms && !predicate(); waited += 10) await new Promise((done) => setTimeout(done, 10));
  assert.ok(predicate(), `timeout: ${what}`);
}
const wizardOpen = (app) => wizard(app) !== null && wizard(app).style.display !== 'none';
const wizardButton = (app, text) => app.$$('.civ-newgame button').find((b) => b.textContent.includes(text));
// D2-33: the start is the settings step's button (the web start button); the generation step starts the game by itself.
const createButton = (app) => wizardButton(app, pl('ng-start-game')) ?? wizardButton(app, en('ng-start-game'));
const sentParams = (app) => app.requests.filter(([, args]) => engineKind(args) === 'create_session').map(([, args]) => args.request.command.params);

async function press(app, find, what) {
  await app.until(what, () => find() && !find().disabled);
  find().click();
}

/** Walks the wizard to its last step; `change` = every setting is moved away from its default. */
async function walkWizard(app, change) {
  const next = () => app.$('.civ-newgame .nav .nb.next');
  await app.until('wizard opened', () => wizardOpen(app)); // the closed wizard keeps its old buttons
  await press(app, () => app.$('.civ-newgame .cta-hero'), 'step 1');
  if (change) await press(app, () => app.$$('.civ-newgame .ec')[1], 'epoch card');
  await press(app, next, 'step 2');
  if (change) await press(app, () => app.$$('.civ-newgame .card:not(.sel)')[2], 'civilization card');
  await press(app, next, 'step 3');
  if (change) {
    await app.until('settings', () => app.$('.civ-newgame .sett-layout'));
    // One step for each arrow of the main grid (some redraw the step), then of the advanced options.
    const rows = app.$$('.civ-newgame .srow').length;
    for (let i = 0; i < rows; i += 1) {
      await app.until('settings', () => app.$$('.civ-newgame .srow').length === rows);
      const right = app.$$('.civ-newgame .srow')[i].querySelectorAll('.arr')[1];
      if (!right.disabled) right.click();
    }
    await press(app, () => app.$('.civ-newgame .ai-civ-grid .card'), 'opponent card');
    await press(app, () => app.$('.civ-newgame .btn-adv'), 'advanced options');
    for (const row of app.$$('.civ-newgame .adv-row')) {
      const right = row.querySelectorAll('.arr')[1];
      if (!right.disabled) right.click();
    }
    app.$('.civ-newgame .adv-close').click();
  }
  // D2-33: the settings step is the last one a walk clicks through; its start button starts the game.
  await untilWithin('step 4 start button', () => createButton(app));
}

async function start({ change = false, ...options }) {
  const app = await bootMain({ realWizard: true, ...options });
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  app.buttonByText('Nowa gra').click();
  await walkWizard(app, change);
  return app;
}

/** Clicks the start button twice; the stored settings are dropped, so the wizard cannot get its choices from there. */
function create(app) {
  const button = createButton(app);
  app.W.localStorage.clear();
  button.click();
  button.dispatchEvent(new app.W.MouseEvent('click', { bubbles: true }));
}

function assertNothingLeft(app) {
  assert.equal(app.$$('[inert]').length, 0, 'nothing stays inert');
  assert.equal(wizardOpen(app), false, 'the wizard is closed');
  assert.deepEqual(app.$$('body > *').filter((e) => e.id !== 'app' && !e.matches('.civ-newgame, script, style')
    && e.style.display !== 'none' && !e.hidden && e.textContent.trim() !== '').map((e) => e.className), [], 'no game window is open');
}

/** Fails the first create with `fail(command, args, next)`; later attempts get the normal answers. */
const firstAttempt = (fail) => {
  let creates = 0;
  return (command, args, next) => {
    if (engineKind(args) === 'create_session') creates += 1;
    return creates === 1 ? fail(command, args, next) : next();
  };
};
const onCreate = (change) => firstAttempt(async (command, args, next) => (engineKind(args) === 'create_session' ? change(next, args) : next()));
const onRender = (change) => firstAttempt(async (command, args, next) => (command === 'render_session' ? change(next, args) : next()));

const ROWS = [
  ['engine refusal', onCreate(() => { throw { code: 'engine_rejected', message: 'harness: refused' }; }), 'engine_rejected: harness: refused'],
  ['event emission error after the game was created', onCreate(async (next) => { await next(); throw { code: 'event_emission', message: 'harness: emit' }; }), 'event_emission: harness: emit'],
  ['broken transport', onCreate(() => { throw new Error('harness: transport gone'); }), 'harness: transport gone'],
  ['rejection with a text', onCreate(() => Promise.reject('harness: plain text')), 'harness: plain text'],
  ['response without a session id', onCreate(async (next) => {
    const response = await next();
    delete response.result.state.sessionId;
    return response;
  }), pl('error-no-session-id')],
  ['response without a state', onCreate(async (next) => ({ ...await next(), result: undefined })), /TypeError|undefined/],
  ['response without a generation', onCreate(async (next) => ({ ...await next(), sessionGeneration: undefined })), /^STALE_SESSION_RESPONSE: /],
  ['response to another request', onCreate(async (next) => ({ ...await next(), requestId: 'other' })), /^STALE_SESSION_RESPONSE: /],
  ['render_session refused', onRender(() => { throw { code: 'internal', message: 'harness: no frame' }; }), 'internal: harness: no frame'],
  ['render_session that cannot be decoded', onRender(() => ({ format: 2, sessionGeneration: 1, map: { broken: true } })), /./],
  ['render of another session', onRender(async (next) => ({ ...await next(), sessionGeneration: 77 })), pl('error-stale-render')],
  ['session view that cannot be drawn', onRender(async (next) => ({ ...await next(), frame: null })), /./],
];

for (const [name, answer, technical] of ROWS) {
  test(`${name}: plain message, one click back to the last step, the second try starts one game`, async () => {
    const app = await start({ answer, change: true });
    const shell = app.$('#app > section');
    const startScreen = [...shell.children];
    logged.length = 0;
    create(app);
    await app.until('error screen', () => app.$(SCREEN));
    assertNothingLeft(app);

    const alert = app.$(`${SCREEN} [role="alert"]`);
    assert.equal(alert.textContent, pl('new-game-failed-title') + pl('new-game-failed-text'));
    assert.doesNotMatch(alert.textContent, /silnik|sesj|generacj|DTO/i);
    const details = app.$(`${SCREEN} details`);
    assert.equal(details.open, false, 'the technical text is folded');
    if (typeof technical === 'string') assert.equal(details.querySelector('pre').textContent, technical);
    else assert.match(details.querySelector('pre').textContent, technical);
    assert.equal(logged.length, 1, 'the error goes to the console once');
    const button = app.buttonByText('Wróć do kreatora');
    assert.equal(app.W.document.activeElement, button, 'the focus is on the button');

    const before = app.requests.length;
    button.dispatchEvent(new app.W.KeyboardEvent('keydown', { key: 'n', code: 'KeyN', bubbles: true, cancelable: true }));
    await app.tick();
    assert.equal(app.requests.length, before, 'N ends no turn of a game that is not shown');

    button.click();
    button.click();
    await app.until('wizard on the last step', () => wizardOpen(app) && createButton(app));
    assert.equal(app.$(SCREEN), null);
    assert.equal(createButton(app).disabled, false);
    assert.equal(app.$('#app > section'), shell);
    assert.deepEqual([...shell.children], startScreen, 'the start screen is complete, the map view switch included');
    assert.equal(shell.hasAttribute('inert'), true, 'and it is behind the wizard again');
    create(app);
    await app.until('game view', () => app.texts('h1').includes('Gra utworzona'));
    assertNothingLeft(app);
    const sent = sentParams(app);
    assert.equal(sent.length, 2, 'two tries, one order each');
    assert.deepEqual(sent[1], sent[0], 'the same settings, the seed included');
    assert.equal(app.requests.filter(([c]) => c === 'render_session').at(-1)[1].sessionGeneration, app.state.generation,
      'the view shows the newest game');
  });
}

// Without this the tests above could pass with a wizard that forgets everything.
test('the changed walk moves every setting that Rust takes away from its default', async () => {
  const paramsOf = async (change) => {
    const app = await start({ change });
    create(app);
    await app.until('game view', () => app.texts('h1').includes('Gra utworzona'));
    return sentParams(app)[0];
  };
  const defaults = await paramsOf(false);
  const chosen = await paramsOf(true);
  assert.deepEqual(Object.keys(chosen).sort(), Object.keys(defaults).sort());
  for (const key of Object.keys(chosen)) assert.notDeepEqual(chosen[key], defaults[key], key);
  for (const group of ['advanced', 'worldDensity', 'worldDensityLabels']) {
    for (const key of Object.keys(chosen[group])) assert.notEqual(chosen[group][key], defaults[group][key], `${group}.${key}`);
  }
});

test('the first try is still running: another message, and its late answer changes nothing', async () => {
  let release = null;
  let creates = 0;
  // A failing assertion below must not leave the first answer pending: that would keep its overlay timer alive.
  test.after(() => release?.());
  const app = await start({
    answer: async (command, args, next) => {
      if (engineKind(args) === 'create_session' && (creates += 1) === 1) await new Promise((done) => { release = done; });
      return next();
    },
  });
  create(app);
  await app.until('create_session in flight', () => release);
  // Out of the wizard through the step bar and the menu button, then a new try.
  app.$$('.civ-newgame .stepbar .si')[0].click();
  await press(app, () => app.$('.civ-newgame .cta-menu-back'), 'menu button');
  app.buttonByText('Nowa gra').click();
  await walkWizard(app, false);
  create(app);
  await app.until('error screen', () => app.$(SCREEN));
  assert.equal(app.$(`${SCREEN} [role="alert"]`).textContent, pl('new-game-failed-title') + pl('new-game-failed-busy'));
  const screen = app.$(SCREEN);

  release();
  await app.until('late render of the first try', () => app.calls.includes('render_session'));
  await app.tick();
  assert.equal(app.$(SCREEN), screen, 'the late answer leaves the error screen');

  app.buttonByText('Wróć do kreatora').click();
  await app.until('wizard', () => wizardOpen(app) && createButton(app));
  create(app);
  await app.until('game view', () => app.texts('h1').includes('Gra utworzona'));
  assert.match(app.texts('p').join(' '), /\(sesja 2\)/, 'the view shows the second game');
});

test('a late failure of an abandoned try leaves the resumed wizard and the new game alone', async () => {
  const waiting = [];
  let creates = 0;
  const app = await start({
    answer: async (command, args, next) => {
      if (engineKind(args) === 'create_session' && (creates += 1) === 1) throw new Error('harness: first');
      if (command === 'render_session' && creates === 2) {
        await new Promise((done) => { waiting.push(done); });
        throw new Error('harness: late');
      }
      return next();
    },
  });
  create(app);
  await app.until('error screen', () => app.$(SCREEN));
  app.buttonByText('Wróć do kreatora').click();
  await app.until('wizard', () => wizardOpen(app) && createButton(app));
  create(app);
  await app.until('second render in flight', () => waiting.length === 1);
  app.$$('.civ-newgame .stepbar .si')[0].click();
  await press(app, () => app.$('.civ-newgame .cta-menu-back'), 'menu button');
  app.buttonByText('Nowa gra').click();
  await walkWizard(app, false);
  const summary = wizard(app).textContent;
  waiting[0]();
  await app.tick();
  await app.tick();
  assert.equal(app.$(SCREEN), null, 'no error screen over the wizard');
  assert.equal(wizard(app).textContent, summary);
  create(app);
  await app.until('game view', () => app.texts('h1').includes('Gra utworzona'));
});

test('a changed setting goes into the second try, with a new seed', async () => {
  const app = await start({ change: true, answer: onCreate(() => { throw new Error('harness: refused'); }) });
  create(app);
  await app.until('error screen', () => app.$(SCREEN));
  app.buttonByText('Wróć do kreatora').click();
  await app.until('wizard', () => wizardOpen(app) && createButton(app));
  const random = Math.random;
  Math.random = () => 0.123456;
  test.after(() => { Math.random = random; });
  app.$$('.civ-newgame .stepbar .si')[3].click();
  await app.until('settings', () => app.$('.civ-newgame .sett-layout'));
  const speed = app.$$('.civ-newgame .srow').find((row) => row.textContent.includes('Prędkość gry'));
  speed.querySelectorAll('.arr')[1].click();
  // D2-33: the settings step is the last one before the start; its start button is the step's own action.
  await untilWithin('step 4 start button', () => createButton(app));
  create(app);
  await app.until('game view', () => app.texts('h1').includes('Gra utworzona'));
  const [first, second] = sentParams(app);
  assert.notEqual(second.speed, first.speed);
  assert.equal(second.seed, 123456);
  assert.deepEqual({ ...second, speed: 0, seed: 0 }, { ...first, speed: 0, seed: 0 }, 'the other settings stay');
});

test('cancelling the resumed wizard returns to a working start screen', async () => {
  const app = await start({ answer: onCreate(() => { throw new Error('harness: refused'); }) });
  const shell = app.$('#app > section');
  create(app);
  await app.until('error screen', () => app.$(SCREEN));
  app.buttonByText('Wróć do kreatora').click();
  await app.until('wizard', () => wizardOpen(app) && createButton(app));
  app.$$('.civ-newgame .stepbar .si')[0].click();
  await press(app, () => app.$('.civ-newgame .cta-menu-back'), 'menu button');
  assert.equal(app.$('#app > section'), shell);
  assertNothingLeft(app);
  app.buttonByText('Nowa gra').click();
  await app.until('wizard opens on step 1', () => app.$('.civ-newgame .cta-hero'));
});

for (const key of ['Enter', 'Escape']) {
  test(`${key} returns to the wizard, a held key does not; the language switch works`, async () => {
    const app = await start({ answer: onCreate(async (next) => { const r = await next(); delete r.result.state.sessionId; return r; }) });
    create(app);
    await app.until('error screen', () => app.$(SCREEN));
    app.chooseLanguage('en');
    assert.equal(app.$(`${SCREEN} [role="alert"]`).textContent, en('new-game-failed-title') + en('new-game-failed-text'));
    assert.equal(app.$(`${SCREEN} button`).textContent, en('new-game-failed-return'));
    assert.equal(app.$(`${SCREEN} pre`).textContent, en('error-no-session-id'));

    const send = (target, init) => {
      const event = new app.W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      target.dispatchEvent(event);
      return event;
    };
    assert.equal(send(app.$(`${SCREEN} button`), { repeat: true }).defaultPrevented, true, 'a held key does not press the button');
    if (key === 'Enter') assert.equal(send(app.$(`${SCREEN} select`)).defaultPrevented, false, 'Enter stays with the list');
    await app.tick();
    assert.ok(app.$(SCREEN), 'the screen stays');
    send(app.W.document.body);
    await app.until('wizard', () => wizardOpen(app) && createButton(app));
    assert.equal(createButton(app).textContent, en('ng-start-game'));
    send(app.W.document.body);
    assert.ok(wizardOpen(app), 'the key belongs to the screen only');
  });
}

// Criterion 5: a running game cannot be lost by a failed start, because no view of a running game opens the wizard.
test('the game view has no way to the wizard', async () => {
  const app = await bootMain();
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  const newGame = app.buttonByText('Nowa gra');
  await openWizard(app);
  await app.flow().onStart({ civId: 'grecja' });
  await app.until('game view', () => app.texts('h1').includes('Gra utworzona'));
  assert.equal(app.buttonByText('Nowa gra'), undefined);
  newGame.click();
  await app.tick();
  assert.equal(globalThis.__showCalls, 1);
});

// Every field of `NewGameParams`, also those which the Rust start does not take (hot-seat, web-only settings).
test('the wizard resumes with every field of NewGameParams', async () => {
  const app = await start({});
  const out = mkdtempSync(join(tmpdir(), 'wizard-resume-'));
  test.after(() => rmSync(out, { recursive: true, force: true }));
  await bundle(['controller/staticCatalog.ts', 'controller/newGameQueries.ts', 'ui/newGameFlow.ts'].map((f) => join(root, 'src', f)), out, { urlAsHash: true });
  const load = (file) => import(pathToFileURL(join(out, file)).href);
  (await load('controller/staticCatalog.js')).installStaticCatalog(wizardCatalog({}));
  const { createMockNewGameQueries, createRustNewGameQueriesProvider, planCivAvailabilityBatch, availabilityMapFromBatch } = await load('controller/newGameQueries.js');
  const flow = await load('ui/newGameFlow.js');
  wizard(app).remove();

  const prepareQueries = async (input) => {
    const plan = planCivAvailabilityBatch(input.civilizations, input.epochIds);
    const catalog = wizardCatalog({
      map_size_menu_label: input.mapSizeLabel, start_epoch_id: input.startEpochId, world_type_menu_label: input.worldTypeLabel,
      world_density_labels: input.worldDensityLabels, city_states_count_raw: input.cityStatesCountRaw,
      civ_matrix_civ_key: input.civKey, civ_availability_batch: plan.queries,
    });
    const rust = createRustNewGameQueriesProvider(catalog, { ...input, epochId: input.startEpochId }, availabilityMapFromBatch(plan.keys, catalog.civAvailabilityBatch));
    // The seat 2 screen asks for the matrix of the second civilization, which this catalogue does not hold: a mock stands in.
    const mock = createMockNewGameQueries();
    return { ...rust, civMatrixProfile: (civKey) => (civKey === input.civKey ? rust.civMatrixProfile(civKey) : mock.civMatrixProfile(civKey)) };
  };
  const run = async (resume) => {
    app.W.localStorage.clear();
    let started = null;
    flow.showNewGameFlow({ prepareQueries, previewAvailable: false, resume, onStart: (params) => { started = params; } });
    if (resume) await untilWithin('settings step', () => app.$('.civ-newgame .nav .nb.next'));
    else await walkWizard(app, false);
    // With a second civilization the settings step leads to the seat 2 screen first (its button is the ng-next label).
    if (!createButton(app)) app.$('.civ-newgame .nav .nb.next').click();
    await untilWithin('step 4 start button', () => createButton(app));
    createButton(app).click();
    // The step renders after the queries answer (async), and that render starts the game.
    await untilWithin('generation step starts the game', () => started);
    flow.hideNewGameFlow();
    return started;
  };

  const defaults = await run(undefined);
  const chosen = {
    civId: 'egipt', civName: 'Egipt', civId2: 'grecy', civName2: 'Grecy', humanDistanceMode: 'blisko',
    epoch: 'Epoka Brazu', epochId: 'braz', difficulty: 'Trudny', mapSize: 'Duży', rivals: '12', speed: 'Długa',
    worldType: 'Wyspy', typSwiata: 'wyspy', seed: 987654321,
    mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
    renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 9, cityStatesCount: 12,
    worldDensity: { resources: 'low', rivers: 'high', desert: 'low', forest: 'high', relief: 'low' },
    worldDensityLabels: { resources: 'Mało', rivers: 'Dużo', desert: 'Mało', forest: 'Dużo', relief: 'Mało' },
    advanced: {
      barbariansLevel: 'brak', battleAlwaysManual: false, victoryMode: 'dominacja', buildingCostPace: 'wysoki',
      kosztJednostekPace: 'niski', wzrostLudnosciPace: 'wolny', ruchSwiataPace: 'dlugi', landFractionPercent: 60,
      landFractionCustom: true, cityStateDifficultyOverride: 'off', cityLimitBase: 20,
    },
    landFractionPercent: 60, startPreview: undefined, selectedAiCivIds: ['sumer', 'celtowie'], villageRewardsEnabled: false,
    dealsEndTurnGate: false, playerEpochWarEnabled: false, autoBuildEnabled: true,
  };
  const names = wizardCatalog({}).civs.cywilizacje;
  for (const id of ['civId', 'civId2']) assert.ok(names.some((c) => c.ikonaId === chosen[id]), `${id} is in the catalogue`);
  const source = readFileSync(join(root, 'src/ui/newGameFlow.ts'), 'utf8');
  const fieldsOf = (name) => [...source.match(new RegExp(`interface ${name} \\{([\\s\\S]*?)\\n\\}`))[1].matchAll(/^ {2}(\w+)\??:/gm)].map((m) => m[1]).sort();
  assert.deepEqual(Object.keys(chosen).sort(), fieldsOf('NewGameParams'), 'no field of NewGameParams is left out');
  assert.deepEqual(Object.keys(chosen.advanced).sort(), fieldsOf('NewGameAdvancedOptions'));
  for (const key of Object.keys(chosen)) {
    if (key !== 'startPreview') assert.notDeepEqual(chosen[key], defaults[key], `${key} differs from the default`);
  }
  for (const key of Object.keys(chosen.advanced)) assert.notEqual(chosen.advanced[key], defaults.advanced[key], `advanced.${key}`);
  assert.deepEqual(await run(chosen), chosen);
  assert.deepEqual(await run(chosen), chosen, 'and again after another failure');
  // Without `resume` the wizard starts from its defaults: nothing of the failed try leaks.
  assert.deepEqual({ ...await run(undefined), seed: 0 }, { ...defaults, seed: 0 });
});

// D2-33: the engine's map generation reports (`engine_map_gen_progress`) reach the overlay of the running start.
const PROGRESS_EVENT = 'engine_map_gen_progress';
const PHASE_LABELS = {
  prep: 'mg-phase-prep', terrain: 'mg-phase-terrain', landSea: 'mg-phase-land-sea', relief: 'mg-phase-relief',
  coast: 'mg-phase-coast', riversMain: 'mg-phase-rivers-main', riversFill: 'mg-phase-rivers-fill', forest: 'mg-phase-forest',
  deposits: 'mg-phase-deposits', starts: 'mg-phase-starts', done: 'mg-phase-done',
};
/** Replaces the fixture's no-op event API: every listener is kept, so the test can emit a report like Rust does. */
function eventBus(app) {
  const listeners = new Set();
  app.W.__TAURI__.event.listen = async (event, handler) => {
    const entry = { event, handler };
    listeners.add(entry);
    return () => listeners.delete(entry);
  };
  return {
    emit: (event, payload) => { for (const entry of [...listeners]) if (entry.event === event) entry.handler({ payload }); },
    count: () => listeners.size,
  };
}
const overlays = (app) => app.$$('.civ-map-load-overlay');
const overlayPhase = (app) => app.$('.civ-map-load-phase')?.textContent ?? null;
test('the engine reports move the overlay of the running start; the overlay closes when the start ends', async () => {
  let release = null;
  const app = await start({
    answer: async (command, args, next) => {
      if (engineKind(args) === 'create_session') await new Promise((done) => { release = done; });
      return next();
    },
  });
  test.after(() => release?.());
  const bus = eventBus(app);
  create(app);
  await app.until('overlay of the running start', () => overlays(app).length === 1 && bus.count() === 1);
  bus.emit(PROGRESS_EVENT, { phaseKey: 'terrain', pct: 40, phaseNum: 2, phaseTotal: 10 });
  assert.equal(overlayPhase(app), `2/10 · ${pl('mg-phase-terrain')}`);
  assert.equal(app.$('.civ-map-load-bar').style.width, '40%');
  bus.emit(PROGRESS_EVENT, { phaseKey: 'done', pct: 100, phaseNum: 10, phaseTotal: 10 });
  assert.equal(overlayPhase(app), `10/10 · ${pl('mg-phase-done')}`);
  assert.equal(overlays(app).length, 1, 'the overlay stays until the start ends');
  release();
  await app.until('game view', () => app.texts('h1').includes('Gra utworzona'));
  assert.equal(overlays(app).length, 0, 'the overlay closes with the start');
  assert.equal(bus.count(), 0, 'the listener is removed with the start');
});

test('every engine phase has its overlay label; an unknown phase shows its key', async () => {
  let release = null;
  const app = await start({
    answer: async (command, args, next) => {
      if (engineKind(args) === 'create_session') await new Promise((done) => { release = done; });
      return next();
    },
  });
  test.after(() => release?.());
  const bus = eventBus(app);
  create(app);
  await app.until('overlay of the running start', () => overlays(app).length === 1 && bus.count() === 1);
  for (const [index, [phaseKey, label]] of Object.entries(PHASE_LABELS).entries()) {
    bus.emit(PROGRESS_EVENT, { phaseKey, pct: 10, phaseNum: index + 1, phaseTotal: 10 });
    assert.equal(overlayPhase(app), `${index + 1}/10 · ${pl(label)}`, phaseKey);
  }
  bus.emit(PROGRESS_EVENT, { phaseKey: 'mystery', pct: 5, phaseNum: 1, phaseTotal: 10 });
  assert.equal(overlayPhase(app), '1/10 · mystery');
  release();
  await app.until('game view', () => app.texts('h1').includes('Gra utworzona'));
});

test('a failed start closes its overlay; a late report of that try opens none', async () => {
  let creates = 0;
  let release = null;
  const app = await start({
    answer: async (command, args, next) => {
      if (engineKind(args) === 'create_session' && (creates += 1) === 1) await new Promise((done) => { release = done; });
      return next();
    },
  });
  test.after(() => release?.());
  const bus = eventBus(app);
  create(app);
  await app.until('overlay of the first try', () => overlays(app).length === 1 && bus.count() === 1);
  // The first try is still in Rust: the second one is refused, its error screen replaces the overlay.
  app.$$('.civ-newgame .stepbar .si')[0].click();
  await press(app, () => app.$('.civ-newgame .cta-menu-back'), 'menu button');
  app.buttonByText('Nowa gra').click();
  await walkWizard(app, false);
  create(app);
  await app.until('error screen', () => app.$(SCREEN));
  assert.equal(overlays(app).length, 0, 'the error screen has no overlay');
  bus.emit(PROGRESS_EVENT, { phaseKey: 'forest', pct: 60, phaseNum: 8, phaseTotal: 10 });
  assert.equal(overlays(app).length, 0, 'a late report of the first try opens no overlay');
  assert.ok(app.$(SCREEN), 'and the error screen stays');
  release();
});

test('a render of the generation step while its start runs does not start a second game', async () => {
  let release = null;
  const app = await start({
    answer: async (command, args, next) => {
      if (engineKind(args) === 'create_session') await new Promise((done) => { release = done; });
      return next();
    },
  });
  test.after(() => release?.());
  // The start button of the settings step: it is detached once the generation step is drawn, but its handler lives on.
  const startButton = createButton(app);
  startButton.click();
  await app.until('create_session in flight', () => release);
  const drawn = app.$('.civ-newgame .gen-visual');
  startButton.click();
  await app.tick();
  assert.notEqual(app.$('.civ-newgame .gen-visual'), drawn, 'the generation step was drawn again');
  assert.equal(sentParams(app).length, 1, 'and it still sent one order');
  release();
  await app.until('game view', () => app.texts('h1').includes('Gra utworzona'));
  assert.equal(sentParams(app).length, 1);
});
