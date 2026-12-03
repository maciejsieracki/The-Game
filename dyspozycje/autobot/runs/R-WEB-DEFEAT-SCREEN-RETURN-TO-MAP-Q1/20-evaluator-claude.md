# R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1
GOAL: Ekran porażki ma przycisk „Wróć na mapę” zamykający overlay bez cofania porażki i bez wznawiania tur.
KANDYDAT: c7e2e1701 (baza 108246343613a9e4519b89226d21f4dd3304b286), worktree detached.

## ZMIANY-COMMIT (allowlista)
`git diff --name-only baza..c7e2e1701`:
- dyspozycje/autobot/runs/.../10-operator-claude.md (allowlista OK)
- gra/src/main.ts (+3 linie, tylko callback no-op w pokazEkranPorazki; OK)
- gra/src/ui/victoryScreen.ts (+nowy opcjonalny parametr i przycisk; OK)
- gra/tools/defeat-screen-return-live-test.cjs (nowy; OK)
- gra/tools/defeat-screen-summary-live-test.cjs (POZA allowlistą, patrz zarzut 1)
Brak zmian w checkDefeat/checkVictory/gra/data/zapisie. Diff kodu gry przejrzany w całości: żadnych zmian logiki poza zakresem.

## TESTY (odtworzone samodzielnie, surowe wyniki)
- `tsc --noEmit -p tsconfig.json`: TSC=0 (0 błędów).
- logic-test 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0 (zgodnie z referencjami).
- defeat-screen-summary-test 25/0; victory-screen-test 11/0; defeat-last-city-test 14/0.
- defeat-screen-return-live-test (Chromium, 3 rozmiary): `WYNIK: pass=28 fail=0`; przyciski `["Wczytaj grę","Wróć na mapę","Rozpocznij od nowa"]`, noScroll/inViewport/hitIsButton true, po kliknięciu overlayCount=0, gameOver=true, turn=2, centerHitOverlay=false.
- defeat-screen-summary-live-test (zmodyfikowany): `51 passed, 0 failed`.
- WŁASNA mutacja (usunięcie `hideVictoryScreen()` z handlera kliku, przycisk zostaje): `WYNIK: pass=22 fail=6` — R3 i R5 czerwone na wszystkich 3 rozmiarach (overlayCount=1, centerHitOverlay=true). Plik przywrócony z kopii, `git status` czysty (poza artefaktem tools/.victory-screen-bundle.css wygenerowanym przez victory-screen-test, cofnięty).
- WŁASNY pomiar menu po powrocie (1280x720, ?playtest=mapa): po „Wróć na mapę” overlay=0; przycisk HUD „Menu” istnieje, elementFromPoint trafia w jego SPAN (nie zasłonięty); klik otwiera menu pauzy z przyciskami „Wróć do gry, Zapisz grę, Wczytaj grę[disabled: brak zapisu], Rozpocznij nową grę, Przejdź do menu głównego”; klik „Zapisz grę” otwiera dialog zapisu. Domyka lukę „NIE ZMIERZONO” z raportu Operatora.

## ZARZUTY (każdy do oceny Final Control; żaden nie jest twardym FAIL)
1. gra/tools/defeat-screen-summary-live-test.cjs: zmiana poza allowlistą dispatchu (asercja „dokładnie dwa przyciski” -> „trzy przyciski”, 5 linii). Zmiana jest konieczna i nie osłabia testu (zaostrza: sprawdza dokładną kolejność trzech tekstów; 51/0). Wymaga jedynie akceptacji orkiestratora. Dowód: git diff baza..c7e2e1701 -- ten plik.
2. Dowód „czerwony na bazie” jest mutacyjny, nie bezpośredni: Operator nie uruchomił testu live na samej bazie. Ocena: stan bazy = brak przycisku (kod przed zmianą, victoryScreen.ts nie renderował `vsc-return-map`), więc mutacja Operatora (wyłączenie przycisku) jest równoważna; test R2 sprawdza obecność przycisku w liście. Uwaga formalna, nie blokuje.
3. Poziom maksymalny (Trudny, koszty x4, rivers=9, civTypesCount=14 itd.) NIE ZMIERZONO ani przez Operatora, ani przeze mnie (hak ?playtest=mapa nie ustawia parametrów; poprawka dotyczy wyłącznie UI overlay i nie zależy od poziomu trudności). Zgodnie z zasadą testowania — luka formalna do jawnego zaakceptowania przez FC.
4. Po „Wróć na mapę” gracz ma klikalny przycisk „Zakończ turę”, który po cichu nic nie robi: blokada `gameOver` w endTurn tylko loguje `console.warn('[EndTurn] blocked: gameOver')` (main.ts ~43916), bez komunikatu dla gracza. UX-owa uwaga; poza zakresem dispatchu (nie zmieniać reguł), kandydat na osobny temat. Dowód: odczyt main.ts + R4 testu (tura bez zmian).
5. Escape po powrocie na mapę nie otwiera menu pauzy (pause menu = null w moim pomiarze); menu działa tylko przez przycisk HUD „Menu”. Nie ustalono, czy Escape otwiera menu w grze bez porażki (NIE ZMIERZONO na stanie bez porażki), więc nie wiadomo, czy to regresja; test Operatora nie obejmuje dostępu do menu po powrocie (moja próba to pokrywa jednorazowo, bez dodania do testu repo).
6. Brak asercji w teście repo, że menu pauzy/zapis jest dostępne po powrocie (cel dispatchu: „wejść do menu (Zapisz/Wczytaj/Nowa gra)”). Zachowanie potwierdzone moim pomiarem (patrz wyżej), ale nie zabezpieczone testem regresyjnym.

## BLOKADY
Brak.

## RUNDY
1/5. Ostatni werdykt: Operator PASS-WITH-NOTES; Evaluator PASS-WITH-NOTES (nie jest werdyktem końcowym).

## NASTĘPNY KROK
Obrona (HAIKU) -> Final Control (SONNET); orkiestrator decyduje o zarzutach 1, 3, 5, 6 (ew. dopisanie asercji menu do testu live).

DEPLOY/PUSH: NIE WYKONANO
