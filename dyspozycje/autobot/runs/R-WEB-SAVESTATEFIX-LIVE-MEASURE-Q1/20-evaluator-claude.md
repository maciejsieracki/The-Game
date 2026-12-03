# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — raport Evaluatora (runda 1/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: pomiar na żywo (A) licznik cudu AI po wczytaniu, (B) wznowienie tury AI (aiCmdResume) po zapisie z okna przedbitewnego; albo kwalifikowane NIE_ZMIERZONO z realnym powodem.
ZMIANY/COMMIT: oceniany kandydat b203faf83 (baza 554a62e45). `git diff --name-only 554a62e45..b203faf83` = wyłącznie `dyspozycje/autobot/runs/R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1/10-operator-claude.md` (allowlista OK; zero zmian gra/src, gra/data, gra/tools). Ten raport: tylko plik 20-evaluator-claude.md.
TESTY: Kandydat zmienia jeden plik .md, więc bramki (tsc, 5 referencyjnych, testy tematu) są bajtowo identyczne z bazą; nie uruchamiano ich (w worktree Evaluatora brak gra/node_modules) — NIE_ZMIERZONO, bez wpływu na werdykt. Brak testów dowodowych, więc własna mutacja N/A. Weryfikacja statyczna wykonana na bazie (grep/odczyt gra/src/main.ts, gałąź Codexa).
BLOKADY: brak (infrastruktura sprawna).
RUNDY: 1/5. Ocena: FAIL (poniżej).
NASTĘPNY KROK: Final Control / orkiestrator: wrócić do Operatora z TYM SAMYM ID (runda 2) z poleceniem faktycznego napisania gra/tools/savestate-live-*.cjs (allowlista to dopuszcza) i pomiaru A i B.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

1. Brak jakiejkolwiek próby pomiaru (Operator sam: „Próby kwalifikujące nie były podjęte”). Kryterium binarne dopuszcza NIE_ZMIERZONO tylko „z powodem”; powodem nie może być „nie ma harnessu”, bo napisanie harnessu savestate-live-*.cjs jest wprost w allowliście i w zadaniu ((2) „Zbuduj bundle, uruchom lokalny HTTP, zmierz”). Zero bundla, Chromium, JSON. Dowód: sekcje TESTY/BLOKADY w 10-operator-claude.md; dispatch DODATEK, ALLOWLISTA.

2. Blokada (1) jest fałszywa co do haka seeda: raport twierdzi „brak zaimplementowanego haka startu z kontrolowanym seedem”. W bazie istnieje `civTestSeedOverride` (gra/src/game/civ-test-hooks.ts:119, parametr `?civSeed=<n>` przy `?civTest=1`) oraz wiele gotowych harnessów z zapisem/wczytaniem w gra/tools (np. ai-plus10-live-roundtrip-test.cjs, saveload-praca-pool-live-test.cjs, ambush-save-roundtrip-test.cjs, diplo-truce-saveload-live-test.cjs) i harnessów AI (ai-city-live-measure.cjs, ai-army-live-measure.cjs), które mogły być wzorem. Operator ich nie zbadał pod kątem save/load.

3. Fałszywe twierdzenie: „`KOLEJKA-PRZEJECIA-20261130.md` nie istnieje pod tą ścieżką / na wskazanej gałęzi”. Istnieje: `origin/codex/auto-infra-roads-frontier-intake:dyspozycje/autobot/KOLEJKA-PRZEJECIA-20261130.md` (m.in. wiersz 8 „Weryfikacja po SAVESTATEFIX” oraz wpisy SAVESTATEFIX ok. linii 260, 288, 298, 303, 310). Operator szukał w złej ścieżce (dispatch podaje samą nazwę), po czym przeniósł własny błąd do UWAG-DLA-ORKIESTRATORA jako „nieistniejący materiał”. Nie odczytano też `runs/R-WEB-SAVESTATEFIX-AI-RESUME-RECOVERY-Q1/00-dispatch.md` (istnieje na tej gałęzi; kryterium „log przed zapisem, po wczytaniu, po wznowieniu”). Punkt (1) zadania (odczyt materiałów Codexa) niewykonany; w tej gałęzi nie znalazłem plików gra/tools/*savestate*, raport nie mówi, czy Operator to sprawdził.

4. Scenariusz (A) niepodjęty z niepoprawnym uzasadnieniem: „wymuszanie licznika byłoby ustawianiem stanu, nie pomiarem naturalnym”. Dispatch żąda porównania stanu AI po wczytaniu z przebiegiem bez zapisu na tym samym seedzie przez 6 tur — to porównanie dwóch przebiegów (save/load vs kontrola), nie wymaga ręcznego ustawiania licznika; aiWonderStuckTurnsByOwner jest już w meta zapisu (main.ts:43087, odtwarzany 53346-53348), więc pomiar (A) był wykonalny.

5. Scenariusz (B) niepodjęty: brak próby osiągnięcia okna przedbitewnego w turze AI na ustawieniach maksymalnych (ani jednej, kwalifikowanej czy nie). Nie zbadano też, czy zapis jest w tym oknie osiągalny z UI: isSaveBlockedByBattle (main.ts:43230) sprawdza tylko isBattleSceneOpen()/isPostBattleSummaryOpen() (raport podaje to poprawnie), ale nie rozstrzyga, czy okno preBattle liczy się jako „scena otwarta”. Wniosek „hipoteza ma poparcie w kodzie” jest więc niedowiedziony.

6. Brak ustawień maksymalnych i jawnego opisu: dispatch (ZASADA TESTOWANIA, stała) wymaga poziomu maksymalnego; raport nie podaje, czy hak startu pozwala je ustawić („jeśli nie pozwala — napisz jawnie”).

7. (nit) Niedokładne cytowanie linii: „43451–43477” jako komentarz przy aiTurnAwaitingBattle — w bazie to kod autozapisu (rotacja slotów, buildSaveGameSnapshot); komentarze o aiCmdResume/oczekiwaniu na bitwę są ok. 43645–43671 i 14975–14995. Pozostałe cytowane linie sprawdzone i zgodne: aiCmdResume 14973, aiTurnAwaitingBattle 14974, resetEndTurnBlockers 10541 (aiCmdResume=null 10562), prepareSessionForLoad→10607, doStartGame→51338, isSaveBlockedByBattle 43230, brak aiCmdResume/aiTurnAwaitingBattle w buildSaveGameSnapshot (od 42842; grep potwierdza).

## Co jest poprawne (zweryfikowane)
- Allowlista i zakazy: brak zmian poza runs/**; brak naruszeń WERSJE.md/gra-robocza/rust-port; brak osłabionych testów; brak zmian logiki gry.
- Dowody statyczne pkt 1–3 raportu zgodne z kodem (poza nitem 7). Raport uczciwie nie twierdzi BŁĘDU GRY i oznacza NIE_ZMIERZONO.

## Podsumowanie
Uczciwość raportu dobra, ale praca nie została wykonana: zero pomiaru, dwie zgłoszone blokady są nieprawdziwe (hak seeda istnieje; kolejka Codexa istnieje), reszta niepodjęta. Kandydat nie spełnia kryterium binarnego (tabela A/B albo NIE_ZMIERZONO z realną, sprawdzoną blokadą). FAIL, runda 2 z tym samym ID.

## UWAGI-DLA-ORKIESTRATORA
- Poprawne ścieżki materiałów na `origin/codex/auto-infra-roads-frontier-intake`: `dyspozycje/autobot/KOLEJKA-PRZEJECIA-20261130.md`, `dyspozycje/analizy/ZAPIS-STAN-POPRAWKI-2026-11-28.md`, `dyspozycje/analizy/ZAPIS-STAN-AUDYT-2026-11-28.md`, `dyspozycje/autobot/runs/R-WEB-SAVESTATEFIX-AI-RESUME-RECOVERY-Q1/00-dispatch.md`. W dispatchu rundy 2 podać pełne ścieżki.
- Wskazówka do rundy 2: `?civTest=1&civSeed=<n>`, wzorce save/load w gra/tools (ai-plus10-live-roundtrip-test.cjs, saveload-praca-pool-live-test.cjs), build tylko `node ./node_modules/vite/bin/vite.js build --outDir /tmp/<katalog> --emptyOutDir`, lokalny HTTP.
