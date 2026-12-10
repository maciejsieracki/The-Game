# Final Control — R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1

STATUS: FAIL
DOMAIN: GAME (pomiar na zywo; zero zmian gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: zmierzyc na zywo Z1-Z4 po FALI 990 (x0 przy Soli/Koniu/Zelazie, nazwy terenow, zaslona hot-seat z menu, trwalosc oferty ruda_zelaza).
ZMIANY/COMMIT: kandydat 50e30075c; baza 886a4736a jest przodkiem (merge-base --is-ancestor: OK). git diff --stat 886a4736a..50e30075c: 1 plik, +39 (runs/<ID>/30-obrona-claude.md). Zero zmian gra/. Allowlista zachowana.

## Ustalenia
1. Kandydat 50e30075c NIE jest potomkiem fa3b685bb (commit raportu Operatora r1 z live-z1.cjs, z1-result.json, 2 PNG i 10-operator-claude.md). W katalogu runow kandydata jest tylko plik obrony; artefakty pomiarowe r1 nie sa w jego historii (ls katalogu), choc obrona pisze, ze "pozostaja bez zmian".
2. Zarzuty Evaluatora 1,2,3,5,6,7 sa zasadne wobec r1 i obrona je przyjela: kandydat bledu "x0 nigdzie" wycofany slusznie (fixture bez aktywnego dostepu do zloza; filtr maxQty>0 dotyczy listy ofert, zamierzony wg Q122=B). Brak DECISION_REQUIRED dla Z1.
3. Zarzut 4 (Z2, Z3, Z4 NIE ZMIERZONE) pozostaje w mocy: obrona go przyjela i nie dostarczyla pomiarow. Zmierzono 0 z 4 celow poprawnie (Z1 uniewazniony metodycznie, brak kontroli pozytywnej LIVE). Uzasadnienie "czas sesji" sprzeczne z dodatkiem dispatchu.
4. Obrona jest uczciwa (NIE ZMIERZONO tam, gdzie nie zmierzono), ale sama nie realizuje celu: FAIL, nie PASS-WITH-NOTES.
5. Zarzut 6: czesciowe odrzucenie obrony (testy jednostkowe jako kontrola pozytywna) przyjete jako dowod pomocniczy, nie zastepuje kontroli LIVE wymaganej dispatchem.

TESTY: nie uruchamiano tsc ani bramek referencyjnych — diff kandydata = 1 plik .md, kod identyczny z baza, wynik bramek bylby tozsamy z baza i bez wartosci dowodowej dla tematu. Pomiary live Z1-Z4: NIE ZMIERZONO (to zadanie Operatora).
BLOKADY: Z2, Z3, Z4, kontrola pozytywna LIVE Z1 (aktywny dostep + zapas 0 => "x0") oraz Z1c dla listy dobr audiencji/karty umowy NIE ZMIERZONE; artefakty r1 poza historia kandydata.
RUNDY: 2/5 (FC po r2)
NASTEPNY KROK: runda 3 Operatora (Haiku; Sonnet dopiero po 2 nieudanych rundach Haiku z uzasadnieniem), baza = 886a4736a + artefakty r1 (fa3b685bb) + obrona (50e30075c). Zakres: Z1 z aktywnym dostepem (Sol/Kon/Zelazo, zapas 0 i 3, lista dobr audiencji + karta umowy; nazwy przez textContent, nie innerText), Z2 "Plytkie morze"/"Polarny", Z3 zaslona hot-seat z menu glownego + zmiana fotela + kontrola 1-osobowa, Z4 oferta ruda_zelaza przez zapis->wczytanie. Zadeklarowac poziomy ustawien (maksimum). Commit po kazdej grupie.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: nie integrowac 50e30075c (brak wartosci kodowej, brak artefaktow pomiarowych). W r3 wskazac baze zawierajaca fa3b685bb i 50e30075c.
