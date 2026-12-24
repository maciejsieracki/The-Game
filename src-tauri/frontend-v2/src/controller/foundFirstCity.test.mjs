import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { translator } from '../i18n/testTranslator.mjs';
import {
  createFoundFirstCityAction,
  FoundFirstCityUnavailableError,
  foundFirstCityAvailability,
} from './foundFirstCity.ts';
import { foundFirstCityCommand } from './bridgeTypes.ts';
import { renderFoundFirstCityPanel } from '../ui/foundFirstCityPanel.ts';

const GEN = 7;
const renderFixture = JSON.parse(readFileSync(new URL('../rendering/fixtures/render-session-full.json', import.meta.url), 'utf8'));
const renderPayload = { ...structuredClone(renderFixture), sessionGeneration: GEN };

const startPlan = { playerStartHex: { x: 4, y: 3 }, playerStartCityName: 'Ateny' };
const noCityState = { sessionId: 's', cities: [], startPlan };
const withCityState = {
  sessionId: 's',
  cities: [{ id: 1, ownerId: 1, name: 'Ateny', position: { x: 4, y: 3 } }, { id: 2, ownerId: 2, name: 'Sparta', position: { x: 9, y: 9 } }],
  startPlan,
};

/** Atrapa transportu: zapisuje kolejność wywołań (engine_command / render_session). */
function fakeBackend({ reject = null, generation = GEN } = {}) {
  const log = [];
  let release = null;
  const gate = new Promise((resolve) => { release = resolve; });
  return {
    log,
    release,
    send: async (command) => {
      log.push({ call: 'send', command });
      if (reject) throw new Error(reject);
      await gate;
      return { result: { kind: 'state', state: withCityState }, sessionGeneration: generation };
    },
    renderSession: async (sessionGeneration) => {
      log.push({ call: 'render_session', sessionGeneration });
      return structuredClone(renderPayload);
    },
  };
}

test('dostępność: tylko z planem startu i bez miasta człowieka', () => {
  assert.deepEqual(foundFirstCityAvailability(noCityState), { available: true, position: { x: 4, y: 3 }, cityName: 'Ateny' });
  assert.equal(foundFirstCityAvailability(withCityState).available, false);
  assert.equal(foundFirstCityAvailability({ cities: [], startPlan: null }).available, false);
  assert.equal(foundFirstCityAvailability(undefined).available, false);
  // miasto wyłącznie AI nie odbiera akcji człowiekowi
  assert.equal(foundFirstCityAvailability({ cities: [{ ownerId: 2 }], startPlan }).available, true);
});

test('komenda bez position ma kształt {kind}; z position niesie pole', () => {
  assert.equal(JSON.stringify(foundFirstCityCommand()), '{"kind":"found_first_city"}');
  assert.deepEqual(foundFirstCityCommand({ x: 1, y: 2 }), { kind: 'found_first_city', position: { x: 1, y: 2 } });
});

test('akcja: dokładnie jedno found_first_city, potem render_session format 2 tej samej generacji', async () => {
  const backend = fakeBackend();
  const action = createFoundFirstCityAction(backend);
  const pending = action.run(noCityState, GEN);
  backend.release();
  const outcome = await pending;
  assert.deepEqual(backend.log, [
    { call: 'send', command: { kind: 'found_first_city' } },
    { call: 'render_session', sessionGeneration: GEN },
  ]);
  assert.equal(outcome.state, withCityState);
  assert.equal(outcome.sessionGeneration, GEN);
  assert.equal(outcome.rendered.sessionGeneration, GEN);
  assert.equal(action.busy, false);
});

test('akcja: jawna pozycja trafia do komendy', async () => {
  const backend = fakeBackend();
  backend.release();
  await createFoundFirstCityAction(backend).run(noCityState, GEN, { x: 5, y: 5 });
  assert.deepEqual(backend.log[0].command, { kind: 'found_first_city', position: { x: 5, y: 5 } });
});

test('akcja: podwójne kliknięcie w locie wysyła jedną komendę', async () => {
  const backend = fakeBackend();
  const action = createFoundFirstCityAction(backend);
  const first = action.run(noCityState, GEN);
  const second = action.run(noCityState, GEN);
  assert.equal(action.busy, true);
  backend.release();
  await Promise.all([first, second]);
  assert.equal(backend.log.filter((entry) => entry.call === 'send').length, 1);
  assert.equal(backend.log.filter((entry) => entry.call === 'render_session').length, 1);
});

test('akcja niedostępna, gdy gracz ma już miasto: zero wywołań', async () => {
  const backend = fakeBackend();
  const action = createFoundFirstCityAction(backend);
  await assert.rejects(action.run(withCityState, GEN), FoundFirstCityUnavailableError);
  await assert.rejects(action.run({ cities: [] }, GEN), FoundFirstCityUnavailableError);
  assert.deepEqual(backend.log, []);
});

test('odrzucenie przez silnik: bez render_session i bez ponowienia; kolejna próba to nowa akcja', async () => {
  const backend = fakeBackend({ reject: 'pole zablokowane' });
  const action = createFoundFirstCityAction(backend);
  await assert.rejects(action.run(noCityState, GEN), /pole zablokowane/);
  assert.deepEqual(backend.log.map((entry) => entry.call), ['send']);
  assert.equal(action.busy, false);
  await assert.rejects(action.run(noCityState, GEN), /pole zablokowane/);
  assert.equal(backend.log.length, 2);
});

test('odpowiedź z inną generacją sesji jest odrzucona bez render_session', async () => {
  const backend = fakeBackend({ generation: GEN + 1 });
  backend.release();
  await assert.rejects(createFoundFirstCityAction(backend).run(noCityState, GEN), /another session generation/);
  assert.deepEqual(backend.log.map((entry) => entry.call), ['send']);
});

test('render_session z inną generacją jest odrzucony', async () => {
  const backend = fakeBackend();
  backend.release();
  backend.renderSession = async () => ({ ...structuredClone(renderPayload), sessionGeneration: GEN + 1 });
  await assert.rejects(createFoundFirstCityAction(backend).run(noCityState, GEN), /another session generation/);
});

test('panel DOM: przycisk dla gracza bez miasta, klik = jedno wywołanie, potem onFounded', async () => {
  const dom = new JSDOM('<!doctype html><body></body>');
  const { document } = dom.window;
  const backend = fakeBackend();
  const action = createFoundFirstCityAction(backend);
  const founded = [];
  const panel = renderFoundFirstCityPanel(document, {
    t: translator('pl'),
    state: noCityState,
    sessionGeneration: GEN,
    action,
    isCurrent: () => true,
    onFounded: (outcome) => founded.push(outcome),
  });
  document.body.append(panel);
  const button = document.querySelector('button[data-action="found-first-city"]');
  assert.ok(button, 'przycisk „Załóż miasto” obecny');
  assert.equal(button.textContent, 'Załóż miasto');
  button.click();
  button.click();
  assert.equal(button.disabled, true);
  backend.release();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(backend.log.filter((entry) => entry.call === 'send').length, 1);
  assert.deepEqual(backend.log.map((entry) => entry.call), ['send', 'render_session']);
  assert.equal(founded.length, 1);
  assert.equal(founded[0].state, withCityState);
});

test('panel DOM: błąd silnika odblokowuje przycisk i pokazuje komunikat', async () => {
  const dom = new JSDOM('<!doctype html><body></body>');
  const { document } = dom.window;
  const backend = fakeBackend({ reject: 'pole zablokowane' });
  const panel = renderFoundFirstCityPanel(document, {
    t: translator('pl'),
    state: noCityState, sessionGeneration: GEN, action: createFoundFirstCityAction(backend),
    isCurrent: () => true, onFounded: () => assert.fail('nie powinno dojść do onFounded'),
  });
  document.body.append(panel);
  const button = document.querySelector('button');
  button.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(button.disabled, false);
  assert.match(document.querySelector('[data-role="found-first-city-status"]').textContent, /pole zablokowane/);
});

test('panel DOM: gracz z miastem nie ma przycisku, widzi nazwę miasta', () => {
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const backend = fakeBackend();
  const panel = renderFoundFirstCityPanel(document, {
    t: translator('pl'),
    state: withCityState, sessionGeneration: GEN, action: createFoundFirstCityAction(backend),
    isCurrent: () => true, onFounded: () => {},
  });
  document.body.append(panel);
  assert.equal(document.querySelector('button'), null);
  assert.match(panel.textContent, /Miasto gracza: Ateny \(4, 3\)/);
  assert.deepEqual(backend.log, []);
});

test('main.ts: panel podpięty do prezentacji sesji, render po założeniu przez presentSession', () => {
  const source = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');
  assert.match(source, /renderFoundFirstCityPanel\(document, \{/);
  assert.match(source, /renderSession: \(sessionGeneration\) => tauriTransport\.invoke<unknown>\('render_session', \{ sessionGeneration, format: 2 \}\)/);
  assert.match(source, /presentSession\(outcome\.state, outcome\.rendered, 'session-notice-founded'\)/);
});
