# R-WEB-UI-CITYPANEL-CIV-COMPONENT-Q52-NEUTRAL-Q1 — Final Control (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-CITYPANEL-CIV-COMPONENT-Q52-NEUTRAL-Q1 (#406)
GOAL: składnik „Cywilizacja” w panelu miasta zgodny z silnikiem po neutralizacji Q52 dla (a) gracza, (b) rywala innej cywilizacji, (c) rywala tej samej cywilizacji (0).
ZMIANY/COMMIT: kandydat 208ea263ea2431a4019cc17497a0a29b67af1248; baza d87d33ba3634dad2d6884f4ffc53d28836f52bce jest przodkiem (merge-base --is-ancestor OK). diff --stat: 4 pliki, +196/-1: gra/src/game/growth-civ-neutral.ts (nowy, helper na growthCivMapForSameTypeRivals), gra/src/ui/cityPanel.ts (8 linii), gra/tools/city-panel-growth-civ-neutral-test.cjs (nowy), raport operatora. Wszystko w allowliście; population-growth-v85.ts i main.ts bez zmian (silnik nietknięty); gra/data bez zmian.
Weryfikacja kodu: silnik (main.ts 44433/44625/46179-46181) liczy civKey z growthCivMap, trudność z surowego ownerCivMap; panel po zmianie: civKey z helpera, difficultyCivKey surowy; macierz populacji wynika z civKey w computeGrowthPercentV85 — zgodne.
TESTY (własne uruchomienie na kandydacie): tsc --noEmit: tylko znany eventViewport.ts(38,24) TS2488. logic-test 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test OK. Test tematu city-panel-growth-civ-neutral-test 20/0; mutacja (powrót do rawCivKeyForGrowth) -> 19 passed, 1 failed (czerwony); plik przywrócony. population-growth-citystate-neutral rc=0; population-growth-v85 86/0; population-growth-v85-bonus rc=0; growth-difficulty-bonus-ai-inverse 31/0; city-growth-percent-rounding-parity 16/0; city-badge-growth-percent 38/0.
Czerwone przedistniejące (identycznie na bazie, rc=1 na bazowym cityPanel.ts): city-panel-growth-pace-reason-test, city-panel-growth-percent-separator-test.
Przeglądarka/live: NIE ZMIERZONO (zmiana czysto logiczna, brak ustawień do maksymalizacji).
ZARZUTY EVALUATORA: brak (lista pusta); obrona: brak.
BLOKADY: brak
UWAGI-DLA-ORKIESTRATORA: (1) cfg.humanOwnerIds nie jest przekazywane do configureCityPanel w main.ts — panel używa fallbacku [0]; w hot-seat drugi fotel człowieka nieuwzględniony (osobny temat, poza allowlistą). (2) turn-economy.ts (~2482, ~3216) — NIE ZBADANO, czy podglądy używają surowego klucza. (3) Dwa przedistniejące czerwone testy paneli miasta = dług testowy.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (merge kandydata 208ea263e do main, bramki), potem READY_FOR_DEPLOY; wdrożenie tylko za zgodą właściciela.
DEPLOY/PUSH: NIE WYKONANO
