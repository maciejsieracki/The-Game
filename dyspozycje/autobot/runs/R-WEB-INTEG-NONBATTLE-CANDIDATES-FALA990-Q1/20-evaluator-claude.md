STATUS: FAIL
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-NONBATTLE-CANDIDATES-FALA990-Q1
GOAL: niezależna ocena kandydata 760dbcb38961d85d723279e6d3096f28fc092b52 (merge A+B+C na f9d97307d). Evaluator nie wydaje werdyktu końcowego; poniżej status roboczy i zarzuty.
ZMIANY/COMMIT: tylko ten raport. Kandydat sprawdzony na detached HEAD 760dbcb38; brak zmian kodu przeze mnie (mutacje cofnięte `git checkout`).

ALLOWLISTA: `git diff --name-only f9d97307d..760dbcb38` = docs/**, dyspozycje/autobot/runs/** (runy kandydatów A/B/C i tematu), gra/{data,src,tools}/**. Brak WERSJE.md, gra-robocza/**. wikiBundle.json leży w gra/src/data/ (nie gra/src/ui/ jak w dispatchu) — rozbieżność dispatchu, nie naruszenie. Brak osłabionych testów: zmiany w testach to dopisanie fraz (wiki-rules-text-guard) i dismissHandoffVeil (hotseat-drugi-fotel-tura-test); żadna asercja nie usunięta ani rozluźniona. Historia: f2e09bd50 (A), 3ee3b89ec (B), 8cf440948 (C) — merge --no-ff; ancestry potwierdzona.

TESTY (własny przebieg na 760dbcb38, gra/, npm ci --ignore-scripts):
- tsc --noEmit: tylko znany eventViewport.ts(38,24) TS2488.
- PASS: logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat OK; diplomacy 149/0; ai 297/0; diplo-shared-war-cap 24/0; limit-exempt 26/0; diplomacy-war-limit-unit 57/0; alliance-war-call-saveload 7/0; shared-war-memory 674/0; diplomacy-coalition 28/0; hotseat-veil-load 9/0; hotseat-handoff-veil-production 17/0; hotseat-etap7-saveload 59/0; wiki-rules-text-guard 23 fraz/0; wiki-no-dev-keys-guard 0 trafień; resource-zero-mark 19/0; salt-horse-iron-quantity-display 17/0; trade-iron-ore-separate-key 18/0; terrain-names-display-guard 14/0; improvement-card-terrain-label 53/0; diplomacy-goods-kat 18/0.
- CZERWONE: diplo-shared-war-engine-test 35 pass / 1 fail (W6e "premia przez grantSharedWarTrust"), rc=1.
- Mutacje własne: (1) diplomacy-coalition-params.json progSumySilProc 80->1000: diplomacy-coalition-test 14 PASS / 14 FAIL (wykryta). (2) main.ts showHotSeatVeilOnLoad: fromLine zmieniony na 'X' — hotseat-veil-load 9/0 (NIE wykryta). (3) tamże warunek `humanOwnerIds.length < 2` -> `< 99` (zasłona nigdy się nie pokazuje) — hotseat-veil-load 9/0, hotseat-handoff-veil-production 17/0, hotseat-etap7-saveload 59/0 (NIE wykryta). Mutacje cofnięte.

ZARZUTY:
1. gra/tools/diplo-shared-war-engine-test.cjs:111 (W6e) vs gra/src/main.ts runAiAiSharedWarProposals: NOWA czerwona bramka względem bazy. Dowód: offset pierwszego `grantSharedWarTrust(` od `function runAiAiSharedWarProposals(` = 1226 na f9d97307d (okno testu 1500 -> PASS, baza 36/0) i 1562 na 760dbcb38 (poza oknem -> FAIL, 35/1). Przyczyna: komentarze z kandydatów wydłużyły preambułę; logika niezmieniona (kruchość testu tekstowego). Skutek: brak kompletu zielonych bramek, READY_FOR_DEPLOY niemożliwe; dispatch wymagał zielonych bramek (czerwone tylko przedistniejące: war-limit-ai-natural 14/1, etap6d-podetap-d/e-exec). Wymaga naprawy testu (test-only, np. szersze okno lub wzorzec bez okna) w osobnej rundzie — poza allowlistą tego tematu, więc Operator słusznie nie poprawił, ale temat nie jest domknięty.
2. gra/src/main.ts:15908 (showHotSeatVeilOnLoad) — luka pokrycia testowego kandydata B (HSVEIL3): hotseat-veil-load-test sprawdza AST jedynie miejsca wywołania w loadGameFromSlot; treść funkcji (warunek jednoosobowy `humanOwnerIds.length < 2`, tekst fromLine) nie jest zabezpieczona żadnym z trzech testów hot-seat (mutacje 2 i 3 przeżyły). Luka istnieje w kandydacie B, nie wprowadza jej integracja; klasa PASS-WITH-NOTES, nie blokuje samodzielnie.
3. Informacyjnie: ścieżka wikiBundle.json (gra/src/data/, nie gra/src/ui/). Operator zgłosił poprawnie; brak wpływu.
4. horse-resource-terrain-test (>590 s) i build vite nie były przeze mnie powtarzane — opieram się na raporcie Operatora (63 FAIL identyczne na bazie i kandydacie; build rc=0). NIE ZMIERZONO przeze mnie.

Brak zarzutów dotyczących: allowlisty, nadpisania plików wersją bazy (diff = suma kandydatów: 69 plików, +3339/-48 wg `git diff --stat`), zmian logiki poza zakresem (żadnej ręcznej logiki; jedyny konflikt wikiBundle.json zregenerowany narzędziem).

BLOKADY: zarzut 1 (nowa czerwona bramka W6e).
RUNDY: Evaluator r1 (runda integracyjna Operatora 1/5)
NASTĘPNY KROK: runda Operatora test-only naprawiająca W6e (okno/wzorzec), ponowna bramka diplo-shared-war-engine-test na kandydacie; opcjonalnie domknąć lukę z zarzutu 2.
DEPLOY/PUSH: NIE WYKONANO
