STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1
GOAL: ustalić źródło różnic świata po założeniu stolicy przy ziarnie 1 (rzymianie, T3, ustawienia maksymalne) — obrona rundy 1 (Evaluator f92265c21). Kryterium binarne (źródło potwierdzone pomiarem i dowodem mutacyjnym) NIE jest spełnione w tej rundzie.
ZMIANY/COMMIT: brak zmian w gra/src i gra/data. Commitowany wyłącznie ten raport (30-obrona-claude.md). Baza: 081b52f4b (kandydat rundy 1, checkout --detach).
TESTY: NIE WYKONANO w tej rundzie. Nie uruchomiono ponownie pomiaru (19 przebiegów Chromium), mutacji budżetu C3_CHUNK_TIME_BUDGET_MS ani bramek tsc/logic/tech-tree/research (zero zmian gry). Powód: runner i dane z rundy 1 nie są obecne w tym worktree (patrz zarzut 1) — brak narzędzia do powtórzenia pomiaru bez ręcznego odtworzenia harnessu, co wykracza poza tę obronę. Weryfikacja źródeł (statyczna, odczyt kodu): patrz niżej.

== ODPOWIEDŹ NA ZARZUTY ==

Zarzut 1 (narzędzia i dane niezacommitowane): PRZYJMUJĘ.
- Potwierdzam: `git diff --name-only dc4149b70 081b52f4b` wskazuje tylko 10-operator-claude.md. Pliki gra/tools/saveload-matrix-q2-runner.cjs i gra/tools/saveload-matrix-q2-rng-diag.cjs NIE istnieją w tym worktree (`ls gra/tools | grep -i matrix` nie zwraca żadnego z nich), a katalog /tmp/wf-sq1-* nie istnieje (`ls -d /tmp/wf-sq1-*` — brak). Nie mogę ich odzyskać ani zacommitować.
- Tabela 19 przebiegów, licznik Math.random i mutacja generateUUID pozostają niewerifikowalne z repo. Traktuję je jako NIEPOTWIERDZONE do czasu dostarczenia narzędzi i surowych wyników.
- Uwaga procesowa: dispatch dopuszczał commit narzędzi w allowliście, ale ich nie zapisano przed zakończeniem rundy 1 — to jest uchybienie Operatora rundy 1.

Zarzut 2 (kryterium binarne niespełnione; brak pliku:linii; brak naprawy; brak eliminacji hipotezy czasowej): PRZYJMUJĘ.
- Brak pliku:linii źródła rozjazdu. Brak naprawy. Mutacja budżetu C3_CHUNK_TIME_BUDGET_MS nie została wykonana w tej rundzie. Status BLOCK utrzymany.

Zarzut 3 (przegląd źródeł niedeterminizmu niepełny; Date.now w generator.ts:869 nie sprawdzony; wartość budżetu NIE_ZMIERZONO, choć odczytywalna): CZĘŚCIOWO ODRZUCAM (z dowodem), CZĘŚCIOWO PRZYJMUJĘ.
- ODRZUCAM w części „wartość budżetu nieodczytana”: odczyt kodu (ten worktree, 081b52f4b): gra/src/render/scene.ts:1459 `const C3_CHUNK_TIME_BUDGET_MS = 14;`. Wartość 14 ms jest dowodem z kodu, nie z pomiaru.
- ODRZUCAM w części „Date.now w generator.ts:869 nieznany”: gra/src/map/generator.ts:869 `const effectiveSeed = (seed && seed !== 0) ? seed : ((Date.now() ^ 0xdeadbeef) >>> 0) || 42;`. Dla ziarna 1 wartość `seed` jest prawdziwa, więc gałąź z Date.now NIE jest wykonywana. Date.now w tej linii nie jest źródłem rozjazdu przy ziarnie 1. (Zgodnie z dispatchem: Date.now w generator.ts był przeglądany wyłącznie dla seed = 0.)
- PRZYJMUJĘ w części „yieldy czasowe nie zostały wyjaśnione”: yieldy zależne od czasu występują w gra/src/render/scene.ts:1361, 2699, 2852, 2998 (warunek `performance.now() - start >= C3_CHUNK_TIME_BUDGET_MS`). Każdy z nich oddaje klatkę przez c3NextFrame (scene.ts:1473, `requestAnimationFrame`). Czy w czasie tych oddań wykonuje się logika świata (przydział civTypeId / pozycje AI) — NIE ZBADANO. Wiadomo tylko, że budowa sceny jest awaitowana w gra/src/main.ts:2388 (`await buildScene(...)`), a start gry jest w doStartGame (main.ts:51421, `async`). Rozstrzygnięcie wymaga śledzenia, które kontynuacje doStartGame i timery mogą się wykonać między klatkami — tego nie zrobiono.
- Pozostałe źródła z odczytu (informacyjnie, bez związku z civTypeId przy ziarnie 1 wprost): gra/src/game/armyMerge.ts:80 (stackGroupId z Date.now) — dotyczy identyfikatorów, nie przydziału miast; gra/src/game/det-digest-normalize.ts:4 już to odnotowuje. Nie wskazuje na przyczynę rozjazdu miast AI.

Zarzut 4 (wniosek „skutek dla gracza: TAK, ok. 37%” za mocny): PRZYJMUJĘ.
- Pomiar był w headless Chromium z podmienionym Math.random w runnerze (który w tej rundzie nie jest dostępny do odtworzenia). Nie potwierdzono zwykłego uruchomienia ani czy rozjazd dotyczy gracza. Poprawne sformułowanie: „w harnessie headless: 7 z 19 przebiegów różniło się składem miast AI przy tym samym ziarnie; skutek dla gracza NIEPOTWIERDZONY”.
- Uwaga: zapisany w rundzie 1 wniosek „skutek dla gracza: TAK” NIE jest podtrzymany.

Zarzut 5 (kolejność i proces przebiegów dla grup d, e, m nieokreślone): PRZYJMUJĘ.
- Kolejności przebiegów w obrębie procesu nie da się odtworzyć bez surowych logów z rundy 1. Wniosek „pierwszy przebieg procesu bywa A” jest NIEPOTWIERDZONY w zakresie grup d, e, m; dla cold1–cold3 (nowe procesy) zapis rundy 1 podaje A, A, A.

== WNIOSEK OBRONY ==
- Hipoteza „tylko pierwszy przebieg po zimnym starcie” pozostaje obalona wyłącznie na podstawie danych rundy 1 (rozjazd w przebiegach ciepłych: d3, d4, e2, e3, m3, m4 — bez zmiany danych).
- Math.random jako źródło: obalenie opiera się na mutacji z rundy 1, która NIE jest weryfikowalna z repo (zarzut 1). Traktowane jako NIEPOTWIERDZONE.
- Źródło rozjazdu: NIE_ZMIERZONO co do pliku:linii. Jedyny konkretny kandydat z odczytu: asynchroniczna budowa sceny z yieldami rAF (scene.ts:1361, 2699, 2852, 2998; budżet 14 ms w scene.ts:1459; await w main.ts:2388) — HIPOTEZA, nieudowodniona.
- Date.now w generator.ts:869 nie jest źródłem dla ziarna 1 (dowód: warunek zwarcia w linii 869).

== BLOKADY ==
- Brak surowych narzędzi i danych rundy 1 w repo (zarzut 1): NIE ODZYSKANO.
- Brak pomiaru w tej rundzie (zarzut 2): źródło NIE potwierdzone.
- Brak śledzenia interleavingu doStartGame / timerów z yieldami rAF: NIE ZBADANO.

== NAPRAWA ==
NIE wykonana. Zero zmian w gra/src.

== UWAGI-DLA-ORKIESTRATORA ==
1. Do decyzji orkiestratora: czy temat ma być wznowiony z narzędziami odtworzonymi od zera (runner + rng-diag jako osobny commit przed pomiarem), czy zakończony BLOCK z oznaczeniem „źródło niepotwierdzone”. Ta runda nie dostarcza narzędzi.
2. Kandydat do sprawdzenia w następnej rundzie (nie wykonano): czy kontynuacje doStartGame (main.ts ~51421) lub timery wykonują się między klatkami c3NextFrame w buildScene. Test: zarejestrować kolejność wpisów świata (city civTypeId) względem klatek rAF w tym samym procesie.
3. Dla tematów SAVEMAT K3/AISAVEDIV: rozjazd AI po wczytaniu może być tym samym mechanizmem (inny świat), nie błędem zapisu — wymaga porównania A/B, nie wniosku z tej rundy.

RUNDY: 2/5 (obrona rundy 1)
NASTĘPNY KROK: orkiestrator decyduje o wznowieniu z narzędziami (zarzut 1) albo o zakończeniu BLOCK; Evaluator weryfikuje poprawki w tej obronie (odczyt linii podanych wyżej).
DEPLOY/PUSH: NIE WYKONANO
