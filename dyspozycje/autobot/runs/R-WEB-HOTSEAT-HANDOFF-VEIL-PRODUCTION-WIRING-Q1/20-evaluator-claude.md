STATUS: FAIL
DOMAIN: GAME (hot-seat)
TEMAT: R-WEB-HOTSEAT-HANDOFF-VEIL-PRODUCTION-WIRING-Q1 (K-HS1=A)
GOAL: zasłona „Kliknij aby kontynuować” przy każdym przekazaniu fotela w produkcji hot-seat; gra jednoosobowa bez zmian.
ROLA: Evaluator (niezależny; nie wydaje werdyktu końcowego, tylko zarzuty)
KANDYDAT: 1821c1de1758c71cd7427c2ae390f926180ef0d2 (baza 12af286086543d03a22202a9352ae11223c0d8c1)

ZMIANY/COMMIT (allowlista): git diff --name-only baza..kandydat = gra/src/main.ts (+22), gra/tools/hotseat-handoff-veil-production-test.cjs (nowy, 105), dyspozycje/autobot/runs/<ID>/10-operator-claude.md. Wszystko w allowliście. hotSeatHandoff.ts, save.ts bez zmian. Brak osłabionych testów (żaden istniejący test nie zmieniony). Brak zmian logiki gry poza zasłoną (poza guardem w advanceSeat, patrz zarzut 1).

TESTY (własne uruchomienie, gra/, node_modules dowiązany z sąsiedniego worktree):
- tsc --noEmit: 1 błąd src/ui/eventViewport.ts(38,24) TS2488 (plik nietknięty przez kandydata, więc przedistniejący; zgodne z raportem operatora). Wynik referencyjny 0 NIE spełniony, ale nie z winy diffu.
- logic-test 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0.
- hotseat-handoff-veil-production-test: 14/0.
- hotseat-etap6c-economy-noop 70/0; hotseat-human-owners 29/0; hotseat-save-midround-seats 26/0; hotseat-etap7-saveload 59/0; end-turn-block-event 36/0; end-turn-modal-sequencing 41/0.
- hotseat-drugi-fotel-tura-test (live): CZERWONY/TIMEOUT. Log: pollUntil(world-end-turn-after-both-seats): timeout, stan = {"ready":false,"turn":1,"activeHumanOwnerId":49}, próba 2/3 padła (zamknięta przeglądarka). Przyczyna zweryfikowana w kodzie testu: linia 234 kończy turę fotela 1, linia 276 woła __eraTestDebug.endTurn() dla fotela 2 BEZ zamknięcia zasłony; advanceSeat() (nowy guard isHotSeatHandoffOpen) wraca po cichu. NIE ZMIERZONO na bazie (nie uruchomiono bazy), ale mechanizm jest jednoznaczny.
- end-turn-gameplay-runtime (brak WORLD_GEN_DIST) i end-turn-input-stability (brak chrome-headless-shell): INFRA środowiska, nie ocena kandydata.
- hotseat-etap4-noop, hotseat-etap6a-input-noop: nie zakończone w mojej sesji (długie), NIE ZMIERZONO.
- Mutacje własne na kopii (poza repo), test kontraktowy: usunięcie wywołania w advanceSeat 11/3 czerwony; usunięcie wywołania w endActiveHumanTurn 11/3 czerwony; kontynuacja no-op 13/1; guard single-player 13/1; guard fromId===toId 13/1; guard isHotSeatHandoffOpen w advanceSeat 13/1 — wszystkie wykryte. ALE: wywołanie pod `if (false)` (M-G) i wywołanie zakomentowane `// showHotSeatVeilOnSeatChange(activeId, nextSeat);` (M-H) => 14/0 ZIELONE (mutacje niewykryte).
- K6 (pomiar live 12 przejść) NIE spełniony: operator zmierzył 6-7 przejść, krok T4.2 zablokowany, zrzuty poza repo.

BLOKADY: brak.
RUNDY: 2/5 (ocena kandydata po r2 operatora)

ZARZUTY:
1. REGRESJA W ISTNIEJĄCYM TEŚCIE HOT-SEAT. gra/src/main.ts advanceSeat(), nowa linia `if (isHotSeatHandoffOpen()) return;` (cicha blokada) + gra/tools/hotseat-drugi-fotel-tura-test.cjs l. 276: test live kończy turę fotela 2 bez klikania zasłony, endTurn jest ignorowany, test przekracza 60 s (turn=1, aktywny 49). Dispatch wymagał K5: „wszystkie istniejące testy hot-seat” zielone lub dostosowane z opisem; test ani nie przeszedł, ani nie został dostosowany. Dotyczy też prawdopodobnie innych live testów kończących tury foteli bez zasłony (etap4-noop, etap6a, etap5 itd. — NIE ZMIERZONO w całości).
2. TEST DOWODOWY JEST WYŁĄCZNIE REGEKSOWYM KONTRAKTEM ŹRÓDŁA, NIE WYKONAWCZYM. gra/tools/hotseat-handoff-veil-production-test.cjs: mutacje M-G (`if (false) showHotSeatVeilOnSeatChange(...)`) i M-H (wywołanie w komentarzu `//`) dają 14/0. Test nie dowodzi, że zasłona faktycznie się pojawia; dispatch K2 wymagał testu, w którym „zmiana fotela musi wywołać zasłonę”. Brak mutacji „zasłona nie zasłania planszy” (operator sam: NIE ZMIERZONO) — K4 trzeci punkt niespełniony.
3. K6 NIESPEŁNIONY. Dispatch: 12 przejść z handoffOpen:true w każdym, zrzut z zasłoną, sprawdzenie AI między turami i działania „Zakończ turę” po kliknięciu. Operator: 6 przejść + T4.1, T4.2 zablokowane (canEnd=false), pozostałe NIE ZMIERZONO; przyczyna blokady nierozstrzygnięta; zrzuty tylko w scratchpadzie, nie w repo (runs/<ID>/ ich nie zawiera). Kandydat nie ma więc dowodu live wymaganego przez §9 pkt 6 (temat wizualny/UX = zrzut z żywego Chromium + dowód nietautologiczności).
4. K5 NIEKOMPLETNE W RAPORCIE OPERATORA. Operator zgłosił logic-test i 4 bramki referencyjne jako NIE ZMIERZONO oraz większość testów hot-seat jako przerwaną; tsc z błędem TS2488 niezweryfikowany na bazie. (Evaluator domknął część: logic/tech/research/unit-replace/combat/unit-power zielone; tsc błąd przedistniejący w nietkniętym pliku.) Zarzut formalny wobec kompletności raportu operatora.
5. RYZYKO GUARDA: `if (isHotSeatHandoffOpen()) return;` jest bezgłośny (bez hintEndTurnBlocked) i stoi PRZED healStuckDeferredPreBattleQueue/bramkami — nie ma żadnej informacji dla gracza ani testów, dlaczego „Zakończ turę”/N nie działa; to ta sama klasa deadlocku co w zarzucie 1. Uwaga projektowa, nie błąd sam w sobie.
6. UWAGA (nie zarzut krytyczny): wczytanie zapisu w hot-seat nie pokazuje zasłony (zgłoszone przez operatora jako luka dispatchu, zgodnie z poleceniem „opisz w raporcie”). Zasłona w nowej rundzie pojawia się po runWorldEndTurn, w bloku try przed finally (po `await`); przy gameOver/eliminacji fotela 1 nie zbadano zachowania — NIE ZMIERZONO.

NASTĘPNY KROK: Final Control / obrona operatora: (a) dostosować hotseat-drugi-fotel-tura-test i inne live testy (zamknięcie zasłony przed kolejnym endTurn, z opisem); (b) test wykonawczy lub przynajmniej odporny na komentarze/martwy kod; (c) kompletny pomiar live 12 przejść + zrzut w runs/<ID>/.

DEPLOY/PUSH: NIE WYKONANO
