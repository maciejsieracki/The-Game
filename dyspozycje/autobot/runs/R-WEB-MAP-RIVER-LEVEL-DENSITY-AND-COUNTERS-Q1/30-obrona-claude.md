STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1
GOAL: obrona operatora r1 na raport Evaluatora 2748effd6 (zarzuty 1–6). Kod generatora bez zmian w tej rundzie (kandydat 737dd3f74 + poprawki wyłącznie w testach, commit 018febed0).
ZMIANY/COMMIT: 018febed0 (gra/tools/river-level-density-test.cjs, gra/tools/river-interior-coverage-test.cjs). Ten raport: commit w tej samej rundzie (ścieżka dyspozycje/.../30-obrona-claude.md). Nic poza allowlistą.

ODPOWIEDZI NA ZARZUTY
1. PRZYJMUJĘ (zarzut istotny). Zmiana parametrów-celów (RIVER_INTERIOR_GOAL_TIER_SCALE high 1→0,7; riverTreeTierBudget „Mało” poza Ziemią: mainFactor 0,6→0,4, maxMediums 5→4, maxSmalls 6→4) była wdrożona w kandydacie i opisana jako PASS-WITH-NOTES. Dispatch wymaga DECISION_REQUIRED przy zmianie parametrów-celów. Kod NIE został cofnięty, bo bez obu zmian monotoniczność D1/E1 nie przechodzi (dowód z raportu operatora 10-operator-claude.md i z pomiaru Evaluatora: cofnięcie high 0,7→1 daje Kontynenty 84x60 z42 772<824<821 i z7 698<836<827 — czerwone D1/D2). Status zmieniony na DECISION_REQUIRED. Wariant do wyboru przez właściciela (pytanie ABC wyłącznie przez orkiestratora):
   A (kandydat): Dużo +5–18% pól rzek; Mało −2–18% na mapach poza Ziemią (np. Kontynenty 168x120 z42: 2141→1760); monotoniczność na wszystkich zmierzonych mapach.
   B (cofnięcie budżetu Mało, zostaje 0,7 dla Dużo): Mało ≥ Normalnie na Pangea ziarno 7 (2041 vs 1979, dawny pomiar operatora) — D1 czerwone.
   C (cofnięcie obu): Dużo ≈ Normalnie (824 vs 821) — wada z dispatchu wraca.
   Do decyzji: wariant A jest jedynym spełniającym cel dispatchu bez zmiany N/M.
2. PRZYJMUJĘ, naprawiono. Dla średniej i małej gałęzi kod nie ma ścieżki „inny” (riverTreeTryBranch kończy się: złączem z pełnym limitem = noRoom, albo brakiem bestBranch = noRoom, albo created). Asercja „inny = 0” była tautologią i została zamieniona na INFO dla klas średnia/mała; dla dużej rzeki (gdzie „inny” ma realne ścieżki: finalizacja, bufor morza) asercja zostaje. Nie zmieniono statystyk generatora. Uwaga: „kandydaci” dla gałęzi to próby (z rollbackami), nie miejsca — opisane w komentarzu testu. Dowód: river-level-density-test.cjs (nagłówek D3, linie z INFO D3); --quick 114 pass / 0 fail (poprzednio 156: różnica 42 = usunięte asercje „inny” dla gałęzi, 2 klasy × 3 poziomy × 7 map).
3. PRZYJMUJĘ (fakt). map-gen-hash-identity czerwone: 7 FAIL z 20 (wszystkie „Dużo” — zamierzona zmiana z TIER_SCALE high). Nie odświeżam REF_HASHES w tej rundzie: plik spoza allowlisty i decyzja zależy od zarzutu 1 (wariant A/B/C zmienia hashe Dużo i Mało). Bramka pozostaje czerwona do --capture po decyzji właściciela. Nie zmierzono ponownie w tej rundzie (generator nietknięty od 737dd3f74).
4. PRZYJMUJĘ, NIE NAPRAWIONO w tej rundzie. Test D4 wywołuje riverTraceMainAttempt przez testRiverMainAttempt (haveMain jako argument). Mutacja w wywołaniu (haveMain = main != null → stała false) NIE jest równoważna: main może być niepustą, krótką główną z wcześniejszej próby (wtedy relaxedTry musi być false), więc takie mutacje zmieniają zachowanie. Pokrycie wywołania wymagałoby testu na generateRiverTree; koszt i zakres wykraczają poza tę rundę. Zostaje do zadania na kolejną rundę (lub do bramki regresji generatora).
5. PRZYJMUJĘ, naprawiono. Dodana asercja E0d w river-interior-coverage-test.cjs: cel high/medium dla worldTyp 'ziemia' = 1,0/1,1 (0,9091), dla 'kontynenty' = 0,7/1,1 (0,6364). Wynik: PASS E0d; interior-coverage 99 pass / 0 fail (poprzednio 98 + nowa asercja).
6. PRZYJMUJĘ jako informację, bez zmian. Marginesy D2 (min 1,038 / 1,052) zostają odnotowane. Uwaga: czerwone grid-coverage i world-detail landTouchingSea pozostają NIE ZMIERZONE jako pre-istniejące w tej rundzie (poza wcześniejszym odczytem operatora i jednym przypadkiem Evaluatora).

TESTY (uruchomione na 018febed0 w worktree, surowe wyjścia w scratchpad):
- tsc --noEmit: EXIT=0
- river-level-density-test.cjs --quick: WYNIK 114 pass / 0 fail, EXIT=0
- river-interior-coverage-test.cjs: WYNIK 99 pass / 0 fail, EXIT=0
- Pozostałe bramki z dispatchu NIE powtórzone w tej rundzie: generator (gen-helpers.ts) nie zmieniony po 737dd3f74 (diff tylko w testach); wyniki bramek z raportu Operatora/Evaluatora bez zmian.

BLOKADY: decyzja właściciela (zarzut 1: wariant A/B/C) — bez niej status DECISION_REQUIRED; map-gen-hash-identity czerwone do --capture; D4 call-site bez pokrycia (zarzut 4).
RUNDY: obrona r1 (runda tematu 2/5 wg kontraktu: Operator r1 → Evaluator r1 → Obrona r1).
NASTĘPNY KROK: orkiestrator zadaje pytanie ABC o wariant zarzutu 1 (pełne ID R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1); po odpowiedzi: wariant A → --capture REF_HASHES (osobny temat, allowlista) i Evaluator/FC; wariant B/C → nowa runda Operatora z parametrami.
UWAGI-DLA-ORKIESTRATORA: brak wpisów poza zakresem; w tej rundzie nie uruchamiano nowych sesji ani tasków.
DEPLOY/PUSH: NIE WYKONANO
