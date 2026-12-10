# Evaluator — R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1

STATUS: FAIL
DOMAIN: GAME (pomiar na żywo; zero zmian gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: zmierzyć na żywo Z1–Z4 po FALI 990
ZMIANY/COMMIT: oceniany kandydat 39e8288ef vs baza 886a4736a. `git diff --name-only`: tylko 10-operator-claude.md i pomiary/live-z1.cjs (allowlista OK, zero zmian w gra/, zero osłabionych testów, zero zmian logiki).
TESTY: tsc / 5 bramek referencyjnych / testy tematu: kod gra/ identyczny z bazą (diff w gra/ pusty), więc wynik = wynik bazy; nie uruchamiano ponownie (NIE ZMIERZONO osobno). Kandydat nie zawiera testów dowodowych ani pomiarów, więc własna mutacja nie ma czego badać. Pomiar live: brak w kandydacie.

## Zarzuty
1. Z1 (kontrola pozytywna) NIE wykonana. Raport Operatora to BLOCK z samej analizy kodu; zero uruchomienia przeglądarki, zero bundla. Dispatch r2 dopuszczał fallback („zrenderuj panel audiencji tym samym kodem UI i oznacz bez pełnej gry”) — nie użyto. Dowód: 10-operator-claude.md, sekcja BLOKADY („Bundle vite NIE uruchomiony”).
2. Z3 (zasłona hot-seat po wczytaniu z menu / zmiana fotela / powtórka 1-os.) NIE zmierzone; uzasadnienie „osobny skrypt, nie kopia r1” nie jest powodem technicznym. W repo są gotowe skrypty live hot-seat (gra/tools/hotseat-etap6d-podetap-c-live-saveload-test.cjs, saveload-hud-cache-hotseat-live-test.cjs, R-HOTSEAT-FOTEL2-CYWILIZACJA-BLEDNA-live-test.cjs) oraz L2/L3 z LIVERENDER-r2 wskazane w dispatchu. Dispatch zakazuje BLOCK z powodu „zakres nie mieści się w rundzie”.
3. Z4 (otwarta oferta z ruda_zelaza przez zapis→wczytanie) NIE zmierzone; powód („wymaga stanu koszyka”) nie jest blokadą techniczną — haki __aiTradeWiringTestDebug.setStock i zapis/wczytanie istnieją.
4. Z2 (nazwy „Płytkie morze” / „Polarny” w tooltipie) NIE zmierzone; dispatch dopuszczał render tym samym kodem UI z oznaczeniem „bez żywej mapy”; nie podjęto próby.
5. Naruszenie kolejności i zasady „zrób część i zacommituj”: dispatch r2 kazał Z1→Z3→Z4→Z2 z commitem po każdym; w commicie jest tylko niezmieniona kopia live-z1.cjs z r1 i raport BLOCK. Brak PNG, brak wyniku kontroli pozytywnej.
6. Teza „brak haka do postawienia budynku/aktywnej etykiety” jest częściowo zgodna z kodem (grep cityBuilt w main.ts nie wykazuje haka testowego), ale opcja (ii) — fixture zapisu z warzelnią w runs/ — była osiągalna w allowliście i nie została próbowana.
7. Tabela Z1–Z4 nie zawiera żadnej wartości zmierzonej na żywo; Z1b/Z1c to przepisane wyniki r1, które sam raport uznaje za niedowodowe.

## Co zgodne
Allowlista, brak zmian gra/, brak push/deploy, uczciwe NIE ZMIERZONO, poprawna analiza kodu Z1 (diplomacy-goods.ts: wpis ×0 tylko dla aktywnej etykiety), brak fałszywego kandydata błędu.

RUNDY: Evaluator, runda 2/5
NASTĘPNY KROK: r3 Operatora: Z3, Z4, Z2 na gotowych skryptach; Z1 przez fixture zapisu z warzelnią soli albo render panelu; commit po każdym kroku.
BLOKADY: brak
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: brak.
