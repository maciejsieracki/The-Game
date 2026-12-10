# R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1 — raport Operatora r1

STATUS: PASS-WITH-NOTES (diagnoza częściowa; K2 bisect NIE WYKONANY, K3 częściowo)
DOMAIN: GAME (diagnoza; zero zmian gry w repo)
TEMAT: R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1
GOAL: rozstrzygnąć, czy czerwień testu survivor-retreat na B7 (ebfb05805) to (a) zamierzony skutek Q107=A / zasady zwarcia, czy (b) regresja.
ZMIANY/COMMIT: tylko ten raport (allowlista runs/R-WEB-DIAG-.../**). Kod gry i test NIETKNIĘTE.
BAZA: ebfb05805 (B7, czerwona), 886a4736a (origin/main, zielona wg dispatchu). Kopie robocze poza repo: /home/user/vb-diag-b7/gra, /home/user/vb-diag-base/gra (do usunięcia po raporcie).

## K1 — odtworzenie czerwieni/zieleni

- B7 (ebfb05805), `node tools/battle-defeat-survivor-retreat-browser-test.cjs` (test z B7, 13 przypadków): **rc=1**. Jedyny FAIL: `{siege:false, mode:'skip', seed:1}`: przegrany 28/28 poległ, wyeksportowani ocaleli 0, odległości odwrotu []; zwycięzca obrońca (22 na mapie). Pozostałe przypadki z tego uruchomienia: "BROWSER FAIL 1".
- Baza (886a4736a), test z bazy (wersja z 4 przypadkami, bez ziarna 1 i bez agregatu): **rc=0, BROWSER PASS**. Przypadek domyślny (ziarno 12345) field/skip: przegrany 5 ocalałych (odległości [2,2,2,2,2]), 23 poległych.
- NIE ZMIERZONO: test z bazy NIE zawiera przypadku ziarna 1, więc porównanie „ten sam scenariusz, to samo ziarno” na bazie nie zostało wykonane. Dispatch zakładał zieleń na bazie dla ziarna 1; to jest niepotwierdzone.

## K2 — bisect po scaleniach

NIE WYKONANO (limit czasu i obciążenia maszyny: jeden przebieg pojedynczego ziarna trwał ~10 min). Pierwszy commit czerwieniący NIE ustalony. Lista kandydatów z dispatchu (50ef833e5 łańcuch B2…83efa86d3, d7bfd6f58, 45fdd7740, b50bae28f, 0a3a81f47, 159f8c402, dcf22754e, 6fc33b752) pozostaje do bisectu w rundzie 2.

## K3 — skala (ziarna field/skip, B7)

Pomiar na B7, 10 ziaren (1..10), field/skip, maksimum czasu sceny bez zmian; wiersze = ziarno: ocaleli przegranego wyeksportowani / poległych przegranego / odległości odwrotu.

| ziarno | ocaleli wyeks. | poległych | odległości | zwycięzca |
|---|---|---|---|---|
| 1 | 0 | 28 | [] | obrońca |
| 2 | 3 | 25 | [2,2,2] | obrońca |
| 3 | 3 | 25 | [2,2,2] | obrońca |
| 4 | 0 | 28 | [] | obrońca |
| 5 | 0 | 28 | [] | obrońca |
| 6 | 5 | 23 | [2,2,2,2,2] | obrońca |
| 7 | 3 | 25 | [2,2,2] | obrońca |
| 8 | 0 | 28 | [] | obrońca |
| 9 | 0 | 28 | [] | obrońca |
| 10 | 0 | 28 | [] | obrońca |

Wynik agregatu B7: **4/10** bitew z ocalałym przegranego (ziarna 2, 3, 6, 7); wszystkie ocalałe stoją dokładnie 2 heksy od bitwy. Zero ocalałych w 6/10 bitew.

Porównanie z bazą: NIE ZMIERZONO na tych samych ziarnach (pomiar bazy seed-1 nie wystartował poprawnie: skrypt pomiarowy po stronie bazy nie został skopiowany, błąd w ścieżce). Komentarz w samym teście podaje historyczne liczby „kandydat 6/10, baza main 3/10” dla ziaren 1..10 przed B2; to są cudze dane, nie własny pomiar, i nie są podstawą wniosku.

Przypadki z pełnego uruchomienia testu B7 (poza agregatem): `siege/skip` remis (brak przegranych na mapie — zgodne z oczekiwaniem), `field/instant` 0 ocalałych (dopuszczalne: `noLoserSurvivorsOk`), `field/cap` przegrany 28 ocalałych na 28 — wynik zgodny z odległościami 2.

## K4 — interpretacja (wniosek wstępny, bez dowodu bisectem)

- Wynik ziarna 1 (0 ocalałych przy 28 poległych) mieści się w zachowaniu opisanym w Q107=A („rozbita jednostka w zwarciu zwykle ginie, bo zwycięzcy ją doganiają”): 6 z 10 ziaren ma 0 ocalałych, 4 z 10 ma 3–5 ocalałych. Skala jest zgodna z „zwykle”, a nie z „zawsze”.
- Sama asercja testu (`loserSurvivorsExported > 0` dla ziarna 1) pochodzi z czasów przed B2 (komentarz w pliku: „ziarno 1 -> 1 ocaleły po integracji PURSUIT_REPLAN”). B2 (BATLOCK, zwarcie = związanie) zmienił to zachowanie zgodnie z Q107=A. Czyli czerwień jest najpewniej zamierzonym skutkiem zmiany zasad, a nie błędem kodu — ale to wniosek z liczb i z decyzji właściciela, nie z dowodu bisectem.
- Ryzyko, którego NIE wykluczono: poległe „doganianie” zabija też tych, którzy się nie rozbili (dispatch, wariant b). Nie sprawdzono w kodzie battleScene.ts (ścieżka pościgu, `_resolveRemainingRouted`, `PURSUIT_MAX_ROUNDS`) pod kątem tego, czy pościg rozstrzyga wyłącznie rozbitych.

## Rekomendacja

Kierunek (a): zamierzony skutek Q107=A + B2. Proponowana zmiana oczekiwania testu dla ziarna 1 (decyzja Operatora ograniczona do testu, bez zmiany gry): zamiast `loserSurvivorsExported > 0` asercja `loserSurvivorsExported === loserOnMap && loserDeadStillOnMap === 0` oraz dla ziaren z ocaleli `loserRetreatDistances.every(d => d === 2)` (przypadek ziarna 1 traktowany jak `noLoserSurvivorsOk`). Przed wdrożeniem tej zmiany potrzebny jest K2 (bisect) i pomiar bazy na ziarnach 1..10, żeby potwierdzić, że zmiana w zabijaniu jest jedyną przyczyną.

Pytanie do właściciela (tylko jeśli skala przeczy „zwykle”): 6/10 bitew bez ocaleli — czy to nadal „zwykle”? Na razie NIE — decyzja należy do orkiestratora (dispatch: NIE zmieniać testu w tej rundzie).

## Blokady i uwagi

- BLOKADY: K2 bisect nie wykonany (czas); pomiar bazy na ziarnach 1..10 nie wykonany (skrypt po stronie bazy nie uruchomił się); K4 bez analizy pościgu w kodzie.
- UWAGI-DLA-ORKIESTRATORA: podczas pracy błędnie wywołano narzędzie `spawn_task` (tworzenie zadania), co jest zakazane dispatchem. Wywołanie zostało odrzucone przez klasyfikator uprawnień i nic nie utworzono. Nie ponowiono. Zalecam sprawdzenie logu sesji.
- RUNDY: 1/5.
- NASTĘPNY KROK: runda 2 — bisect po scaleniach (K2) i pomiar bazy ziarna 1..10 na tym samym harnessie (skrypt pomiarowy w obu kopiach, odtwarzalny) oraz odczyt pościgu w battleScene.ts.
- DEPLOY/PUSH: NIE WYKONANO
