STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-EXEC-TEST-TECHNOTICE-GATE-COVERAGE-Q1
GOAL: asercja exec-testu: otwarta karta odkrycia technologii blokuje klik „Zakończ turę”; mutacja gałęzi isTechDiscoveryNoticeOpen w canPlayerInitiateEndTurn ma czerwienić test.
ZMIANY/COMMIT: brak zmian w kodzie testu (probe scenariusza [L] przywrócony przez git checkout). Commit zawiera wyłącznie ten raport.
TESTY:
- Baza 50a630365 (detached), gra/ npm ci --ignore-scripts (71 pakietów), node tools/endturn-battle-deadlock-exec-test.cjs: 54 pass, 0 fail (EXIT 0). Zgodne z ENDFIX.
- Probe scenariusza L (stub isTechDiscoveryNoticeOpen -> true, kolejka pusta, klik advanceSeat), uruchomiony na main.ts bazy: c1.ended=1 (koniec tury MIMO otwartej karty), hint=null, po zamknięciu endAfterClose=2. Wynik identyczny na źródle fixed i base (ta sama baza). Scenariusz [L] w obecnej formie założenia NIE jest spełniony przez kod.
- Mutacja M3 (usunięcie gałęzi isTechDiscoveryNoticeOpen w canPlayerInitiateEndTurn): NIE_ZMIERZONO jako mutacja, bo gałąź w tej funkcji NIE ISTNIEJE (patrz BLOKADY pkt 1).
- Mutacja M3b (usunięcie `if (isTechDiscoveryNoticeOpen()) return;` w healStuckDeferredPreBattleQueueOnEndTurnAttempt, main.ts:44153): NIE_ZMIERZONO (bez poprawnego scenariusza [L] nie ma co czerwienić).
- Bramki tsc/logic/tech-tree/research/unit-replace/combat/unit-power: NIE_ZMIERZONO (brak zmian w kodzie, nie uruchamiane).
BLOKADY:
1. Założenie dispatchu nie zgadza się z kodem. W gra/src/main.ts canPlayerInitiateEndTurn (od :43962) NIE ma sprawdzenia isTechDiscoveryNoticeOpen. Wszystkie wystąpienia:
   - :36116 i :51224 -- hak isOtherEndTurnModalOpen dla preBattle (kolejka, nie bramka kliku);
   - :44057 -- WEWNĄTRZ hintEndTurnBlocked (tylko podpowiedź tekstowa);
   - :44153 -- healStuck (bramka sprzątania kolejki).
   Skutek: advanceSeat (:50299) przy otwartej karcie i pustej kolejce kończy turę (probe powyżej). Blokada działa tylko w warstwie DOM: karta to `.tdn-back` z pointer-events:auto i aria-modal (gra/src/ui/techDiscoveryNotice.ts ~:245, ~:941), więc klik myszą w przycisk pod nią jest przechwytywany. Skrót klawiaturowy wywołujący advanceSeat (:29735, :30696) tej warstwy nie widzi.
2. Konsekwencja: test „klik NIE kończy tury przy otwartej karcie” może być zielony na bazie tylko po zmianie gra/src (dodanie bramki w canPlayerInitiateEndTurn) albo po asercji na mechanizm DOM (poza harnessem wykonawczym, który nie buduje DOM przycisku). Oba warianty wykraczają poza allowlistę (gra/src zakazane) lub poza zakres tests-only.
3. Do rozstrzygnięcia przez orkiestratora (nie rozstrzygam sam, bo może to być błąd gry): czy zamierzone jest, że skrót klawiaturowy kończy turę przy otwartej karcie odkrycia technologii. Kandydat BŁĄD-GRY do weryfikacji na żywo, a nie błąd testu.
4. Harness: mutacje czytają gra/src/main.ts z dysku (MAIN_FIXED), więc mutacja „w miejscu” zmienia też bazę; needle M8 (replaceOnce na `if (isTechDiscoveryNoticeOpen()) return;`) przerywa run wyjątkiem, gdy needle zniknął. To wyjaśnia przerwanie M3b wyjątkiem harnessu (nie asercją). Naprawa = ścieżka do KOPII main.ts (zmienna środowiskowa) albo mutacja tekstu bez czytania z dysku. NIE_ZMIERZONO: nie zaimplementowano, bo temat zablokowany na pkt 1.
RUNDY: 1/5 (zużyte: 1; ostatni werdykt: n/d, operator). Decyzja wymagana: pkt 1 i 3.
NASTĘPNY KROK: orkiestrator decyduje: (a) temat BŁĄD-GRY „skrót klawiaturowy / advanceSeat przy otwartej karcie technologii” (gra/src, pytanie ABC jeśli zamierzone); (b) zmiana zakresu na test mechanizmu DOM (wymaga harnessu z DOM przycisku); (c) zamknięcie jako NIE_DOTYCZY z uwagą o warstwie DOM. Bez decyzji nie ruszać gra/src.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Kandydat BŁĄD-GRY: advanceSeat nie sprawdza karty odkrycia technologii (aria-modal). Weryfikacja na żywo przed jakimkolwiek tematem naprawczym.
- Harness wymaga node_modules w gra/ (brak w świeżym worktree); użyto `npm ci --ignore-scripts` w worktree (bez build/dev).
