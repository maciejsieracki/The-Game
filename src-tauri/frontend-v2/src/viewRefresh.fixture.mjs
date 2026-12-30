// Wspólny fixture testów zachowania odświeżania widoków (main.viewRefresh*.test.mjs; nie jest testem: brak `.test.`).
// Prawdziwy punkt wejścia (src/main.ts) jest bundlowany i uruchamiany w jsdom przeciw atrapie Tauri. Jedyna atrapa
// to kreator nowej gry: zapisuje konfigurację, którą main.ts mu przekazał, żeby test mógł wywołać onCancel/onStart.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';
import { wizardCatalog } from './newGameWizard.fixture.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));

/**
 * Uruchamia aplikację. `failRender: true` = `render_session` odrzuca (ścieżka błędu startu w main.ts).
 * `failCreate: true` = `create_session` odrzuca (błąd tworzenia sesji w main.ts).
 * `showFails` = `'before-dom'` albo `'after-dom'`: PIERWSZE wywołanie `showNewGameFlow` rzuca wyjątek, przed albo po
 * dodaniu nakładki `.civ-newgame` do <body> (jak prawdziwy kreator, który dołącza nakładkę w trakcie `showNewGameFlow`).
 * `hideFails: true` = `hideNewGameFlow` rzuca zawsze (ścieżka, w której catch startButton sam nie może ukryć nakładki).
 * `importFails: true` = moduł kreatora rzuca już przy ewaluacji (`await import(...)` odrzuca; jak błąd ładowania/parsowania chunka).
 * `deferCreate: true` = `create_session` nie odpowiada, dopóki test nie wywoła `app.releaseCreate()` (wyścig: start w locie).
 * `deferCreateFails: true` (z `deferCreate`) = po `releaseCreate()` `create_session` odrzuca zamiast odpowiedzieć (błąd w locie).
 * `realWizard: true` = prawdziwy kreator (src/ui/newGameFlow.ts) z katalogiem z `newGameWizard.fixture.mjs` zamiast atrapy.
 * `answer(command, args, next)` = własna odpowiedź Rust; `next()` daje odpowiedź domyślną tego fixture.
 * Zwraca pomocniki; `cleanup()` usuwa katalog bundla.
 */
// Windows of the earlier boots of this test process. Their modules stay loaded (the ESM cache keeps every bundle), so their
// DOM stays reachable. The start screen and the wizard carry a hero image as a data URL (about 2.7–2.9 MB of base64:
// hero-intro.png 2.72 MB, hero-menu.png 2.90 MB); parse5 builds an attribute value one code point at a time, so each such
// image held in a kept window keeps a large rope of heap nodes. The earlier windows are not used again after the next boot
// (`window`/`document` are replaced), so only their image sources go.
// A test that reads the `src` of an image in an earlier window after the next boot gets an empty value; no current test does.
const earlierWindows = [];
function releaseEarlierImages() {
  for (const earlier of earlierWindows.splice(0)) {
    for (const img of earlier.document.querySelectorAll('img')) img.removeAttribute('src');
  }
}

export async function bootMain({
  failRender = false, failCreate = false, showFails = null, hideFails = false, importFails = false, deferCreate = false,
  deferCreateFails = false, realWizard = false, answer = null,
} = {}) {
  releaseEarlierImages();
  const out = mkdtempSync(join(tmpdir(), 'main-refresh-'));
  // Stan atrapy kreatora jest globalny dla procesu testowego: każde uruchomienie zaczyna od czystego stanu.
  globalThis.__showCalls = 0;
  globalThis.__flowConfig = null;
  const stub = join(out, 'newGameFlowStub.ts');
  const brokenStub = join(out, 'newGameFlowBroken.ts');
  writeFileSync(brokenStub, [
    // Błąd na poziomie modułu: `import()` odrzuca, a moduł nie dostarcza kreatora.
    "throw new Error('harness: import modułu kreatora nieudany');",
    'export function showNewGameFlow(_config: unknown): void {}',
    'export function hideNewGameFlow(): void {}',
    '',
  ].join('\n'));
  writeFileSync(stub, [
    'const g = globalThis as any;',
    'function overlay(): HTMLElement {',
    "  let el = document.querySelector('.civ-newgame') as HTMLElement | null;",
    "  if (!el) { el = document.createElement('div'); el.className = 'civ-newgame'; document.body.appendChild(el); }",
    '  return el;',
    '}',
    'export function showNewGameFlow(config: unknown): void {',
    '  g.__showCalls = (g.__showCalls ?? 0) + 1;',
    `  const first = g.__showCalls === 1;`,
    `  if (first && ${JSON.stringify(showFails)} === 'before-dom') throw new Error('harness: showNewGameFlow nieudany przed nakładką');`,
    '  overlay().style.display = \'flex\';',
    `  if (first && ${JSON.stringify(showFails)} === 'after-dom') throw new Error('harness: showNewGameFlow nieudany po nakładce');`,
    '  g.__flowConfig = config;',
    '}',
    'export function hideNewGameFlow(): void {',
    `  if (${JSON.stringify(hideFails)}) throw new Error('harness: hideNewGameFlow nieudany');`,
    '  g.__flowConfig = null;',
    "  const el = document.querySelector('.civ-newgame') as HTMLElement | null;",
    "  if (el) el.style.display = 'none';",
    '}',
    '',
  ].join('\n'));

  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' });
  const W = dom.window;
  earlierWindows.push(W);
  for (const key of ['window', 'document', 'navigator', 'localStorage', 'Event', 'CustomEvent', 'MouseEvent', 'HTMLElement', 'MutationObserver', 'Element', 'HTMLButtonElement', 'HTMLDivElement', 'KeyboardEvent', 'Node']) {
    Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
  }

  const frame = JSON.parse(readFileSync(join(root, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
  // Dwie armie gracza (ten sam kształt, co w main.cameraFocus.test.mjs), żeby lista armii miała wiersze do przewinięcia.
  const playerUnit = (id, q, r) => ({
    id, ownerId: 1, typeId: 'Zwiadowca', hex: { q, r }, ruchMax: 2, ruchLeft: 2, hp: 10, hpMax: 10, inGarnizon: false, isGeneral: false,
  });
  Object.assign(frame.frame, {
    viewer: { ownerId: 1, fogActive: true },
    owners: [{ ownerId: 1, color: 0x3b7dd8 }, { ownerId: 2, color: 0xaa0000 }],
    units: [playerUnit(11, 3, 0), playerUnit(12, 1, 1)],
  });
  const sessionState = {
    sessionId: 's-1',
    turn: 1,
    // Zaznaczona armia 11 (wiersz z klasą `selected`, badge „zaznaczona”): zaznaczenie musi przetrwać przełączenie języka.
    selectedUnitId: 11,
    units: [
      { id: 11, ownerId: 1, position: { x: 3, y: 0 }, movement: 2, movementMax: 2 },
      { id: 12, ownerId: 1, position: { x: 1, y: 1 }, movement: 2, movementMax: 2 },
    ],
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
  // `releaseCreate`: odpowiedź odroczonego `create_session` (null = brak oczekującego żądania).
  const state = { generation: 0, failRender, releaseCreate: null };
  const requests = [];
  W.__TAURI__ = {
    event: { listen: async () => () => {} },
    core: {
      async invoke(command, args) {
        calls.push(command);
        requests.push([command, args]);
        return answer ? answer(command, args, () => W.__TAURI__.core.respond(command, args)) : W.__TAURI__.core.respond(command, args);
      },
      async respond(command, args) {
        if (command === 'get_language_setting') return 'pl';
        if (command === 'set_language_setting') return null;
        if (command === 'get_map_view') return { available: false, stored: null, view: '2d' };
        if (command === 'render_session') {
          if (state.failRender) throw new Error('harness: render_session nieudany');
          return { ...structuredClone(frame), sessionGeneration: args.sessionGeneration };
        }
        assert.equal(command, 'engine_command');
        const { requestId, contractVersion, command: engine } = args.request;
        const response = { contractVersion, requestId, result: { kind: 'state', state: structuredClone(sessionState) } };
        if (engine.kind === 'get_new_game_catalog') return { ...response, newGameCatalog: realWizard ? wizardCatalog(engine) : catalog };
        if (engine.kind === 'save_game') return { ...response, sessionGeneration: state.generation, saveGame: '{"save":1}' };
        if (engine.kind === 'clear_selection') return response;
        if (engine.kind === 'create_session' && failCreate) throw new Error('harness: create_session nieudany');
        if (engine.kind === 'create_session' && deferCreate) {
          // Silnik już utworzył sesję (nowa generacja), ale odpowiedź wraca dopiero po `releaseCreate()`.
          return new Promise((resolve, reject) => {
            state.releaseCreate = () => {
              state.releaseCreate = null;
              state.generation += 1;
              if (deferCreateFails) reject(new Error('harness: create_session nieudany w locie'));
              else resolve({ ...response, sessionGeneration: state.generation });
            };
          });
        }
        assert.ok(engine.kind === 'create_session' || engine.kind === 'load_game', engine.kind);
        state.generation += 1;
        return { ...response, sessionGeneration: state.generation };
      },
    },
  };

  // Dwa wejścia, żeby wynik zachował układ `src/` (`main.js` w katalogu głównym).
  await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
    language: null,
    alias: realWizard ? [] : [{ from: join(root, 'src/ui/newGameFlow'), to: importFails ? brokenStub : stub }],
  });
  await import(pathToFileURL(join(out, 'main.js')).href);

  const $ = (selector) => W.document.querySelector(selector);
  const $$ = (selector) => [...W.document.querySelectorAll(selector)];
  const texts = (selector) => $$(selector).map((e) => e.textContent);
  const buttonByText = (text) => $$('button').find((b) => b.textContent === text);
  const until = async (what, predicate) => {
    for (let i = 0; i < 400; i += 1) {
      if (predicate()) return;
      await new Promise((done) => setTimeout(done, 5));
    }
    assert.fail(`timeout: ${what} (app: ${W.document.getElementById('app').textContent.slice(0, 200)})`);
  };
  const tick = () => new Promise((done) => setTimeout(done, 0));
  const chooseLanguage = (language) => {
    const select = $('[data-testid="language-select"]');
    select.value = language;
    select.dispatchEvent(new W.Event('change'));
  };

  return {
    W, $, $$, texts, buttonByText, until, tick, chooseLanguage, calls, requests, state,
    flow: () => globalThis.__flowConfig,
    // Odroczony `create_session` (deferCreate): czy czeka, i jego wydanie (odpowiedź silnika dociera do main.ts).
    createPending: () => state.releaseCreate !== null,
    releaseCreate: () => state.releaseCreate?.(),
    cleanup: () => rmSync(out, { recursive: true, force: true }),
  };
}

/** Oczekuje na ekran startowy (przełącznik języka gotowy). */
export async function waitStartScreen(app) {
  await app.until('start screen', () => app.$('[data-testid="language-select"]') && app.W.document.documentElement.lang);
}

/** Otwiera kreator przyciskiem „New game”, czeka na atrapę. */
export async function openWizard(app) {
  const newGame = app.$$('button').find((b) => b.textContent === 'Nowa gra' || b.textContent === 'New game');
  assert.ok(newGame, 'brak przycisku „Nowa gra”');
  newGame.focus();
  newGame.click();
  await app.until('wizard opened', () => app.flow());
}
