// i18n-panels-entry.ts — wejście harnessu `harness:i18n` (R-CLAUDE-D5-I18N-TEST-PL-EN-20261223).
// Renderuje PRAWDZIWE moduły paneli frontendu (bez kopii) i zwraca je runnerowi `i18n-panels.mjs`,
// który przełącza język PL→EN→PL w jsdom. Moduły są pakowane esbuildem razem z `src/i18n/index.ts`
// (prawdziwe `locales/*/*.ftl` przez emulację `import.meta.glob`).
//
// Każda scena opisuje, czy APLIKACJA odświeża panel po zmianie języka (`appRefresh`), z dowodem z kodu:
//   'wired' — main.ts / session wiring wywołuje ponowne czytanie tekstów (zapis w `appRefreshEvidence`);
//   'none'  — nic w aplikacji nie subskrybuje `onLanguageChange` dla tego widoku (wyjątek „stale” w pliku wyjątków).
import { t, setLanguage, onLanguageChange, availableLanguages, getLanguage } from '../../src/i18n/index.ts';
import { createLanguageSetting } from '../../src/controller/languageSetting.ts';
import { createLanguageSwitch, createSettingsPanel } from '../../src/ui/languageSwitch.ts';
import { renderFoundFirstCityPanel } from '../../src/ui/foundFirstCityPanel.ts';
import { renderRivalsPanel, civColorsFromCatalog } from '../../src/ui/rivalsPanel.ts';
import { createBottomBarHud } from '../../src/ui/bottomBarHud.ts';
import { createCityListHud } from '../../src/ui/cityListHud.ts';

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
  appRefresh: 'wired' | 'none';
  appRefreshEvidence: string;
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

export const scenes: Scene[] = [
  {
    id: 'start-language-switch',
    group: 'ekran startowy',
    module: 'ui/languageSwitch.ts (createLanguageSwitch)',
    appRefresh: 'wired',
    appRefreshEvidence: 'main.ts: refreshTranslatedViews() -> startLanguageSwitch.refresh()',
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
    appRefresh: 'wired',
    appRefreshEvidence: 'main.ts: refreshSessionView() -> settingsPanel.refresh()',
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
    appRefresh: 'wired',
    appRefreshEvidence: 'main.ts: renderFoundFirstCityPanel(..., registerRedraw) -> redraws -> refreshSessionView()',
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
    appRefresh: 'wired',
    appRefreshEvidence: 'main.ts: redraws.push(() => rivalsPanel.replaceWith(renderRivalsPanel(...))) -> refreshSessionView()',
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
    group: 'HUD',
    module: 'ui/bottomBarHud.ts (createBottomBarHud)',
    appRefresh: 'none',
    appRefreshEvidence: 'brak: żaden moduł src/ui ani main.ts nie subskrybuje onLanguageChange dla paska HUD',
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
    group: 'panel miasta',
    module: 'ui/cityListHud.ts (createCityListHud)',
    appRefresh: 'none',
    appRefreshEvidence: 'brak: żaden moduł src/ui ani main.ts nie subskrybuje onLanguageChange dla listy miast',
    mount() {
      const api = createCityListHud({ getCities: () => CITIES, onSelectCity: noop });
      api.show();
      return { root: api.el, redraw: () => api.update(), destroy: () => api.destroy() };
    },
  },
];
