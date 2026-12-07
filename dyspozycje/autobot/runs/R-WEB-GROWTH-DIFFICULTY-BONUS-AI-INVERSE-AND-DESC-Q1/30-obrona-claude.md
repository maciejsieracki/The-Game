STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1
GOAL: obrona r2 (Q103=B) na zarzuty Evaluatora (b6ad8a9e8) do kandydata 386c17e7b: domknięcie testu ścieżki produkcyjnej dla AI-rywala tego samego typu co gracz; odpowiedź na pozostałe zarzuty z dowodem lub jako luka otwarta.
BAZA: 386c17e7b (kandydat r2, worktree --detach); kod kandydata nie zmieniony.

ZMIANY-COMMIT:
- baf1d460b: gra/tools/civ-matrix-difficulty-test.cjs (+ asercje, bez osłabiania istniejących):
  * eksport growthCivMapForSameTypeRivals do wejścia testu;
  * runPostCentralRival: applyPostCentralPopulationGrowth z ownerCivByOwnerId = growthCivMapForSameTypeRivals(raw,[0]) (klucz rywala zdjęty, cywilizacja neutralna), difficultyCivByOwnerId = raw; właściciel 2, era 1, tempo maksymalne wysoki (x1,5);
  * 3 asercje: klucz rywala zneutralizowany (Q52 zachowane), rywal Normalny = +1,5 względem Łatwego, rywal Trudny = +3 względem Łatwego;
  * straznik źródłowy: main.ts przekazuje ownerCivByOwnerId: growthCivMap oraz difficultyCivByOwnerId: ownerCivMap.
- Kod gry (population-growth-v85.ts, turn-economy.ts, main.ts, cityPanel.ts) bez zmian w tej rundzie.
- Lokalnie: npm ci --ignore-scripts w gra/ (node_modules, ignorowane przez git).

ODPOWIEDZI NA ZARZUTY:
1. (brak testu ścieżki produkcyjnej) — PRZYJMUJĘ i NAPRAWIONE: baf1d460b. Asercje wołają realne applyPostCentralPopulationGrowth z mapami jak w main.ts.
   Mutacja M1 (w population-growth-v85.ts:634 `(difficultyCivByOwnerId ?? ownerCivByOwnerId)?.get` zamienione na `ownerCivByOwnerId?.get`):
   przed: 66 passed / 8 failed; po przywróceniu pliku (git status czysty dla src): 68 passed / 6 failed.
   Wynik mutanta: FAIL „production same-type rival AI Normal ... got=0 want=1.5”, FAIL „... Hard ... got=0 want=3” — mutant ZABITY.
   Uwaga: w baseline nadal są 6 przedistniejących FAIL tego pliku (ścieżka człowieka/hotseat, tempo x1,5 vs oczekiwania x1,0) — nie naprawiane, dług testowy (patrz TESTY).
2. (cityPanel.ts ~1463–1470: podgląd składników z surowym civKey) — ODRZUCAM dla części „Premia trudności” z dowodem:
   - cityPanel.ts:1470 `civKey: cfg.getCivKey?.(city.ownerId) ?? null` nie zmienił się w 386c17e7b (git show 7231e192a:gra/src/ui/cityPanel.ts → ta sama linia 1470).
   - Panel NIE podaje difficultyCivKey, więc computeGrowthPercentV85 używa fallbacku difficultyCivKey = civKey = surowy klucz (getCivKey = civKeyForOwnerId, main.ts ~10676, bez growthCivMapForSameTypeRivals).
   - Silnik r2 daje premię trudności AI także rywalom (difficultyCivByOwnerId = surowa mapa). Zatem składnik „Premia trudności (AI)” w panelu zgadza się z silnikiem dla rywala.
   - Składnik „Cywilizacja” w panelu dla rywala tego samego typu używa surowego klucza, a silnik neutralizuje go (Q52). To jest rozjazd PRZEDISTNIEJĄCY (linia 1470 nietknięta przez r1/r2), nie wprowadzony przez ten temat. Nie naprawiam w tej rundzie (poza zakresem Q103; wymaga osobnej decyzji o przepięciu panelu na neutralną mapę). Zgłaszam do orkiestratora jako kandydat drobnego tematu.
   - Etykieta „Premia trudności (AI)” wizualnie NIE ZMIERZONO (brak przeglądarki w rundzie).
3. (pomiar skutku 2 ziarna × 40 tur) — PRZYJMUJĘ jako lukę otwartą: NIE ZMIERZONO. Brak gotowego headless runnera partii w repo; w rundzie nie zmieściłem 2×40 tur × 3 poziomy. Skutek potwierdzony wyłącznie testem produkcyjnym (zarzut 1).
4. (main.ts w allowliście) — PRZYJMUJĘ jako fakt: main.ts (+2 linie, l. 46109–46110) jest realną ścieżką wzrostu; dodany straznik źródłowy w teście. Decyzja o akceptacji allowlisty należy do orkiestratora.

TESTY (cd gra, dokładne wyniki):
- npx tsc --noEmit: exit 0.
- node tools/growth-difficulty-bonus-ai-inverse-test.cjs: 31 passed, 0 failed (exit 0).
- node tools/civ-matrix-difficulty-test.cjs: 68 passed, 6 failed (przed: 64/6). 6 FAIL to przedistniejące: production Easy/Normal/Hard (got 17.25/15.75/14.25 vs want 11.5/10.5/9.5), production Normal total equals pure consumer total, hotseat human owner 7, AI owner outside human seats — przyczyna: stały tempo x1,5 vs oczekiwania x1,0; nie zmieniane tutaj.
- Mutacja M1: patrz zarzut 1 (2 nowe asercje FAIL, plik przywrócony).
- exit 0: population-growth-citystate-neutral-test, population-growth-v85-bonus-test, population-growth-tempo-test, difficulty-desc-no-unit-cost-test, wiki-rules-text-guard-test, logic-test, tech-tree-test, research-test (33/0), unit-replace-test, combat-test.
- population-growth-v85-test: 86 passed, 0 failed.
- NIE URUCHAMIANO: unit-replace-* poza unit-replace-test, civ-matrix-difficulty-test jako bramka „zielona” (6 przedistniejących czerwonych).
- Pomiar skutku partii: NIE ZMIERZONO (zarzut 3).
- Nie uruchamiałem npm run build/dev/export-data w gra/.

BLOKADY:
- Brak 00-dispatch-DODATEK-claude.md w origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 (git show: path does not exist); pracowałem wg 00-dispatch.md (dopisek r2).
- Luki otwarte: pomiar skutku (zarzut 3); etykieta panelu nieobejrzana wizualnie; rozjazd „Cywilizacja” w panelu dla rywala (przedistniejący, zarzut 2 — kandydat do osobnego tematu).
- Pytanie do właściciela (wg r1, nieodpowiedziane w tym temacie): tekst opisu „AI +N p.p.” bez zastrzeżenia o barbarzyńcach/miastach-państwach (zarzut r1 nr 4) — treść gry, nie zmieniane tutaj.

RUNDY: 2/5 (obrona r2)
NASTĘPNY KROK: Evaluator (SONNET) — weryfikacja baf1d460b (nowe asercje + mutacja M1) i decyzja o zarzucie 2 jako przedistniejącym; po PASS Final Control.
DEPLOY/PUSH: NIE WYKONANO
