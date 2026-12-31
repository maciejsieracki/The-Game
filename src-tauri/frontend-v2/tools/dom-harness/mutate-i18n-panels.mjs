#!/usr/bin/env node
/**
 * mutate-i18n-panels.mjs — mutacje harnessu `harness:i18n:mutate` (K5: co najmniej 3 mutacje muszą go czerwienić).
 *
 * Każda mutacja działa na KOPII drzewa (`src/`, wejście harnessu, `locales/`) w katalogu tymczasowym;
 * oryginał w repo nie jest ruszany. Podmiana musi trafić dokładnie raz (inaczej mutacja jest błędna).
 * Oczekiwane: `i18n-panels.mjs --root <kopia>` kończy się kodem 1 (FAIL), nie 2 (błąd harnessu).
 *
 * Mutacje:
 *   M1 usunięty klucz en           — locales/en/common.ftl: `language-label` (przełącznik języka na ekranie startowym);
 *   M2 podpis przełącznika w refresh() — src/ui/languageSwitch.ts: refresh() nie ustawia już podpisu. refresh() wołane
 *                                    jest też przy konstrukcji, więc znika podpis w całości (nie tylko „ponowny odczyt”);
 *   M3 tekst na sztywno po polsku  — src/ui/foundFirstCityPanel.ts: przycisk „Załóż miasto” jako literał PL;
 *   M4 wpięcie aplikacji usunięte  — src/main.ts: usunięte `onLanguageChange(refreshTranslatedViews);` (wiring sprawdzany statycznie).
 *                                    Harness z samym modułem tego NIE wykryje — czerwień daje wyłącznie sprawdzenie WIRING.
 *   M5 wpięcie aplikacji usunięte  — src/main.ts: usunięte `refreshSessionView();` z refreshTranslatedViews (sprawdzane statycznie).
 *   M6 tekst na sztywno w prawdziwym module cityPanel — src/ui/cityPanel/k08b-rail.ts: stopka „Wróć na mapę” jako literał PL
 *                                    (scena city-exit-footer; w EN po odczycie zostaje polski tekst bez wyjątku).
 *   M7 wpięcie odświeżania przy wyjątku „stale” — src/main.ts: refreshTranslatedViews wywołuje renderBuildList (wzorzec
 *                                    STALE_REFRESH_PROBES dla city-build-list); wyjątki „stale” tej sceny nadal istnieją → czerwień (K3, zarzut 2).
 *   M21 wpięcie odświeżania listy armii usunięte — src/main.ts: refreshSessionView bez focusPanels.redraw() (WIRING „focus-panels-redraw”, scena army-list-autoexplore).
 *   M22 widok klasy N zamontowany w main.ts — src/main.ts: import createBottomBarHud (guard K2: SCENE_MOUNT w i18n-panels.mjs, scena hud-bottom-bar).
 *   M28 plakietka „w garnizonie” produkcyjnego armyListHud jako literał PL; M29 podpowiedź title „uśpiona” jako literał PL
 *       (scena army-list-status-badges, runda 4 zarzut 1).
 * Mutacje ZACHOWANIA (check: 'behaviour', ODSWIEZANIE-WIDOKOW, wariant B) — sprawdzane `node --test` na kopii, nie harnessem:
 *   M23 blokada ekranu startowego nie zakładana (startLock.lock); M24 blokada nie zdejmowana przy anulowaniu;
 *   M25 keepViewState nie przywraca przewinięcia i fokusu (K3); M26 nasłuch języka narasta przy każdym odświeżeniu (K4);
 *   M27 dodatkowe invoke przy zmianie języka (K4).
 *   M31 widok „zaimportowany, niepokazywany” wywołany przez plik, który już go importuje (guard K2 tego nie widzi, licznik
 *       wywołań w main.cityPanel.test.mjs tak); M32 panel miasta bez odświeżenia po zmianie języka. Pole `redTest` = jedyny
 *       uruchamiany test: na kopii bez mutacji musi być zielony, a po mutacji czerwony.
 * M30 (harness) nowy importer widoku z listy importedNotShown (guard K2: lista importerów jest dokładna).
 * Kopia zawiera: src/, wejście i katalog statyczny harnessu, build.mjs (node_modules przez symlink),
 * rust-port/engine/data/ui-params.json, locales/.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const FRONT = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const REPO_LOCALES = resolve(FRONT, '../../locales');
const RUNNER = fileURLToPath(new URL('./i18n-panels.mjs', import.meta.url));
const ENTRY_REL = 'tools/dom-harness/i18n-panels-entry.ts';
const CATALOG_REL = 'tools/dom-harness/i18n-panels-catalog.ts';
const EXCEPTIONS_SRC = fileURLToPath(new URL('./i18n-panels.exceptions.json', import.meta.url));
const UI_PARAMS_SRC = resolve(FRONT, '../../rust-port/engine/data/ui-params.json');
// Testy zachowania odświeżania (R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW, K3/K4/blokada): uruchamiane w kopii drzewa.
const BEHAVIOUR_TESTS = ['viewRefresh.test.mjs', 'main.viewRefresh.test.mjs', 'main.viewRefresh.error.test.mjs'];

const CITY_PANEL_TEST = 'main.cityPanel.test.mjs';

const MUTATIONS = [
  {
    id: 'M1',
    title: 'usunięty klucz en (language-label)',
    file: 'locales/en/common.ftl',
    from: 'language-label = Language\n',
    to: '',
  },
  {
    id: 'M2',
    title: 'przełącznik języka: refresh() bez podpisu (refresh wołane też przy konstrukcji)',
    file: 'src/ui/languageSwitch.ts',
    from: "    caption.textContent = options.t('language-label');\n",
    to: '',
  },
  {
    id: 'M4',
    title: 'wpięcie aplikacji usunięte (main.ts: onLanguageChange(refreshTranslatedViews))',
    file: 'src/main.ts',
    from: '  onLanguageChange(refreshTranslatedViews);\n',
    to: '',
  },
  {
    id: 'M5',
    title: 'wpięcie aplikacji usunięte (main.ts: refreshTranslatedViews bez refreshSessionView())',
    file: 'src/main.ts',
    from: '    refreshSessionView();\n',
    to: '',
  },
  {
    id: 'M3',
    title: 'tekst na sztywno po polsku (przycisk „Załóż miasto”)',
    file: 'src/ui/foundFirstCityPanel.ts',
    from: "    button.textContent = t('found-city-button');\n",
    to: "    button.textContent = 'Załóż miasto';\n",
  },
  {
    id: 'M6',
    title: 'tekst na sztywno po polsku w prawdziwym module panelu miasta (stopka: „Wróć na mapę”)',
    file: 'src/ui/cityPanel/k08b-rail.ts',
    // Kontekst `data-city-exit` odróżnia stopkę od identycznej linii w renderCivMapChrome (druga podmiana trafiałaby 2×).
    from: "data-city-exit title=\"${t('k08b-rail-wroc-na-mape-swiata')}\">` +\n    `<span class=\"civ-v-exit-ic\">${cityPanelBrandIcon('menu-exit', 24)}</span>` +\n    `<span>${t('k08b-rail-wroc-na-mape')}</span>` +\n",
    to: "data-city-exit title=\"${t('k08b-rail-wroc-na-mape-swiata')}\">` +\n    `<span class=\"civ-v-exit-ic\">${cityPanelBrandIcon('menu-exit', 24)}</span>` +\n    `<span>Wróć na mapę</span>` +\n",
  },
  {
    id: 'M7',
    title: 'wpięcie odświeżania w main.ts przy wyjątkach „stale” (renderBuildList w refreshTranslatedViews)',
    file: 'src/main.ts',
    from: '    startLanguageSwitch.refresh();\n',
    to: '    startLanguageSwitch.refresh();\n    renderBuildList(document.body, null, null, null);\n',
  },
  {
    id: 'M8',
    title: 'cofnięte tłumaczenie nazwy nacji zastępczej (diplomacyPanel) — literał PL',
    file: 'src/ui/diplomacyPanel.ts',
    from: "{ get civ() { return tx('dpl-hunowie'); },",
    to: "{ civ: 'Hunowie',",
  },
  {
    id: 'M9',
    title: 'cofnięte tłumaczenie plakietki „uśpiona” (sideListHud) — literał PL',
    file: 'src/ui/sideListHud.css.ts',
    from: "tx('alhd-uspiona')",
    to: "'uśpiona'",
  },
  {
    id: 'M10',
    title: 'cofnięte tłumaczenie etykiety surowca z DTO (tile-resource, k04-stock) — brak klucza',
    file: 'src/ui/cityPanel/k04-stock.ts',
    from: 'const fromTile = dataText(tryT, `tile-resource-${slug}`, fromDto);',
    to: 'const fromTile = fromDto;',
  },
  {
    id: 'M12',
    title: 'cofnięte tłumaczenie plakietki „auto-eksploracja” w armyListHud (literał PL, r3)',
    file: 'src/ui/armyListHud.ts',
    from: "autoExplore: { get text() { return t('alhd-auto-eksploracja'); }, variant: 'blue' },",
    to: "autoExplore: { text: 'auto-eksploracja', variant: 'blue' },",
  },
  {
    id: 'M11',
    title: 'cofnięte tłumaczenie surowca zloto (klucz stock-resource-zloto, k04-stock) — etykieta DTO po polsku w EN',
    file: 'src/ui/cityPanel/k04-stock.ts',
    from: 'return dataText(tryT, `stock-resource-${slug}`, fromTile);',
    to: 'return fromTile;',
  },
  {
    id: 'M13',
    title: 'usunięty klucz en stock-resource-braz (Brąz) — etykieta DTO po polsku w EN (zarzut 2, r4)',
    file: 'locales/en/common.ftl',
    from: 'stock-resource-braz = Bronze\n',
    to: '',
  },
  {
    id: 'M14',
    title: 'cofnięte tłumaczenie surowca w buildingStockCostChipsHtml (k04-stock.ts:108–111) — etykieta DTO (r4, zarzut 1)',
    file: 'src/ui/cityPanel/k04-stock.ts',
    from: 'const label = stockResourceText(k, stockLabels);',
    to: 'const label = stockLabels[k] ?? k;',
  },
  {
    id: 'M15',
    title: 'cofnięte tłumaczenie surowca w pasku miasta (appendCityResourceStockStripK04b, k04b-stock.ts:38) — etykieta DTO (r4, zarzut 1)',
    file: 'src/ui/cityPanel/k04b-stock.ts',
    from: 'const label = stockResourceText(e.k, stockLabels);',
    to: 'const label = stockLabels[e.k] ?? e.k;',
  },
  {
    id: 'M16',
    title: 'cofnięte tłumaczenie surowca w pasku rekrutacji (appendRecruitMilitaryResourceStripK04b, k04b-stock.ts:101) — etykieta DTO (r4, zarzut 1)',
    file: 'src/ui/cityPanel/k04b-stock.ts',
    from: 'const label = stockResourceText(key, input.stockLabels);',
    to: 'const label = input.stockLabels[key] ?? key;',
  },
  {
    id: 'M17',
    title: 'cofnięte tłumaczenie surowca w tytule przycisku budowy (appendBuildActionButtonsK04b, k04b-queue.ts:131) — etykieta DTO (r4, zarzut 1)',
    file: 'src/ui/cityPanel/k04b-queue.ts',
    from: '${v} ${stockResourceText(k, ctx.stockLabels)}',
    to: '${v} ${ctx.stockLabels[k] ?? k}',
  },
  {
    id: 'M18',
    title: 'cofnięte tłumaczenie surowca w regułach K05A (k05a-fundament.ts:134) — etykieta DTO po polsku w EN (r5, F2)',
    file: 'src/ui/cityPanel/k05a-fundament.ts',
    from: "stockResourceLabel: (key) => stockResourceText(key, { [key]: dtoOwn<string>(dto?.stockResourceLabelByKey, key) ?? engRules.stockResourceLabel(key) }),",
    to: "stockResourceLabel: (key) => dtoOwn<string>(dto?.stockResourceLabelByKey, key) ?? engRules.stockResourceLabel(key),",
  },
  {
    id: 'M19',
    title: 'cofnięte tłumaczenie surowca w panelu imperium (empireDetailPanel.ts:62) — etykieta z katalogu po polsku w EN (r5, F2)',
    file: 'src/ui/empireDetailPanel.ts',
    from: 'const stockResourceLabel = (key: string): string => stockResourceText(key, staticCatalog().labels.stockResourceLabels);',
    to: 'const stockResourceLabel = (key: string): string => staticCatalog().labels.stockResourceLabels[key] ?? key;',
  },
  {
    id: 'M20',
    title: 'reverted resource translation in the building card (buildingAdapter.ts:202) — DTO label in Polish in EN (r5, F2)',
    file: 'src/ui/entityCards/buildingAdapter.ts',
    from: 'const stockResourceLabel = (k: string): string => stockResourceText(k, rules?.resourceLabels ?? {});',
    to: 'const stockResourceLabel = (k: string): string => rules?.resourceLabels?.[k] ?? k;',
  },
  {
    id: 'M21',
    title: 'wpięcie odświeżenia listy armii usunięte (main.ts: refreshSessionView bez keepViewState(…, focusPanels.redraw()); scena army-list-autoexplore)',
    file: 'src/main.ts',
    from: "      keepViewState(document.querySelector<HTMLElement>('.civ-army-list-hud'), () => focusPanels.redraw());\n",
    to: '',
  },
  // Mutacje ZACHOWANIA (K3, K4, blokada): sprawdzane testami node --test na kopii drzewa (check: 'behaviour'),
  // nie harnessem jsdom. Oczekiwane: co najmniej jeden test czerwony (kod ≠ 0).
  {
    id: 'M23',
    title: 'blokada ekranu startowego nie zakładana przy otwarciu kreatora (main.ts: startLock.lock())',
    check: 'behaviour',
    file: 'src/main.ts',
    from: '      startLock.lock();\n',
    to: '',
  },
  {
    id: 'M24',
    title: 'blokada nie zdejmowana przy anulowaniu kreatora (main.ts: onCancel bez startLock.unlock())',
    check: 'behaviour',
    file: 'src/main.ts',
    from: '          closeWizard();\n          newGame.disabled = false;\n',
    to: '          flow?.hideNewGameFlow();\n          flow = null;\n          newGame.disabled = false;\n',
  },
  {
    id: 'M25',
    title: 'przywracanie przewinięcia i fokusu wyłączone (viewRefresh.ts: keepViewState nie przywraca stanu po przerysowaniu)',
    check: 'behaviour',
    file: 'src/viewRefresh.ts',
    from: '  redraw();\n\n  for (const { path, top } of scrolled) {\n',
    to: '  redraw();\n  if (scrolled.length >= 0) return;\n\n  for (const { path, top } of scrolled) {\n',
  },
  {
    id: 'M26',
    title: 'nasłuch języka dokładany przy każdym odświeżeniu sesji (K4: narastanie nasłuchów; main.ts: refreshSessionView)',
    check: 'behaviour',
    file: 'src/main.ts',
    from: "      keepViewState(document.querySelector<HTMLElement>('.civ-army-list-hud'), () => focusPanels.redraw());\n",
    to: "      keepViewState(document.querySelector<HTMLElement>('.civ-army-list-hud'), () => focusPanels.redraw());\n"
      + "      onLanguageChange(() => { app.dataset.refreshes = String(Number(app.dataset.refreshes ?? 0) + 1); });\n",
  },
  {
    id: 'M27',
    title: 'dodatkowe invoke przy zmianie języka (K4: zero invoke poza zapisem; main.ts: refreshTranslatedViews)',
    check: 'behaviour',
    file: 'src/main.ts',
    from: '    document.documentElement.lang = getLanguage();\n',
    to: "    document.documentElement.lang = getLanguage();\n    void tauriTransport.invoke<unknown>('get_map_view');\n",
  },
  {
    id: 'M22',
    title: 'widok klasy N zamontowany w main.ts (import createBottomBarHud; guard K2 w i18n-panels.mjs)',
    file: 'src/main.ts',
    from: "import { availableLanguages, getLanguage, onLanguageChange, setLanguage, t, tryT } from './i18n';\n",
    to: "import { availableLanguages, getLanguage, onLanguageChange, setLanguage, t, tryT } from './i18n';\nimport { createBottomBarHud } from './ui/bottomBarHud';\n",
  },
  {
    id: 'M28',
    title: 'cofnięte tłumaczenie plakietki „w garnizonie” w produkcyjnym armyListHud (ARMY_STATUS_BADGE, literał PL; r4, zarzut 1)',
    file: 'src/ui/armyListHud.ts',
    from: "garrison: { get text() { return t('alhd-w-garnizonie'); }, variant: 'gold' },",
    to: "garrison: { get text() { return 'w garnizonie'; }, variant: 'gold' },",
  },
  {
    id: 'M29',
    title: 'cofnięta podpowiedź title wiersza „uśpiona” w produkcyjnym armyListHud (literał PL; r4, zarzut 1)',
    file: 'src/ui/armyListHud.ts',
    from: "t('alhd-uspiona-rozkaz-ruchu-ja')",
    to: "'uśpiona; rozkaz ruchu ją obudzi'",
  },
  {
    id: 'M30',
    title: 'panel miasta importuje listę budowy (cityPanelSections.ts: import renderBuildList; guard K2, importedNotShown)',
    file: 'src/controller/cityPanelSections.ts',
    from: "import { ensureCityPanelStyles } from '../ui/cityPanel/k02-styles';\n",
    to: "import { ensureCityPanelStyles } from '../ui/cityPanel/k02-styles';\nimport { renderBuildList } from '../ui/cityPanel/k06b-kolejki';\n",
  },
  {
    id: 'M31',
    title: 'panel miasta wywołuje listę budowy bez nowego importu (k09a-rerender.ts: rerender; licznik wywołań importedNotShown)',
    check: 'behaviour',
    tests: [CITY_PANEL_TEST],
    redTest: 'the views that harness:i18n calls "imported, not shown" are never called by the panel',
    file: 'src/ui/cityPanel/k09a-rerender.ts',
    from: '  const refresh = getK07aUxSectionRefresh();\n',
    to: "  const refresh = getK07aUxSectionRefresh();\n  try { renderBuildList(document.createElement('div'), null as never, null, null); } catch { /* mutacja */ }\n",
  },
  {
    id: 'M32',
    title: 'panel miasta nieodświeżany po zmianie języka (main.ts: refreshSessionView bez cityPanelHost.redraw())',
    check: 'behaviour',
    tests: [CITY_PANEL_TEST],
    redTest: 'a new language changes every text of the open panel at once, in every tab, and back',
    file: 'src/main.ts',
    from: '      cityPanelHost.redraw();\n',
    to: '',
  },
];

const only = process.argv.slice(2).filter((a) => a.startsWith('M'));
const selected = only.length ? MUTATIONS.filter((m) => only.includes(m.id)) : MUTATIONS;
let worst = 0;
for (const m of selected) {
  const tmp = mkdtempSync(join(tmpdir(), `i18n-mut-${m.id}-`));
  try {
    const copyFront = join(tmp, 'src-tauri/frontend-v2');
    mkdirSync(join(copyFront, 'tools/dom-harness'), { recursive: true });
    cpSync(join(FRONT, 'src'), join(copyFront, 'src'), { recursive: true });
    cpSync(join(FRONT, ENTRY_REL), join(copyFront, ENTRY_REL));
    cpSync(join(FRONT, CATALOG_REL), join(copyFront, CATALOG_REL)); // instalacja katalogu (pierwszy import wejścia)
    cpSync(UI_PARAMS_SRC, join(tmp, 'rust-port/engine/data/ui-params.json')); // ../../../../rust-port/... z tools/dom-harness
    cpSync(REPO_LOCALES, join(tmp, 'locales'), { recursive: true });
    // Testy zachowania importują build.mjs i jsdom/esbuild z node_modules: kopia dostaje oba (symlink, bez kopiowania).
    cpSync(join(FRONT, 'tools/dom-harness/build.mjs'), join(copyFront, 'tools/dom-harness/build.mjs'));
    symlinkSync(join(FRONT, 'node_modules'), join(copyFront, 'node_modules'), 'dir');
    if (m.tests?.includes(CITY_PANEL_TEST)) {
      // Dane, które ten test czyta spoza src/.
      cpSync(EXCEPTIONS_SRC, join(copyFront, 'tools/dom-harness/i18n-panels.exceptions.json'));
      cpSync(join(FRONT, '../src/gpu3d'), join(tmp, 'src-tauri/src/gpu3d'), { recursive: true });
      cpSync(join(FRONT, '../../gra/data/ui-params.json'), join(tmp, 'gra/data/ui-params.json'));
    }

    const target = m.file.startsWith('locales/') ? join(tmp, m.file) : join(copyFront, m.file);
    const original = readFileSync(target, 'utf8');
    const hits = original.split(m.from).length - 1;
    if (hits !== 1) {
      console.log(`${m.id}: BŁĄD MUTACJI — podmiana trafia ${hits} razy w ${m.file}`);
      worst = Math.max(worst, 2);
      continue;
    }
    // Testy zachowania (node --test) na kopii: któryś test MUSI być czerwony.
    const namePattern = m.redTest ? [`--test-name-pattern=^${m.redTest.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`] : [];
    const runTests = () => spawnSync(process.execPath, ['--test', ...namePattern, ...(m.tests ?? BEHAVIOUR_TESTS).map((f) => join('src', f))], { encoding: 'utf8', cwd: copyFront });
    if (m.redTest && runTests().status !== 0) {
      console.log(`${m.id}: BŁĄD MUTACJI — test „${m.redTest}” jest czerwony już bez mutacji`);
      worst = Math.max(worst, 2);
      continue;
    }
    writeFileSync(target, original.replace(m.from, m.to));

    if (m.check === 'behaviour') {
      const run = runTests();
      const red = run.status !== 0;
      const verdict = red ? 'CZERWONY (oczekiwane)' : 'ZIELONY — testy zachowania NIE wykryły mutacji';
      const firstFail = (`${run.stdout}\n${run.stderr}`.split('\n').find((l) => /^\s*not ok /.test(l)) ?? '').trim();
      console.log(`${m.id} ${m.title}: ${verdict}`);
      if (firstFail) console.log(`   ${firstFail.slice(0, 220)}`);
      if (!red) worst = Math.max(worst, 1);
      continue;
    }

    const run = spawnSync(process.execPath, [RUNNER, '--root', copyFront], { encoding: 'utf8', cwd: FRONT });
    const verdict = run.status === 1 ? 'CZERWONY (oczekiwane)' : run.status === 0 ? 'ZIELONY — harness NIE wykrył mutacji' : `błąd harnessu (kod ${run.status})`;
    const firstFail = (run.stdout.split('\n').find((l) => l.startsWith('  - ')) ?? '').trim();
    console.log(`${m.id} ${m.title}: ${verdict}`);
    if (firstFail) console.log(`   ${firstFail.slice(0, 220)}`);
    if (run.status !== 1) worst = Math.max(worst, run.status === 0 ? 1 : 2);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
process.exitCode = worst;
