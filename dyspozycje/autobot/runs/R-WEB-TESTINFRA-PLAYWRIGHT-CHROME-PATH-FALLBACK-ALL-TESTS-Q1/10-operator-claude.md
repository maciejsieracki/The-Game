STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-WEB-TESTINFRA-PLAYWRIGHT-CHROME-PATH-FALLBACK-ALL-TESTS-Q1
GOAL: jeden wspólny wybór binarki Chromium dla testów live (gra/tools/_chrome-path.cjs) z kolejnością PLAYWRIGHT_CHROMIUM_EXECUTABLE -> CHROME_PATH -> CHROMIUM_PATH -> /opt/pw-browsers/chromium-<wersja> -> /usr/bin/google-chrome -> /usr/bin/chromium -> domyślny Playwright; przepięcie testów używających wyłącznie zmiennej środowiskowej, mechanicznie, bez zmian asercji.
BAZA: d16e1d04497b39412922bf79c0cab8e95b3fd1da (origin/main)
ZMIANY/COMMIT: allowlista zachowana (gra/tools/** tylko launcher; runs/<ID>/** tylko ten raport). Gra (gra/src, gra/data) bez zmian.
- gra/tools/_chrome-path.cjs: nowa kolejność, wykrywanie najnowszego /opt/pw-browsers/chromium-<N>/chrome-linux64/chrome, parametry wstrzykiwalne do testu (env, exists, pwRoot, readdir).
- gra/tools/chrome-path-helper-test.cjs (NOWY): 9 asercji kolejności i fallbacków.
- 24 testy przepięte mechanicznie: `process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE` -> `(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || require('./_chrome-path.cjs').resolveChromePath())` (zmienna nadal ma pierwszeństwo; literały `|| '/opt/pw-browsers/chromium'` zostawione bez zmian). Lista: ai-plus10-wizard-ui-test, army-auto-recruit-general-live-test, army-auto-recruit-general-ui-test, army-panel-general-label-multiselect-live-test, army-panel-general-label-multiselect-test, army-panel-recruit-remove-test, army-split-panel-scroll-grid-test, autowyzywienie-stan-przycisku-test, diplo-truce-saveload-live-test, empire-army-city-recruit-no-inner-scroll-test, empire-recruit-all-live-test, empire-recruit-live-test, empire-recruit-panel-no-inner-scroll-test, empire-stockpile-toggle-style-test, hunting-camp-hill-no-flatten-test, iron-commander-stack-wait-live-test, newgame-adv-tooltip-test, newgame-menu-reorder-layout-test, newgame-prefs-notice-reset-test, newgame-settings-layout-reposition-test, recruit-list-order-by-era-test, recruit-reset-close-and-siege-visibility-test, tartak-wzgorze-las-real-render-test, ui-resource-chip-no-raw-html-test.
- Testy, które już korzystały z helpera (np. newgame-adv-apply-btn-test, world-detail-wizard-live-test, newgame-defaults-test), nie były zmieniane.
- Razem: 25 plików zmodyfikowanych + 1 nowy.
- Uwaga: grep w bazie wykazał 44 pliki zawierające PLAYWRIGHT_CHROMIUM_EXECUTABLE (dispatch podawał ~44 jako liczbę testów „samego env”). Przepięte zostało 24 (wzorzec env bez helpera); 20 pozostałych już wołało resolveChromePath() (wzorzec `env || (require helper || literal)`), nie zmieniane. Po zmianie w gra/tools pozostają 46 plików z tą nazwą zmiennej (w tym dwa nowe/komentarze i pliki już przepięte).

TESTY:
1. Syntaks: `node --check` na wszystkich tools/*.cjs – jedyne błędy w tools/pangea-step-diag.cjs i tools/river-render-diag.cjs, oba przedistniejące (nie dotknięte przez ten temat; pliku nie zmieniałem).
2. Typecheck: `npx tsc --noEmit` w gra/ -> exit 2, 1 błąd: src/ui/eventViewport.ts(38,24) TS2488 (NodeListOf iterator). Plik poza zakresem tematu, nie zmieniany; błąd przedistniejący w bazie d16e1d044 (zmiany tematu dotyczą wyłącznie tools/).
3. Regresja helpera: `node tools/chrome-path-helper-test.cjs` -> SUMMARY pass=9 fail=0 (exit 0).
4. Mutacja: wycięcie kroku fallbacku /opt/pw-browsers z kopii helpera (scratchpad) -> test "fallback: brak env -> /opt/pw-browsers" FAIL, SUMMARY pass=8 fail=1 (test wykrywa usunięcie fallbacku).
5. Dowód przed/po (8 testów live, uruchomione headless z gra/; przed = archiwum bazy d16e1d044 w osobnym katalogu, po = worktree; zmienna PLAYWRIGHT_CHROMIUM_EXECUTABLE nieustawiona w sandboxie):

| test | przed (exit / wynik) | po (exit / wynik) |
|---|---|---|
| newgame-adv-apply-btn-test | 0 / WYNIK 87 OK, 0 FAIL | 0 / WYNIK 87 OK, 0 FAIL |
| world-detail-wizard-live-test | 0 / WYNIK 14 OK, 0 FAIL | 0 / WYNIK 14 OK, 0 FAIL |
| empire-recruit-all-live-test | 0 / 29 passed, 0 failed | 0 / 29 passed, 0 failed |
| army-auto-recruit-general-live-test | 1 / 14 passed, 3 failed (L11 zapis gry udany, L12 generał przywrócony) | 1 / 14 passed, 3 failed (te same) — przedistniejące, nie związane z przeglądarką |
| diplo-truce-saveload-live-test | 1 / faza load: „Target page, context or browser has been closed” | 1 / ta sama faza, ten sam błąd — przedistniejące, nie związane z launcherem |
| newgame-prefs-notice-reset-test | 1 / FATAL browserType.launch: brak /opt/pw-browsers/chromium_headless_shell-1228 (WYNIK 0 OK, 1 FAIL) | 0 / WYNIK 41 OK, 0 FAIL — PRZEJŚCIE (test padał z powodu braku przeglądarki) |
| ui-resource-chip-no-raw-html-test | 0 / 9 PASS, 0 FAIL | 0 / 9 PASS, 0 FAIL |
| recruit-list-order-by-era-test | 2 / błąd buildu esbuild: brak loadera .webp (src/assets/events/*.webp) | 2 / ten sam błąd buildu — przedistniejące, nie związane z launcherem |

Wynik: jeden test z przepięcia przeszedł z czerwonego na zielony (newgame-prefs-notice-reset-test); żaden zielony nie zczerwieniał; trzy czerwone (army-auto-recruit-general-live, diplo-truce-saveload-live, recruit-list-order-by-era) są czerwone z innego powodu i pozostają bez zmian.
Pozostałe 16 przepiętych testów NIE uruchomione w tym przebiegu – NIE ZMIERZONO (brak czasu/limitu; wszystkie przepięcia są mechaniczne tego samego wzorca).
Nie zmieniono asercji żadnego testu.

BLOKADY: brak.
Nota środowiskowa: w sandboxie ustawiona jest zmienna CHROME_PATH=/usr/bin/google-chrome, więc zgodnie z nową kolejnością helper wybiera ją (przed /opt/pw-browsers/chromium-1243). Testy „po” działały więc na /usr/bin/google-chrome; wybór /opt/pw-browsers (fallback 4.) jest sprawdzony w chrome-path-helper-test.cjs przez symulację, a nie w przebiegu live. Przed zmianą testy helpera wybierały tę samą binarkę (CHROME_PATH był pierwszy w starej kolejności), a env-only testy w ogóle nie miały kandydata (domyślny Playwright 1228 – brak).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET) – weryfikacja zakresu diffu (25 zmienionych + 1 nowy plik w gra/tools, raport), uruchomienie tsc (przedistniejący błąd eventViewport.ts) i chrome-path-helper-test.cjs.
DEPLOY/PUSH: NIE WYKONANO
