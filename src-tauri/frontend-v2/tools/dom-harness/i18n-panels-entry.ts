// i18n-panels-entry.ts — wejście harnessu `harness:i18n` (R-CLAUDE-D5-I18N-TEST-PL-EN-20261223).
// Renderuje PRAWDZIWE moduły paneli frontendu (bez kopii) i zwraca je runnerowi `i18n-panels.mjs`,
// który przełącza język PL→EN→PL w jsdom. Moduły są pakowane esbuildem razem z `src/i18n/index.ts`
// (prawdziwe `locales/*/*.ftl` przez emulację `import.meta.glob`).
//
// Każda scena deklaruje `appWiring`: identyfikatory wpięć, które MUSZĄ istnieć w src/main.ts (sprawdzanych statycznie
// przez i18n-panels.mjs, tabela WIRING). Scena z niepustym `appWiring` jest traktowana jako odświeżana przez aplikację
// tylko wtedy, gdy wszystkie jej wpięcia są obecne w źródle; brak wpięcia = czerwień. Pusta lista = aplikacja nie odświeża
// widoku (wyjątek „stale” w pliku wyjątków). UWAGA: to sprawdzenie tekstu źródła, nie dowód działania aplikacji w runtime.
// PIERWSZY import: katalog statyczny (uiParams) musi być zainstalowany przed modułami cityPanel (ZAŁOŻENIE P5.2-Z1).
import './i18n-panels-catalog.ts';
import { t, setLanguage, onLanguageChange, availableLanguages, getLanguage } from '../../src/i18n/index.ts';
import { createLanguageSetting } from '../../src/controller/languageSetting.ts';
import { createLanguageSwitch, createSettingsPanel } from '../../src/ui/languageSwitch.ts';
import { renderFoundFirstCityPanel } from '../../src/ui/foundFirstCityPanel.ts';
import { renderRivalsPanel, civColorsFromCatalog } from '../../src/ui/rivalsPanel.ts';
import { createBottomBarHud } from '../../src/ui/bottomBarHud.ts';
import { createCityListHud } from '../../src/ui/cityListHud.ts';
import { renderCityExitFooter } from '../../src/ui/cityPanel/k08b-rail.ts';
import { appendSectionTitleWithDetails } from '../../src/ui/cityPanel/k08b-title.ts';
import { renderBuildList } from '../../src/ui/cityPanel/k06b-kolejki.ts';
import { K06B_FN_NAMES, K06B_VALUE_NAMES, setK06bDeps } from '../../src/ui/cityPanel/k06b-deps.ts';
import { showNewGameFlow, hideNewGameFlow } from '../../src/ui/newGameFlow.ts';
import type { NewGameFlowConfig } from '../../src/ui/newGameFlow.ts';
import { createMockNewGameQueries, installNewGameQueries } from '../../src/controller/newGameQueries.ts';
import { showDiplomacyPanel, updateDiplomacyPanel, hideDiplomacyPanel } from '../../src/ui/diplomacyPanel.ts';
import { armyStatusBadge, sideListBadgeHtml } from '../../src/ui/sideListHud.css.ts';
import { createArmyListHud } from '../../src/ui/armyListHud.ts';
import { formatResourceUpkeepSummary } from '../../src/ui/cityPanel/k04-stock.ts';

/** Odpowiednik odczytu tekstów w module: `redraw` czyta teksty ponownie (w bieżącym języku). */
export interface SceneMount {
  root: HTMLElement;
  redraw: () => void;
  destroy: () => void;
}

export interface Scene {
  id: string;
  group: string;
  module: string;
  appWiring: string[];
  /**
   * Asercja PL-bajt (runda 3): każdy fragment musi wystąpić dosłownie w tekście PL przed przełączeniem języka
   * i po powrocie na PL (K6). Wartości = literały sprzed zmiany (base 5c99618) albo etykiety DTO w PL.
   */
  plExpect?: string[];
  /** Asercja EN (po odczycie modułu w EN): każdy wpis musi być dokładnym węzłem tekstu. Dla tokenów z myślnikiem detektor PL nie działa. */
  enExpect?: string[];
  mount: (doc: Document) => SceneMount;
}

export { setLanguage, onLanguageChange };

const noop = () => {};

// Fixtures: neutralne nazwy (bez polskich słów), żeby wykryć wyłącznie teksty tłumaczone przez Fluent.
const FOUND_STATE = {
  cities: [],
  startPlan: { playerStartHex: { x: 3, y: 4 }, playerStartCityName: 'Alpha' },
};
const RIVALS_STATE = {
  ownerLabels: [{ ownerId: 2, baseName: 'Alpha Polis', label: 'Alpha Polis', isCityState: true }],
  cities: [{ ownerId: 2, name: 'Alpha Polis' }],
  startPlan: {
    aiOwners: [{ ownerId: 1, civId: 'rome', displayName: 'Rival One' }],
    simplifiedDiplomacyOwners: [2],
    pendingSameTypeRivalOwnerIds: [],
  },
};
const RIVALS_COLORS = civColorsFromCatalog({ cywilizacje: [{ ikonaId: 'rome', kolorHex: '#aa3300' }] });
const CITIES = [
  { id: 'c1', name: 'Alpha', population: 3, productionName: 'Warriors', productionProgress: 8, productionMax: 20, garrison: 2, metaLine: 'Garrison: 2' },
  { id: 'c2', name: 'Beta', population: 1, productionQueueEmpty: true, garrison: 0 },
];

const testTranslate = t;
const fakeTransport = { invoke: async () => undefined } as unknown as Parameters<typeof createLanguageSetting>[0];
const languagePort = { availableLanguages, getLanguage, setLanguage };
const languageSetting = createLanguageSetting(fakeTransport, languagePort);

// K1 (runda 3): główny widok panelu miasta — `renderBuildList` (k06b-kolejki.ts) na PRAWDZIWYM module.
// Zależności `dep(…)` wstrzykuje `setK06bDeps` (jak kontroler). Atrapy dotyczą WYŁĄCZNIE zależności spoza
// renderBuildList (produkcja, katalog budynków, stos zasobów); napisy budowane przez moduł są prawdziwe.
// Ścieżki: „miasto gracza bez pozycji” (komunikat „brak budynków”) i „miasto rywala” (komunikat blokady).
// Pełna lista pozycji kolejki i podgląd epoki NIE są tu objęte (wymagają danych gry; patrz raport).
let buildListIsMe = true;
const buildListDeps: Record<string, unknown> = {};
for (const name of K06B_FN_NAMES) buildListDeps[name] = () => undefined;
Object.assign(buildListDeps, {
  el: (tag: string, cls?: string, html?: string) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html) node.innerHTML = html;
    return node;
  },
  getShowEraBuildingPreview: () => false,
  setShowEraBuildingPreview: noop,
  rerender: noop,
  isMeCity: () => buildListIsMe,
  getProd: () => ({ kolejka: [], rekrutacja: [] }),
  productionCtxForCity: () => ({}),
  buildableProduction: () => [],
  sortProductionItemsByBuildability: (items: unknown[]) => items,
  collectEraPreviewEntries: () => [],
  appendCityResourceStockStrip: noop,
});
for (const name of K06B_VALUE_NAMES) buildListDeps[name] = {};
setK06bDeps(buildListDeps);
const BUILD_CITY = { id: 'c1', ownerId: 1, name: 'Alpha', population: 1 };
const renderBuildFixture = (root: HTMLElement, me: boolean): void => {
  buildListIsMe = me;
  renderBuildList(root, BUILD_CITY as never, { buildings: [] } as never, null);
};

// K1 (runda 3): ekran nowej gry — `showNewGameFlow` (newGameFlow.ts) na prawdziwym module; katalog zapytań = atrapa
// `createMockNewGameQueries` (ten sam wzór co testy modułu), cywilizacje z fixture'a. Kreator nie ma danych gry (null).
const NEW_GAME_CIVS = [{ id: 'alpha-civ', name: 'Alpha', epokaWejscia: 'alpha-epoch', epokiStartowe: ['alpha-epoch'] }];
const newGameConfig: NewGameFlowConfig = {
  getCivs: () => NEW_GAME_CIVS,
  previewAvailable: false,
  hotSeatSupported: false,
  onStart: noop,
  onCancel: noop,
};

export const scenes: Scene[] = [
  {
    id: 'start-language-switch',
    group: 'ekran startowy',
    module: 'ui/languageSwitch.ts (createLanguageSwitch)',
    appWiring: ['lang-subscribe', 'lang-start-switch'],
    mount(doc) {
      const view = createLanguageSwitch(doc, {
        t: testTranslate,
        current: getLanguage,
        languages: availableLanguages(),
        choose: languageSetting.choose,
      });
      return { root: view.element, redraw: () => view.refresh(), destroy: noop };
    },
  },
  {
    id: 'session-settings',
    group: 'sesja: ustawienia',
    module: 'ui/languageSwitch.ts (createSettingsPanel)',
    appWiring: ['lang-subscribe', 'lang-session-view', 'session-settings-refresh'],
    mount(doc) {
      const entry = createLanguageSwitch(doc, {
        t: testTranslate,
        current: getLanguage,
        languages: availableLanguages(),
        choose: languageSetting.choose,
      });
      const panel = createSettingsPanel(doc, testTranslate, entry);
      return { root: panel.element, redraw: () => panel.refresh(), destroy: noop };
    },
  },
  {
    id: 'found-first-city',
    group: 'ekran startowy',
    module: 'ui/foundFirstCityPanel.ts (renderFoundFirstCityPanel)',
    appWiring: ['lang-subscribe', 'lang-session-view', 'session-redraws', 'found-redraw'],
    mount(doc) {
      const redraws: Array<() => void> = [];
      const el = renderFoundFirstCityPanel(doc, {
        state: FOUND_STATE,
        sessionGeneration: 1,
        action: { busy: false, run: async () => { throw new Error('harness: akcja nieuruchamiana'); } } as never,
        isCurrent: () => true,
        onFounded: noop,
        getSelectedHex: () => null,
        t: testTranslate,
        registerRedraw: (draw) => { redraws.push(draw); },
      });
      if (!el) throw new Error('found-first-city: panel nie wyrenderowany dla stanu fixture');
      const root = doc.createElement('div');
      root.append(el);
      return { root, redraw: () => { for (const draw of redraws) draw(); }, destroy: noop };
    },
  },
  {
    id: 'rivals',
    group: 'panel ogólny',
    module: 'ui/rivalsPanel.ts (renderRivalsPanel)',
    appWiring: ['lang-subscribe', 'lang-session-view', 'session-redraws', 'rivals-redraw'],
    mount(doc) {
      const root = doc.createElement('div');
      let current = renderRivalsPanel(doc, RIVALS_STATE, RIVALS_COLORS, testTranslate);
      if (!current) throw new Error('rivals: panel nie wyrenderowany dla stanu fixture');
      root.append(current);
      return {
        root,
        redraw: () => {
          const next = renderRivalsPanel(doc, RIVALS_STATE, RIVALS_COLORS, testTranslate);
          if (!current || !next) return;
          current.replaceWith(next);
          current = next;
        },
        destroy: noop,
      };
    },
  },
  {
    id: 'hud-bottom-bar',
    group: 'pasek dolny HUD',
    module: 'ui/bottomBarHud.ts (createBottomBarHud)',
    appWiring: [],
    mount() {
      const api = createBottomBarHud({
        getTurn: () => 12,
        getYearLabel: () => 'Year 1',
        getBlockingCount: () => 2,
        getBlockingTitles: () => ['Alpha', 'Beta'],
      });
      return { root: api.el, redraw: () => api.update(), destroy: () => api.destroy() };
    },
  },
  {
    id: 'city-list',
    group: 'lista miast (HUD)',
    module: 'ui/cityListHud.ts (createCityListHud)',
    appWiring: [],
    mount() {
      const api = createCityListHud({ getCities: () => CITIES, onSelectCity: noop });
      api.show();
      return { root: api.el, redraw: () => api.update(), destroy: () => api.destroy() };
    },
  },
  {
    // K1: prawdziwy moduł src/ui/cityPanel/ (stopka wyjścia z widoku miasta; bez danych gry, bez cfg).
    id: 'city-exit-footer',
    group: 'panel miasta: stopka wyjścia',
    module: 'ui/cityPanel/k08b-rail.ts (renderCityExitFooter)',
    appWiring: [],
    mount(doc) {
      const root = doc.createElement('div');
      renderCityExitFooter(root, noop);
      return {
        root,
        redraw: () => {
          root.replaceChildren();
          renderCityExitFooter(root, noop);
        },
        destroy: noop,
      };
    },
  },
  {
    // K1: prawdziwy moduł src/ui/cityPanel/ (nagłówek sekcji z przyciskiem „i szczegóły”).
    id: 'city-section-title',
    group: 'panel miasta: nagłówek sekcji',
    module: 'ui/cityPanel/k08b-title.ts (appendSectionTitleWithDetails)',
    appWiring: [],
    mount(doc) {
      const root = doc.createElement('div');
      const buildDetail = () => doc.createElement('div');
      appendSectionTitleWithDetails(root, 'Alpha', buildDetail);
      return {
        root,
        redraw: () => {
          root.replaceChildren();
          appendSectionTitleWithDetails(root, 'Alpha', buildDetail);
        },
        destroy: noop,
      };
    },
  },
  {
    // K1: główny widok panelu miasta (lista „Dostępne do budowy”), gałąź miasta gracza bez pozycji.
    id: 'city-build-list',
    group: 'panel miasta: lista budowy',
    module: 'ui/cityPanel/k06b-kolejki.ts (renderBuildList, miasto gracza)',
    appWiring: [],
    mount(doc) {
      const root = doc.createElement('div');
      renderBuildFixture(root, true);
      return { root, redraw: () => renderBuildFixture(root, true), destroy: noop };
    },
  },
  {
    // K1: ta sama funkcja, gałąź miasta rywala (komunikat o niedostępnej budowie).
    id: 'city-build-list-rival',
    group: 'panel miasta: lista budowy',
    module: 'ui/cityPanel/k06b-kolejki.ts (renderBuildList, miasto rywala)',
    appWiring: [],
    mount(doc) {
      const root = doc.createElement('div');
      renderBuildFixture(root, false);
      return { root, redraw: () => renderBuildFixture(root, false), destroy: noop };
    },
  },
  {
    // K1: ekran nowej gry (kreator) z prawdziwego src/ui/newGameFlow.ts; otwierany przez main.ts (przycisk „Nowa gra”).
    id: 'new-game-flow',
    group: 'ekran nowej gry',
    module: 'ui/newGameFlow.ts (showNewGameFlow)',
    appWiring: [],
    mount(doc) {
      installNewGameQueries(createMockNewGameQueries());
      showNewGameFlow(newGameConfig);
      const root = doc.querySelector<HTMLElement>('.civ-newgame');
      if (!root) throw new Error('new-game-flow: brak korzenia kreatora po showNewGameFlow');
      return { root, redraw: () => showNewGameFlow(newGameConfig), destroy: () => hideNewGameFlow() };
    },
  },
  {
    id: 'diplomacy-placeholder',
    group: 'dyplomacja (podgląd bez haka)',
    module: 'ui/diplomacyPanel.ts (showDiplomacyPanel, placeholder)',
    appWiring: [],
    plExpect: ['Hunowie', 'Chińczycy', 'Grecy', 'Egipcjanie'],
    mount(doc) {
      showDiplomacyPanel({});
      const root = doc.querySelector<HTMLElement>('.civ-diplo');
      if (!root) throw new Error('diplomacy-placeholder: panel nie wyrenderowany');
      return { root, redraw: () => updateDiplomacyPanel(), destroy: () => hideDiplomacyPanel() };
    },
  },
  {
    id: 'army-status-badges',
    group: 'lista armii (HUD)',
    module: 'ui/sideListHud.css.ts (armyStatusBadge + sideListBadgeHtml)',
    appWiring: [],
    plExpect: ['w garnizonie', 'ufortyfikowana w polu', 'uśpiona', 'auto-eksploracja'],
    mount(doc) {
      const root = doc.createElement('div');
      const draw = () => {
        root.innerHTML = [{ inGarnizon: true }, { ufortyfikowanyWPolu: true }, { sentry: true }, { autoExplore: true }]
          .map((entry) => {
            const badge = armyStatusBadge(entry);
            return badge ? sideListBadgeHtml(badge.text, badge.variant) : '';
          })
          .join('');
      };
      draw();
      return { root, redraw: draw, destroy: noop };
    },
  },
  {
    id: 'stock-resource-labels',
    group: 'surowce kosztu (etykiety z DTO)',
    module: 'ui/cityPanel/k04-stock.ts (stockResourceText przez formatResourceUpkeepSummary)',
    appWiring: [],
    // Etykiety DTO w PL (engine: building-cost-params.json, magazyn.etykiety); zloto = „Złoto (surowiec)” (klucz stock-resource-zloto).
    // Runda 4 (zarzut 2): braz, zelazo, cegla, ceramika, stal, wegiel — klucze stock-resource-<slug> w locales/{pl,en}/common.ftl.
    plExpect: ['−3 Drewno · −2 Kamień · −1 Złoto (surowiec) · −1 Brąz · −2 Żelazo · −1 Cegła · −1 Ceramika · −1 Stal · −4 Węgiel'],
    enExpect: ['−3 Wood · −2 Stone · −1 Gold (resource) · −1 Bronze · −2 Iron · −1 Brick · −1 Pottery · −1 Steel · −4 Coal'],
    mount(doc) {
      const root = doc.createElement('div');
      const draw = () => {
        root.textContent = formatResourceUpkeepSummary(
          { drewno: 3, kamien: 2, zloto: 1, braz: 1, zelazo: 2, cegla: 1, ceramika: 1, stal: 1, wegiel: 4 },
          {
            drewno: 'Drewno',
            kamien: 'Kamień',
            zloto: 'Złoto (surowiec)',
            braz: 'Brąz',
            zelazo: 'Żelazo',
            cegla: 'Cegła',
            ceramika: 'Ceramika',
            stal: 'Stal',
            wegiel: 'Węgiel',
          },
        );
      };
      draw();
      return { root, redraw: draw, destroy: noop };
    },
  },
  {
    // Runda 3 (zarzut 4/K6): plakietka „auto-eksploracja” w prawdziwym module armyListHud (createArmyListHud), nie sideListHud.
    id: 'army-list-autoexplore',
    group: 'lista armii (panel HUD)',
    module: 'ui/armyListHud.ts (createArmyListHud, plakietka autoExplore)',
    appWiring: [],
    plExpect: ['auto-eksploracja'],
    enExpect: ['auto-exploring'],
    mount(doc) {
      void doc;
      const entry = { id: 'u1', name: 'Alpha', unitCount: 1, hexLabel: 'Hex 3,4', status: 'autoExplore' as const, autoExplore: true };
      const api = createArmyListHud({ getArmies: () => [entry], onSelectArmy: noop });
      api.show();
      return { root: api.el, redraw: () => api.update(), destroy: () => api.destroy() };
    },
  },
];
