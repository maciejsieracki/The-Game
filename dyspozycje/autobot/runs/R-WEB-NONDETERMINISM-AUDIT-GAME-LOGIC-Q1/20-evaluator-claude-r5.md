STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: audyt niedeterminizmu w logice gry; naprawy klasy A z dowodem
ZMIANY/COMMIT: ocena kandydata 2e6eebcea3c5708027fc7aad68383deaebbe6562 (baza 777ffdeed). Allowlista OK: gra/src/ui/preBattle.ts (+13/-2), gra/tools/{endturn-battle-deadlock-exec-test,nondet-clock-forced,nondet-clock-probe}.cjs, runs/**/r5-dane/**. Brak zmian gra/data, WERSJE.md, main.ts, SAVE_VERSION. Test K nie osłabiony (asercja zmieniona z "B kasowany" na "B przeżywa" + nowe K2).
TESTY (własne, na kandydacie, npm ci --ignore-scripts): tsc 0 | logic 213/213 | tech-tree 20/0 | research 33/0 | unit-replace 21/21 | combat 6/6 | unit-power 6/0 | ai-test 297/0 | save-block-ai-attack-window REAL_FAIL=0 MUTANT_FAIL=0 | exec-test 47 pass / 7 fail (B2, D2x2, D3x2, G5, F-M4 = te same 7 co na bazie).
MUTACJA WŁASNA: preBattle.ts z bazy 777ffdeed na kandydacie -> exec-test 45 pass / 9 fail; dodatkowo czerwone [K] i [K2] (czerwony->zielony potwierdzony). Plik przywrócony.
ZARZUTY:
1. BRAK RAPORTU RUNDY 5. 10-operator-claude.md na kandydacie nie ma sekcji RUNDA 5 (grep "RUNDA|r5" = 0; ostatni commit pliku to r2 4307ed02f), mimo że commit 2e6eebcea twierdzi "raport 10-operator-claude (RUNDA 5)". Dispatch r5 pkt (3) i kryterium (a)(b) wymagają raportu z werdyktem (a) TAK/NIE, liczbami i opisem; bez niego wyniki r5-dane są nieinterpretowalne (brak werdyktu zegara, brak diagnozy resetu odczytu tury, brak tabeli).
2. Pomiar (a) słabo uzasadniony. Z 14 przebiegów: 6 "≥20 tur" to s1337-r1, s4242-r1 (czyste) oraz s4242-r2/r3/r6/r7 zakończone porażką gracza (cities=0, gameOver) lub RESET; pozostałe 8 przerwane (<20 tur). W 3 przebiegach s1337 (r2,r3,r6) i 2 s4242 (r2,r3) wystąpił RESET odczytu tury do 1 z cities=0/awaitFirst — przyczyna NIE zdiagnozowana w raporcie (dispatch (1) wymagał diagnozy). Realnie ważne, "zdrowe" przebiegi: 2 (clockA=0, clockB=0).
3. Scenariusz wymuszony: CONTROL (bez wyjątku, wiek 9000 ms) pokazuje clockA=0 (flush-first otwiera bitwę przed zegarem) — to wspiera werdykt "zegar nie uruchamia się bez wyjątku", ale bez raportu nie jest to sformułowane; THROW base: clockA=1 (B skasowane), THROW fixed: clockA=0, pending=true, B pokazana po kliknięciu (sprawdzone w .out).
UWAGI (nie zarzuty): poprawka globalny lastFlushFailureAt jest minimalna (<40 linii), zerowany w clearDeferredAutoPreBattleQueue, ścieżka bez wyjątku nietknięta. 7 przedistniejących FAIL exec-testu poza zakresem.
BLOKADY: brak
RUNDY: ocena Evaluatora do r5/5
NASTĘPNY KROK: Final Control; kod i testy poprawki OK, brakuje raportu operatora r5 (zarzut 1) i zestawienia/werdyktu pomiaru (a) (zarzuty 2-3)
DEPLOY/PUSH: NIE WYKONANO
