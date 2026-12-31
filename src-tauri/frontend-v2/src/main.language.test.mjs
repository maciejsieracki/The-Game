// Behavioural test of the language wiring in main.ts (FC note of I18N-WYBOR-JEZYKA-A): the real entry
// point is bundled and run in jsdom against a fake Tauri; only the new-game wizard is a stub.
import { staticCatalogFixture } from './controller/staticCatalogFixture.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-lang-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(config: unknown): void { (globalThis as any).__flowConfig = config; }',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));

const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' });
const W = dom.window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Event', 'CustomEvent', 'MouseEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}

const frame = JSON.parse(readFileSync(join(root, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
const sessionState = {
  sessionId: 's-1',
  turn: 1,
  map: { width: 4, height: 6, tileCount: 24 },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: ['rivals'] },
  cities: [],
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Ateny', aiOwners: [{ ownerId: 2, civId: 'rzym', displayName: 'Rzym' }] },
};
const catalog = {
  civs: { cywilizacje: [] },
  cityNamesPools: {},
  eStartParams: {},
  uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

const calls = [];
let generation = 0;
W.__TAURI__ = {
  event: { listen: async () => () => {} },
  core: {
    async invoke(command, args) {
      calls.push([command, args]);
      if (command === 'get_language_setting') return 'pl';
      if (command === 'set_language_setting') return null;
      if (command === 'get_map_view') return { available: false, stored: null, view: '2d' };
      if (command === 'render_session') return { ...structuredClone(frame), sessionGeneration: args.sessionGeneration };
      assert.equal(command, 'engine_command');
      const { requestId, contractVersion, command: engine } = args.request;
      const response = { contractVersion, requestId, result: { kind: 'state', state: structuredClone(sessionState) } };
      if (engine.kind === 'get_static_catalog') return { ...response, staticCatalog: staticCatalogFixture() };
      if (engine.kind === 'get_new_game_catalog') return { ...response, newGameCatalog: catalog };
      if (engine.kind === 'save_game') return { ...response, sessionGeneration: generation, saveGame: '{"save":1}' };
      assert.ok(engine.kind === 'create_session' || engine.kind === 'load_game', engine.kind);
      generation += 1;
      return { ...response, sessionGeneration: generation };
    },
  },
};

async function until(what, predicate) {
  for (let i = 0; i < 400; i += 1) {
    if (predicate()) return;
    await new Promise((done) => setTimeout(done, 5));
  }
  assert.fail(`timeout: ${what} (app: ${W.document.getElementById('app').textContent.slice(0, 200)})`);
}

// Two entries so the output keeps the `src/` layout (`main.js` at its root).
// `language: null`: the application's own start language, not the Polish default of the DOM harnesses.
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});
await import(pathToFileURL(join(out, 'main.js')).href);

const $ = (selector) => W.document.querySelector(selector);
const texts = (selector) => [...W.document.querySelectorAll(selector)].map((e) => e.textContent);
function chooseLanguage(language) {
  const select = $('[data-testid="language-select"]');
  select.value = language;
  select.dispatchEvent(new W.Event('change'));
}

test('stored language is applied before the first view; the switch retranslates both views', async () => {
  await until('start screen', () => $('[data-testid="language-select"]') && W.document.documentElement.lang);
  assert.equal(W.document.documentElement.lang, 'pl');
  assert.deepEqual(texts('h1'), ['Civ The Game — nowa gra']);

  chooseLanguage('en');
  assert.equal(W.document.documentElement.lang, 'en');
  assert.deepEqual(texts('h1'), ['Civ The Game — new game']);
  assert.ok(texts('button').includes('New game'), texts('button').join('|'));
  await until('choice stored', () => calls.some(([c, a]) => c === 'set_language_setting' && a.language === 'en'));

  [...W.document.querySelectorAll('button')].find((b) => b.textContent === 'New game').click();
  await until('wizard opened', () => globalThis.__flowConfig);
  await globalThis.__flowConfig.onStart({ civId: 'grecja' });
  await until('session view', () => $('[data-role="settings"]'));
  assert.ok(texts('h1').includes('Game created'), texts('h1').join('|'));
  assert.ok(texts('p').includes('Turn: 1'), texts('p').join('|'));
  assert.ok(texts('h2').some((h) => h.startsWith('AI rivals (1)')), texts('h2').join('|'));
  assert.equal($('[data-action="found-first-city"]').textContent, 'Found city');
  const mapLabel = () => $('figure svg').getAttribute('aria-label');
  assert.match(mapLabel(), /^Map \d+ × \d+, session generation 1$/);

  const view = $('#app > section');
  const settings = $('[data-role="settings"]');
  settings.open = true;
  chooseLanguage('pl');
  assert.equal($('#app > section'), view, 'the view is retranslated in place');
  assert.equal(settings.open, true);
  assert.equal(settings.querySelector('summary').textContent, 'Ustawienia');
  assert.ok(texts('h1').includes('Gra utworzona'), texts('h1').join('|'));
  assert.ok(texts('p').includes('Tura: 1'));
  assert.ok(texts('h2').some((h) => h.startsWith('Rywale AI (1)')), texts('h2').join('|'));
  assert.equal($('[data-action="found-first-city"]').textContent, 'Załóż miasto');
  assert.match(mapLabel(), /^Mapa \d+ × \d+, generacja sesji 1$/, 'the map aria-label follows the language');
});

test('Settings stays open after the session view is rebuilt (save, then load)', async () => {
  const before = $('#app > section');
  $('[data-role="settings"]').open = true;
  const byText = (text) => [...W.document.querySelectorAll('button')].find((b) => b.textContent === text);
  byText('Zapisz grę').click();
  await until('saved', () => byText('Wczytaj grę') && !byText('Wczytaj grę').disabled);
  byText('Wczytaj grę').click();
  await until('rebuilt view', () => $('#app > section') !== before);
  assert.equal($('[data-role="settings"]').open, true);
  assert.ok(texts('p').includes('Gra wczytana.'), texts('p').join('|'));
  chooseLanguage('en');
  assert.ok(texts('p').includes('Game loaded.'), texts('p').join('|'));
});
