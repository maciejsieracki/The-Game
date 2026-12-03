# 20-evaluator-claude — R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1 (runda 1/5, Evaluator SONNET)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1 (Q52=A). UWAGA: zlecenie nazywało temat R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1, ale kandydat bed419e2b i żądanie użytkownika (Q52) dotyczą CSNEUTRAL; oceniono kandydata CSNEUTRAL. Temat IRON/STACKMSG NIE był oceniany.
GOAL: miasta-państwa tego samego typu co gracz zachowują nazwy/wygląd, ale wzrost i limit populacji liczone neutralnie.
ZMIANY-COMMIT: oceniany bed419e2b, baza 269a985da. Allowlista zgodna: gra/src/main.ts, gra/src/game/population-growth-v85.ts, gra/tools/{egypt-growth-audit-*,population-growth-citystate-neutral-test}.cjs, runs/<ID>/**. Brak zmian w gra/data, WERSJE.md, gra-robocza, rust-port. Brak osłabionych testów (żaden istniejący test nie zmieniony).

TESTY (własne, surowe wyjście): tsc --noEmit EXIT 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; population-growth-v85 86/0; v85-bonus 71/0; pace-save-migration 10/0; civ-bonusy 56/0; nowy test 12/0.
Mutacje własne: (1) sameTypeRival=false -> 7 pass / 5 fail; (2) humanCivKeys.has(...) -> true (neutralizuje wszystkich nie-ludzi) -> 11 pass / 1 fail. Obie czerwone, kod przywrócony.
Przegląd kodu: growthCivMap użyty w limicie auto-korekty Racji i w applyPostCentralPopulationGrowth (ownerCivByOwnerId + macierz); właściciel nieobecny w mapie macierzy wpada w resolvePopulationMatrixForCiv(undefined) = neutralna, civKey null = premia epoki 0 — poprawne. Macierz szczęścia, kultura, religia i ekonomia nadal na ownerCivMap (zgodnie z zakresem). Ludzie są w ownerCivMap, więc kryterium działa.
Żywego pomiaru NIE powtarzałem (dowody Operatora sprawdzono w evidence/cs-sumy-po-turze.txt).

BLOKADY: brak.

## ZARZUTY (nie-blokujące, do oceny Final Control)
1. Dowód żywy niepełny wobec dispatchu (T30): wszystkie przebiegi urwane w T14–T21; kryterium T30 NIE zmierzone.
2. Ziarno 1337 po zmianie: T11 Egipt cs=6 vs Grecy cs=3 (różnica odwrócona, -3), wariant Grecy urwany w T14 — brak dowodu zniknięcia rozjazdu dla tego ziarna; przyczyna niewyjaśniona. Czysty dowód daje tylko ziarno 4242 (T11 6/6, T16 9/9).
3. Test jednostkowy na bazie jest czerwony tylko przez brak funkcji; behawioralna czerwień bazy wynika wyłącznie z pomiaru żywego, który nie jest asercją pass/fail.
4. Podglądy: turn-economy previewCityEconomy (~2489/~3218) nadal używa cywilizacji właściciela dla CS tego samego typu; HUD (23524/24046) dotyczy tylko gracza. Decyzja zakresu dla orkiestratora.
5. Kryterium "tego samego typu" neutralizuje każdego nie-ludzkiego właściciela o cywilizacji równej cywilizacji gracza (nie tylko dodatkowych rywali); NIE_ZMIERZONO czy zdarza się inny przypadek.
6. Rozjazd procesowy: raport Operatora pod ścieżką CSNEUTRAL, zlecenie wskazywało ścieżkę IRON.

Poziom maksymalny ustawień: jak w harnessie (hard/hard, Praca 100, ration 6, tempo wysokie, barbarzyńcy trudny, civTypes 14); innych kombinacji nie sprawdzano.

RUNDY: 1/5
NASTĘPNY KROK: Obrona -> Final Control
DEPLOY-PUSH: NIE WYKONANO
