STATUS: PASS-WITH-NOTES
DOMAIN: GAME (hot-seat)
TEMAT: R-WEB-HOTSEAT-HANDOFF-VEIL-AFTER-EVERY-LOAD-Q1 (HSVEIL3; Q125=A)
GOAL: zasłona hot-seat po KAŻDYM wczytaniu zapisu; jednoosobowa i gameOver bez zasłony; przekazanie między fotelami bez zmian.
ZMIANY-COMMIT: oceniany kandydat 8f09c3839 (baza e8be3d585). Allowlista OK: main.ts, hotSeatHandoff.ts, 2 testy hotseat-*, 10-operator-claude.md (git diff --stat). Brak zmian logiki gry poza ścieżką wczytania; showHotSeatVeilOnSeatChange (advanceSeat, endActiveHumanTurn) niezmieniony.
TESTY (własny przebieg, npm ci --ignore-scripts):
 - tsc --noEmit: jedyny błąd eventViewport.ts(38,24) TS2488 (znany).
 - hotseat-veil-load-test 9/0; hotseat-handoff-veil-production-test 17/0; hotseat-human-owners 29/0; hotseat-etap7-saveload 59/0; hotseat-etap5-no-leak PASS; hotseat-save-midround-seats 26/0.
 - logic-test 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat rc=0.
 - Własna mutacja: warunek `!gameOver && activeHumanOwnerId !== HUMAN_OWNER_PRIMARY` (zasłona tylko dla nie-pierwszego fotela) -> hotseat-veil-load-test 2 PASS / 7 FAIL, czyli test dowodowy wykrywa; main.ts przywrócony (git status czysty).
 - Reszta hotseat-* (35 plików): NIE ZMIERZONO w całości; testy live (np. hotseat-drugi-fotel-tura-test) padły w tym środowisku (Chromium zamknięty, rc=124, harness/infra), przebieg przerwany.
 - K5 live: NIE ZMIERZONO (Chromium w środowisku niestabilny).
BLOKADY: brak.
ZARZUTY:
 1. Test K2 jest wyłącznie strukturalny (AST); brak testu behawioralnego, że wczytanie z tym samym fotelem / z menu głównie pokazuje zasłonę, a 1-osobowa i gameOver nie (dispatch K2 wymagał behawioralnego lub AST - AST dopuszczalny, lecz zachowanie runtime niezweryfikowane). Waga: uwaga.
 2. K5 live niewykonane przez Operatora i przeze mnie (niedostępny stabilny Chromium) - zachowanie wizualne NIE ZMIERZONO. Waga: uwaga.
 3. Testy live w repo używające loadSlot (wiele ścieżek w main.ts) w hot-seat będą teraz miały zasłonę po wczytaniu, mogącą blokować kliknięcia; NIE ZMIERZONO, czy któryś hotseat-*/live test wymaga closeHotSeatVeil po loadSlot. Waga: uwaga.
 4. Zasłona wywoływana w loadGameFromSlot także gdy wczytanie z menu głównego (zamierzone Q125=A); etykieta "wczytanie zapisu / Wczytano zapis" - zgodna z dispatchem, opisana.
Brak osłabionych testów (zmiany testów tylko dostosowują liczby i kontrakt do nowego zachowania; mutanty zaktualizowane, 7 wykrytych).
RUNDY: 1/5
NASTĘPNY KROK: Final Control; opcjonalnie live K5 przy stabilnym Chromium.
DEPLOY-PUSH: NIE WYKONANO
