STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-WEB-TESTINFRA-PLAYWRIGHT-CHROME-PATH-FALLBACK-ALL-TESTS-Q1
GOAL: jedyna logika wyboru Chromium w _chrome-path.cjs (resolveChromePath); testy env-only przepięte mechanicznie.
ZMIANY/COMMIT: kandydat 144e38d40ebf76dea9d4d98b2a9ce10af60c3366; merge-base --is-ancestor d16e1d044 -> TAK. 28 plików: gra/tools (helper, test helpera, 24 przepięte testy) + 2 raporty runs/. gra/src i gra/data bez zmian (allowlista OK).
OCENA ZARZUTOW: (1) env||helper — NAPRAWIONE w obronie; w przepiętych plikach brak wzorca. (2) literały po helperze — NAPRAWIONE (undefined = domyślny Playwright). (3) informacyjnie — przyjęte.
TESTY (własne, surowe wyjście): node --check 24 plików OK; chrome-path-helper-test pass=9 fail=0; mutacja (usunięcie gałęzi /opt/pw-browsers w helperze) -> pass=8 fail=1 (czerwień). tsc --noEmit: 1 błąd src/ui/eventViewport.ts(38,24) TS2488 (NodeListOf iterator) — przedistniejący, diff nie dotyka gra/src; odnotowany. logic 213/213, tech-tree 20/0, research ALL GREEN, unit-replace 21/21, combat OK, unit-power 6/0 (zgodne z referencją).
Live, bez PLAYWRIGHT_CHROMIUM_EXECUTABLE/CHROME_PATH/CHROMIUM_PATH: newgame-prefs-notice-reset 41/0, ui-resource-chip-no-raw-html 9/0, hunting-camp-hill-no-flatten 20/0 (PASS). army-panel-recruit-remove i recruit-list-order-by-era: FAIL z powodu esbuild "No loader for .webp" (budowa bundla w teście, nie launch przeglądarki) — przyczyna niezwiązana z tematem. Pozostałe z 24 przepiętych NIE ZMIERZONO live. PNG evidence przywrócone (git checkout), niezacommitowane.
BLOKADY: brak. Uwagi: ~365 plików gra/tools nadal z literałami Chromium (poza zakresem); faktycznie przepięto 24, nie ~44; esbuild/.webp i błąd tsc to osobne długi.
RUNDY: FC po 1 rundzie operatora + obronie; werdykt PASS-WITH-NOTES.
NASTĘPNY KROK: integracja orkiestratora (zmiana tylko testowa, bez deployu gry).
DEPLOY/PUSH: NIE WYKONANO
