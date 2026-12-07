# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — raport Evaluatora (Claude, runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: likwidacja zasady „wszystko albo nic” w generatorze rzek, parametry bez zmian.
ZMIANY-COMMIT: oceniany kandydat 54c5ea98c449b7ca61f9d5e69f20579dd22f65bd (baza 032cc1cc5). Allowlista OK: diff = gen-helpers.ts, river-best-effort-no-all-or-nothing-test.cjs (nowy), river-tree-proportion-test.cjs, 10-operator-claude.md. Brak zmian newGameMapDefaults.ts/data/WERSJE.md/generator.ts.

## TESTY (własne uruchomienia na kandydacie, gra/, npm ci --ignore-scripts)
- tsc --noEmit: 0 błędów
- logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0
- river-best-effort-no-all-or-nothing-test: 6/0 na kandydacie; na gen-helpers.ts z bazy 1 pass / 5 fail (czerwone->zielone potwierdzone, ale tylko dla filtra)
- river-tree-proportion --quick: 56/0; river-sea-buffer: 9/0; river-mouth-gap-enforce: 4/0; river-density: 2/0
- river-grid-coverage: przekroczył mój limit 170 s (Terminated), NIE_ZMIERZONO; river-tree-joint: brak wyniku, NIE_ZMIERZONO
- map-gen-regression-test (ok. godziny) NIE powtarzany; polegam na raporcie Operatora (EXIT=1, przedistniejące FAIL kształtu lądu — nie zweryfikowane na bazie).
- Minima zweryfikowane w kodzie: RIVER_MIN_MAIN_LEN=3 (gen-helpers.ts:5749), RIVER_TREE_MEDIUM_NET=[12,6] (:12073), RIVER_TREE_SMALL_NET=[3,2] (:12074). Parametry nie zmienione.
- Własna mutacja: (a) gen-helpers.ts z bazy -> nowy test 1/5 (łapie filtr); (b) kandydat z wyłączonym przebiegiem skróconym generatora (przejścia do shortPass zastąpione break) -> nowy test 6/0 i proportion 56/0, czyli ZERO testów wykrywa zmianę generateRiverTree. Plik przywrócony, git status czysty.
- Poziom maksymalny: DUŻO (high) uznany za maksimum rzek; pomiarów generatora nie powtarzałem (NIE_ZMIERZONO).

## ZARZUTY
1. gen-helpers.ts:13028-13230 (przebieg skrócony, partialBest) — brak testu dowodowego dla zmiany generatora. Dispatch wymagał testu czerwony->zielony, że ląd, na którym główna dziś odpada, dostaje rzekę. Nowy test sprawdza wyłącznie filtr enforceRiverTreeParentRatio na fixture; mutacja wyłączająca cały shortPass zostawia wszystkie testy zielone (dowód wyżej).
2. Pomiary Operatora niekompletne względem dispatchu: brak poziomu Mało, brak diagnostyki RIVFAIL (rawTooShort, failedFullTrees, removedPaths filtra, przeżywalność dosiewu, rozkład maxMainPathLength vs minLen 15/25/35), brak podziału kompletne/częściowe drzewa (raport sam pisze NIE_ZMIERZONO). Hipoteza centralna nie została rozstrzygnięta diagnostyką.
3. Wyspy: liczba ścieżek DUŻO 972->535 (-45%), Normalnie 836->592 (-29%), Mały 437->302; krótkie cieki 954->184. Przyczyna niezbadana (NIE_ZMIERZONO), a punkt 5 dispatchu (krótkie cieki) i cel „rzeka powstaje zawsze” nie przewidują ubytku. Możliwa regresja gęstości na wyspach.
4. Czas generowania rośnie ok. 1,3x-2,7x (Standardowy DUŻO 45->110 s, Wyspy 61->111 s); AC czasowe w map-gen WARN. Wymaga decyzji właściciela lub optymalizacji; niezamknięte.
5. Bramka Generator mapy czerwona (EXIT=1, 4 FAIL Pangea); „przedistniejące” oparte na równości hashLand, nie na uruchomieniu bazy (przyznane przez Operatora). Niezweryfikowane.
6. Punkt (5) dispatchu (krótkie cieki: skrócenie zamiast odrzucenia) niezrealizowany — kod „bez zmian”, uzasadnienie tylko NIE_ZMIERZONO.
7. Kolejność losowań rand(): przebieg skrócony dokłada losowania i resetuje attempts/failed; poza mapgen (A=B PASS wg Operatora) brak własnego testu determinizmu.
8. enforceRiverTreeParentRatio: dispatch dopuszczał usuwanie duplikatów („strukturalnie błędne”), kod duplikatów nie usuwa; dziecko zachowywane wyłącznie po starcie na heksie rodzica. Niska waga.

## BLOKADY
brak.

## NASTĘPNY KROK
Final Control; Operator/Obrona: test generatorowy (zarzut 1), pomiary RIVFAIL (2), wyjaśnienie spadku na Wyspach i kosztu czasu (3, 4).

DEPLOY/PUSH: NIE WYKONANO
