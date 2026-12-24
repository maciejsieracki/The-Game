import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { translator } from '../i18n/testTranslator.mjs';

const t = translator('pl');
import { createSaveLoadActions, createSaveStore, LAST_SAVE_STORAGE_KEY, NoSaveError } from './saveLoad.ts';
import { renderSaveLoadPanel } from '../ui/saveLoadPanel.ts';
import { buildRivalRows, ownerLabelsFromState, civColorsFromCatalog, renderRivalsPanel } from '../ui/rivalsPanel.ts';

const renderFixture = JSON.parse(readFileSync(new URL('../rendering/fixtures/render-session-full.json', import.meta.url), 'utf8'));
const payloadFor = (generation) => ({ ...structuredClone(renderFixture), sessionGeneration: generation });
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Atrapa transportu: log wywołań `engine_command` / `render_session`. */
function fakeBackend({ saveText = '{"save":1}', loadGeneration = 9, reject = null } = {}) {
  const log = [];
  return {
    log,
    send: async (command) => {
      log.push({ call: 'send', command });
      if (reject) throw new Error(reject);
      if (command.kind === 'save_game') return { result: { state: { turn: 3 } }, sessionGeneration: 4, saveGame: saveText };
      return { result: { state: { sessionId: 'loaded', turn: 3 } }, sessionGeneration: loadGeneration };
    },
    renderSession: async (sessionGeneration) => {
      log.push({ call: 'render_session', sessionGeneration });
      return payloadFor(sessionGeneration);
    },
  };
}
const make = (backend, storage = null) => createSaveLoadActions({ ...backend, store: createSaveStore(storage) });

test('zapis: dokładnie jedno save_game, tekst zapisu trafia do magazynu', async () => {
  const backend = fakeBackend();
  const storage = { data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } };
  const actions = make(backend, storage);
  assert.equal(actions.hasSave(), false);
  const outcome = await actions.save();
  assert.equal(outcome.bytes, '{"save":1}'.length);
  assert.deepEqual(backend.log, [{ call: 'send', command: { kind: 'save_game' } }]);
  assert.equal(actions.hasSave(), true);
  assert.equal(storage.data[LAST_SAVE_STORAGE_KEY], '{"save":1}');
});

test('zapis: podwójne kliknięcie w locie wysyła jedną komendę; odpowiedź bez saveGame to błąd', async () => {
  const backend = fakeBackend();
  const actions = make(backend);
  await Promise.all([actions.save(), actions.save()]);
  assert.equal(backend.log.filter((e) => e.call === 'send').length, 1);
  await assert.rejects(make(fakeBackend({ saveText: '' })).save(), /without the save text/);
});

test('wczytanie: jedno load_game z tekstem zapisu, potem render_session nowej generacji', async () => {
  const backend = fakeBackend({ loadGeneration: 11 });
  const actions = make(backend);
  await actions.save();
  backend.log.length = 0;
  const outcome = await actions.load();
  assert.deepEqual(backend.log, [
    { call: 'send', command: { kind: 'load_game', save: '{"save":1}' } },
    { call: 'render_session', sessionGeneration: 11 },
  ]);
  assert.equal(outcome.sessionGeneration, 11);
  assert.equal(outcome.rendered.sessionGeneration, 11);
  assert.equal(outcome.state.sessionId, 'loaded');
});

test('wczytanie bez zapisu: NoSaveError i zero wywołań; błąd silnika bez render_session i bez ponowienia', async () => {
  const empty = fakeBackend();
  await assert.rejects(make(empty).load(), NoSaveError);
  assert.deepEqual(empty.log, []);
  const store = createSaveStore(null);
  store.set('{}');
  const failing = fakeBackend({ reject: 'zapis uszkodzony' });
  const actions = createSaveLoadActions({ ...failing, store });
  await assert.rejects(actions.load(), /zapis uszkodzony/);
  assert.deepEqual(failing.log.map((e) => e.call), ['send']);
});

test('wczytanie: brak sessionGeneration lub ramka z innej generacji są odrzucone', async () => {
  const store = createSaveStore(null);
  store.set('{}');
  const noGen = { send: async () => ({ result: { state: {} } }), renderSession: async () => payloadFor(1), store };
  await assert.rejects(createSaveLoadActions(noGen).load(), /session generation number/);
  const wrong = { send: async () => ({ result: { state: {} }, sessionGeneration: 5 }), renderSession: async () => payloadFor(6), store };
  await assert.rejects(createSaveLoadActions(wrong).load(), /another session generation/);
});

test('magazyn: wyjątki Storage nie psują działania (pamięć)', () => {
  const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  const store = createSaveStore(broken);
  assert.equal(store.get(), null);
  store.set('abc');
  assert.equal(store.get(), 'abc');
});

test('panel DOM: Wczytaj wyszarzone bez zapisu; zapis → klik Wczytaj → onLoaded z nową generacją', async () => {
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const backend = fakeBackend({ loadGeneration: 12 });
  const actions = make(backend);
  const loaded = [];
  document.body.append(renderSaveLoadPanel(document, { t, actions, isCurrent: () => true, onLoaded: (o) => loaded.push(o) }));
  const save = document.querySelector('button[data-action="save-game"]');
  const load = document.querySelector('button[data-action="load-game"]');
  assert.equal(save.textContent, 'Zapisz grę');
  assert.equal(load.disabled, true);
  save.click();
  save.click();
  await flush();
  assert.equal(backend.log.filter((e) => e.call === 'send' && e.command.kind === 'save_game').length, 1);
  assert.equal(load.disabled, false);
  assert.match(document.querySelector('[data-role="save-load-status"]').textContent, /Gra zapisana/);
  load.click();
  await flush(); await flush();
  assert.equal(backend.log.filter((e) => e.command?.kind === 'load_game').length, 1);
  assert.equal(backend.log.filter((e) => e.call === 'render_session').length, 1);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].sessionGeneration, 12);
});

test('panel DOM: błąd wczytania odblokowuje przyciski i pokazuje komunikat', async () => {
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const store = createSaveStore(null);
  store.set('{}');
  const actions = createSaveLoadActions({ ...fakeBackend({ reject: 'zły zapis' }), store });
  document.body.append(renderSaveLoadPanel(document, { t, actions, isCurrent: () => true, onLoaded: () => assert.fail('nie powinno') }));
  document.querySelector('button[data-action="load-game"]').click();
  await flush();
  assert.match(document.querySelector('[data-role="save-load-status"]').textContent, /zły zapis/);
  assert.equal(document.querySelector('button[data-action="save-game"]').disabled, false);
});

// --- Rywale AI i miasta-państwa z atrapy DTO ---
const stateDto = {
  cities: [
    { ownerId: 1, name: 'Ateny' },
    { ownerId: 2, name: 'Rzym' },
    { ownerId: 2, name: 'Kapua' },
    { ownerId: 3, name: 'Sparta' },
  ],
  startPlan: {
    aiOwners: [
      { ownerId: 2, civId: 'rzym', displayName: 'Rzym' },
      { ownerId: 3, civId: 'grecja', displayName: 'Sparta' },
    ],
    simplifiedDiplomacyOwners: [3],
    pendingSameTypeRivalOwnerIds: [4],
  },
  ownerLabels: [
    { ownerId: 2, baseName: 'Rzym', label: 'Rzym', isCityState: false },
    { ownerId: 3, baseName: 'Sparta', label: 'Sparta · Grecy · miasto-państwo', isCityState: true },
    { ownerId: 4, baseName: 'Ondini', label: 'Ondini · Zulusi · miasto-państwo', isCityState: true },
    { ownerId: 'x', label: 'zły' },
    { ownerId: 5, label: 7 },
    null,
  ],
};
const civs = { cywilizacje: [
  { Cywilizacja: 'Rzym', ikonaId: 'rzym', kolorHex: '#aa2222' },
  { Cywilizacja: 'Grecja', ikonaId: 'grecja', kolorHex: 'red;background:url(x)' },
] };

test('rywale: wiersze z DTO (AI vs miasto-państwo, miasta po właścicielu, kolor tylko poprawny)', () => {
  const colors = civColorsFromCatalog(civs);
  assert.equal(colors.get('rzym'), '#aa2222');
  assert.equal(colors.has('grecja'), false, 'niepoprawny kolorHex odrzucony');
  const rows = buildRivalRows(stateDto, colors, t);
  assert.deepEqual(rows.map((r) => [r.ownerId, r.kind, r.cityNames, r.color]), [
    [2, 'ai', ['Rzym', 'Kapua'], '#aa2222'],
    [3, 'city-state', ['Sparta'], undefined],
    [4, 'city-state', [], undefined],
  ]);
  assert.deepEqual(buildRivalRows({ cities: [], startPlan: null }, colors, t), []);
});

test('rywale: stan bez ownerLabels (stary sejw) zachowuje zapasową nazwę', () => {
  const legacy = { ...stateDto, ownerLabels: undefined };
  const rows = buildRivalRows(legacy, new Map(), t);
  assert.equal(rows.find((r) => r.ownerId === 4).name, 'Miasto-państwo 4');
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const items = [...renderRivalsPanel(document, legacy, new Map(), t).querySelectorAll('li')];
  assert.match(items[2].textContent, /Miasto-państwo 4 — miasto-państwo, jeszcze bez miast/);
});

test('rywale: ownerLabels walidowane w runtime (zły typ, duplikat, zbyt długa etykieta)', () => {
  const map = ownerLabelsFromState([
    { ownerId: 1, label: ' A ' }, { ownerId: 1, label: 'B' }, { ownerId: 2, label: 'x'.repeat(500) },
    { ownerId: 1.5, label: 'C' }, { ownerId: 3, label: '' }, 'junk',
  ]);
  assert.deepEqual([...map], [[1, { label: 'A', isCityState: false }]]);
  assert.equal(ownerLabelsFromState('nope').size, 0);
});

test('rywale: panel DOM renderuje listę z atrapy DTO; brak rywali = brak sekcji', () => {
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const panel = renderRivalsPanel(document, stateDto, civColorsFromCatalog(civs), t);
  document.body.append(panel);
  assert.match(panel.querySelector('h2').textContent, /Rywale AI \(1\) i miasta-państwa \(2\)/);
  const items = [...document.querySelectorAll('li')];
  assert.equal(items.length, 3);
  assert.match(items[0].textContent, /Rzym — rywal AI, miasta: Rzym, Kapua/);
  assert.match(items[1].textContent, /Sparta · Grecy · miasto-państwo, miasta: Sparta/);
  assert.doesNotMatch(items[1].textContent, /miasto-państwo — miasto-państwo/);
  assert.match(items[2].textContent, /Ondini · Zulusi · miasto-państwo, jeszcze bez miast/);
  assert.doesNotMatch(items[2].textContent, /Miasto-państwo 4/);
  assert.equal(items[0].querySelector('[data-role="rival-color"]').style.color, 'rgb(170, 34, 34)');
  assert.equal(renderRivalsPanel(document, { cities: [], startPlan: { aiOwners: [] } }, new Map(), t), null);
});

test('main.ts: zapis/wczytanie i rywale podpięte do prezentacji sesji', () => {
  const source = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');
  assert.match(source, /renderRivalsPanel\(document, state, civColors, t, tryT\)/);
  assert.match(source, /renderSaveLoadPanel<SessionState>\(document, \{/);
  assert.match(source, /presentSession\(outcome\.state, outcome\.rendered, 'session-notice-loaded'\)/);
  assert.match(source, /activeGeneration = outcome\.sessionGeneration;/);
});
