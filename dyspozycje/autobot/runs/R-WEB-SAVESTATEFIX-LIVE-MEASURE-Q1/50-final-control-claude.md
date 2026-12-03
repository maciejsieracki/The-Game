# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — Final Control (runda 3/5, Sonnet)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zmiana tylko w narzędziu testowym)
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: Niezależny werdykt dla kandydata 1f00d0e12 (baza 4aadd3f019be81610f315391e6a8477006969167): pomiar A2 (wczytanie zapisu, 6 tur) i B (zapis w oknie przedbitewnym tury AI).
ZMIANY/COMMIT: kandydat 1f00d0e12. `git merge-base --is-ancestor 4aadd3f01 1f00d0e12` = TAK. `git diff --stat 4aadd3f01 1f00d0e12`: 23 plików, +163852; poza runs/R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1/** wyłącznie gra/tools/savestate-live-r3.cjs (mieści się w allowliście). Zero zmian gra/src, gra/data, WERSJE.md, gra-robocza, rust-port.
TESTY (własne, z surowego wyjścia):
- node --check gra/tools/savestate-live-r3.cjs: SYNTAX_OK; git diff --check 4aadd3f01..1f00d0e12: czysto.
- tsc i 5 bramek referencyjnych: NIE URUCHOMIONE — świeży worktree nie ma gra/node_modules, a diff nie dotyka gra/src ani gra/data, więc wynik byłby identyczny z bazą 4aadd3f01 (kod gry bajt w bajt ten sam). Powód pominięcia, nie wynik.
- Weryfikacja surowych dowodów: 6 plików a2-seed*-T*.json → summary porownanie 7, miastaJednostkiZgodne 7, skarbZgodny 7 w każdym (42/42). analiza-B.txt: seed 4242 i 1 — control: ruchy AI 3, zapis: {} (0 ruchów), okna save [3,4] vs control [3]; skarb delta control +9 vs save {}. Seed 2 zgodnie z raportem Operatora.
- Weryfikacja przyczyny w kodzie (bez zmian): main.ts:43233 isSaveBlockedByBattle = isBattleSceneOpen()||isPostBattleSummaryOpen() (bez okna przedbitewnego AI); main.ts:43259 persistSaveToSlot bramkuje tylko to; main.ts:10561-10562 zerowanie aiTurnAwaitingBattle/aiCmdResume przy wczytaniu; main.ts:14973 aiCmdResume = zmienna sesji. Linie zgodne z raportem.
- Zrzuty: MD5 war-control-4242-await-T3.png = war-save-4242-okno-przedbitewne.png = 5d57a7c4... (potwierdza obronę zarzutu 3: ten sam stan przed kliknięciem); war-save-4242-po-wczytaniu.png ma inny MD5.
OCENA ZARZUTÓW EVALUATORA: (1) nagłówek `war` vs argv — poprawiony w 1f00d0e12 (strażnik usage), zamknięty. (2) ograniczenia pomiaru — uczciwie ujęte jako NIE_ZMIERZONO, informacyjne, bez wymaganej zmiany (ODDAL). (3) zrzut nadpisany — odrzucenie zasadne (identyczny MD5, deterministyczny seed); nie wpływa na wniosek.
POZIOM USTAWIEŃ: trudność Trudny, koszty Wysoki x4, kultura/dyplomacja trudne, barbarzyńcy Trudny, rzeki Dużo (najwyższy nazwany; liczby 9 w API brak), civTypes 14. Wyjątek battleAlwaysManual=true w B uzasadniony (bez tego okna przedbitewnego nie ma); przyjmuję.
WNIOSEK: A2 zgodne 42/42, licznik cudu przeżywa zapis 6/6; B RÓŻNE 3/3 — BŁĄD GRY potwierdzony: zapis z okna przedbitewnego ataku AI przechodzi, po wczytaniu reszta fazy AI i bitwa przepadają. Kryterium binarne spełnione.
BLOKADY: brak blokujących. NIE_ZMIERZONO (bez zmian): HP jednostek, zawartość aiCmdResume, Menu->Zapisz w oknie, licznik cudu po 6 turach, atak na jednostkę w polu, barbarzyńcy w B; różnicy po 6 turach w B nie przypisuję wyłącznie utracie wznowienia.
RUNDY: 3/5. Werdykt FC: PASS-WITH-NOTES.
NASTĘPNY KROK: integracja orkiestratora (raport + narzędzie, bez kodu gry); temat naprawczy R-WEB-* z pytaniem ABC do właściciela (zablokować zapis w oknie ataku AI vs przywracać okno). Harness savestate-live-r3.cjs do użycia jako test regresyjny.
UWAGI-DLA-ORKIESTRATORA: sprzątnąć gra/node_modules (dowiązanie w worktree operatora) i /tmp/savestate-live-r3 (~100 MB).
DEPLOY/PUSH: NIE WYKONANO
