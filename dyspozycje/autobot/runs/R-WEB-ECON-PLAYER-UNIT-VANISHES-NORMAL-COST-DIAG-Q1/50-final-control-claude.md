STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; bez zmian kodu gry)
TEMAT: R-WEB-ECON-PLAYER-UNIT-VANISHES-NORMAL-COST-DIAG-Q1
GOAL: ustalić, dlaczego Wojownik gracza znika w pomiarze "normalny" i czy to błąd gry.
ZMIANY/COMMIT: kandydat 4bfab0478c306a1e55dc1e28da4d16759c7f076d; merge-base --is-ancestor c6fd05575 -> 4bfab0478: OK. git diff --name-only c6fd05575..4bfab0478: wszystkie 11 plików pod runs/<ID>/ (0 plików poza allowlistą), gra/ nietknięta. Raport FC: ten plik.

WERYFIKACJA WŁASNA (liczby z surowego wyjścia)
- Patch r4 vs gra/src/game/post-battle-map.ts @c6fd05575: diff = 1 wstawiona linia (log __pbLoss w removeUnitById po l.115). Potwierdzone.
- Źródło: wipeDefenderOnCityCenter l.221, wołana l.659 przy winner==='atakujacy' && cityOnBattleHex. Uwaga FC: removeUnitById wołają też applyAutoLosses i inne ścieżki (hp<=0), więc przypisanie stosu "Mct" do wipeDefenderOnCityCenter pozostaje WNIOSKIEM, nie dowodem. Obrona to poprawnie przyznała.
- wyniki-R4-B-normalny-seed{123,42,4242}.json.gz: errors [] w 3 seriach; pbLoss obecny w perTurn; straty barbarzyńców ze stosem "uct".
- Obrona skorygowała werdykt do "NIE ROZSTRZYGNIĘTE OSTATECZNIE; wnioskowane, nie dowiedzione" - zgodne z dowodami. Zarzuty 1-6 Evaluatora: przyjęte, odpowiedzi adekwatne, żaden nie wymaga poprawki kodu.

OCENA
- Dowiedzione: obie jednostki startowe gracza usunięte w jednym wywołaniu ścieżki po bitwie (z barbarzyńcami), bez przyczyny w instrumentowanych ścieżkach (głód/rozwiązanie/eliminacja); Memfis -> -99 (rebelianci) w T36 (seed 123) i T37 (seed 42) wg raportu obrony (FC nie przeliczał ponownie dump.cities).
- Niedowiedzione: źródłowa funkcja usuwająca (Mct), komunikat/panel dla gracza, rola harnessu (brak serii kontrolnej), przyczyna buntu Memfis, pełny diff main.ts, przeniesienie wniosku na main (post-battle-map identyczny na main, reszta NIE PRZEGLĄDANA).
- Diagnoza nie rozstrzyga "błąd vs zamierzone"; decyzja projektowa (warianty A/B/C) należy do właściciela przez orkiestratora wg ZASAD ABC, nie do tego tematu.

TESTY: tsc i 5 bramek referencyjnych NIE URUCHAMIANO - zero zmian w gra/ (diff pusty), więc wynik identyczny jak baza; nie jest to pomiar. Testów jednostkowych tematu brak (diagnoza). Ustawienia pomiarów: maksimum racji/ulepszeń/barbarzyńców/tempa; poziom trudności "normal" z dispatchu (maksimum NIE ZMIERZONO).
BLOKADY: brak blokad procesu; luki merytoryczne jak wyżej (NIE ZMIERZONO).
RUNDY: FC 1/5 (łącznie Operator r1, Obrona r1, FC)
NASTĘPNY KROK: orkiestrator: integracja dokumentacji (bez deployu - gra bez zmian); temat następny: seria kontrolna z jednostką poza centrum + ustalenie funkcji źródłowej (etykiety/noteUnitLoss w ścieżce po bitwie) oraz #411 DIAG-LASTCITY2 (rebelia Memfis T36/T37); ewentualne pytanie ABC o grę dopiero po tym.
UWAGI-DLA-ORKIESTRATORA: dodać przyczynę straty w walce do instrumentacji unitFlow; #411 zaczynać od przejścia miasta na -99.
DEPLOY/PUSH: NIE WYKONANO
