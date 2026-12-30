STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RYWALE-FILTR-ODLEGLOSCI-20261225
GOAL: Po założeniu pierwszego miasta gracza sesja portu ma te same miasta-państwa typu gracza i te same miasta obcych cywilizacji co web; strzeże tego test z wektorami z uruchomionego pinu 07d2fbd72.

GOAL NIE JEST OSIĄGNIĘTY. Port różni się od webu na 38 z 63 zmierzonych map. Obie przyczyny leżą w `rust-port/engine/src/domain/playable/first_city.rs`, czyli poza allowlistą. Zgodnie z dispatchem (kryterium 5) to BLOCK. Kodu gry nie zmieniałem.

## 1. Lista bez filtra (podejrzenie z wyzwalacza): nie jest przyczyną

- Web: `pendingSameTypeRivalHexes` (`cluster-start.ts:423`) jest tylko kopiowana (`main.ts:10903`), zerowana przed spawnem (`main.ts:11070`) i liczona w diagnostyce (`main.ts:30645`). Drugie użycie to zajęte pola przy szukaniu drugiego fotela (`cluster-start.ts:332`). Miasta powstają z kandydatów liczonych od nowa wokół założonej stolicy (`main.ts:11080` i dalej).
- Port robi to samo: kopia w `start_position.rs:513`, drugi fotel `:458`, zerowanie w `first_city.rs:341`, kandydaci liczeni od nowa.
- Plan startu (start, lista rywali, ich właściciele, miasta obce) i skrót mapy są równe webowi na 63 z 63 map. `start_position.rs` i `cluster_rivals.rs` nie wymagają zmian.

## 2. BLOCK: dwie przyczyny w `playable/first_city.rs`

A. `check_can_found` (`:198`) bierze próg `min_dist_start_city_state()` = 5, czyli odstęp miast-państw w klastrze (web `clusters.ts:43`, `:50`). Web `canFoundCity` używa `MIN_CITY_DISTANCE_START_CITY_STATE` = 3 (`cities.ts:1119`, `:1303-1305`). Port odrzuca więc miasta, które web zakłada. To ta sama pomyłka, którą dispatch opisuje dla podświetlenia budowy: dotyczy też zakładania miast na starcie.

B. `FoundContext::start_city_state_owners` jest zbierane w `found_first_city` przed `spawn_pending_same_type_rivals`, więc nie zawiera właścicieli miast-państw typu gracza. Web ustawia `startCityState = true` na każdym takim mieście zaraz po założeniu. Obca stolica obok miasta-państwa gracza jest w porcie sprawdzana progiem 5 zamiast 3.

Proponowana poprawka dla właściciela pliku (sprawdzona na kopii, nie w worktree):
- A: w `check_can_found` użyć `start_position::min_city_distance_start_city_state()`;
- B: po `spawn_pending_same_type_rivals`, a przed `spawn_pending_foreign_clusters`, dodać do `start_city_state_owners` właścicieli z `plan.simplified_diplomacy_owners`;
- w tym samym commicie opróżnić `KNOWN_GAPS` w nowym teście (test sam tego zażąda: wpis zgodny z webem daje czerwień).

## 3. Pomiar web i port po założeniu pierwszego miasta

63 mapy, 252 założenia (189 na polu innym niż środek). Malenki: 36 map = 4 typy świata x 3 seedy x 3 liczby miast-państw (domyślna, największa z kreatora, 9). Mały: 27 map = 4 typy x 3 seedy x (domyślna, największa) oraz 9 tylko dla kontynentów. W 38 mapach web odrzuca co najmniej jednego kandydata z powodu odległości.

| Stan portu | Mapy bez różnic | Założenia z różną listą miast |
|---|---|---|
| kod bieżący | 25 z 63 | 108 z 252 (w tym 24 w miejscu startu) |
| kopia z poprawką A | 55 z 63 | 9 z 252 |
| kopia z poprawkami A i B | 63 z 63 | 0 z 252 |

- W każdej z 108 różnic port ma mniej miast niż web: o 1 (52), 2 (24), 3 (15), 4 (8), 5 (5) lub 7 (4). Kolejne miasta tej samej cywilizacji mogą przez to dostać inne nazwy.
- Przy domyślnych miastach-państwach i starcie w środku: 4 z 12 map Malenki i 2 z 12 map Mały.
- Przykład w miejscu startu: Malenki/wyspy/777, 4 miasta-państwa: port 18 miast, web 21.
- NIE_ZMIERZONO: 9 map Mały z 9 miastami-państwami na pangei, wyspach i ziemi; pozostałe rozmiary map; drugi fotel. Wartość 9 to górne ograniczenie webu, kreator jej nie oferuje.
- Web z sweepu pochodzi z 2026-12-25 (kod webu porównany dziś z pinem: identyczny). Porównanie z portem wykonałem dziś w całości od nowa, na silniku z dołączonym wip e5fad4d3f.

Sposób uruchomienia webu: 13 funkcji zamkniętych w `main.ts`, w tym `applyClusterStartPlan`, `tryFoundPlayerCityAt`, `spawnPendingSameTypeRivals` i `spawnPendingForeignClusters`, generator wycina z pinu i wykonuje bez zmiany treści (tylko zdjęcie typów przez esbuild). Importowane funkcje są prawdziwe. Zaślepki to render, HUD, mgła, jednostki i domyślne ustawienia gospodarki, wymienione jawnie na liście `NOOP`. Nieznany identyfikator przerywa działanie.

## 4. Sprawdzenie przejętej pracy

- W `src/` i w testach nie ma mutacji próbnej: diff `rust-port/engine/src` wobec e5fad4d3f jest pusty. Mutacje były tylko w osobnej kopii.
- Wektory testu wygenerowane dziś ponownie z pinu: plik identyczny bajt w bajt.
- Jedyna moja zmiana w teście: poprawiony numer linii w komentarzu (`clusters.ts:43`).

ZMIANY/COMMIT: nowy test `rust-port/engine/tests/p6_d4_rival_distance.rs`, `p6_d4_rival_distance_vectors/` (generator i 8 map), pliki `tests/suites/**` z generate.py, dispatch i ten raport. `src/` bez zmian. SHA końcowego commita podaje wynik etapu (commit zawiera ten plik).

Test porównuje 8 map i 19 założeń. Siedem założeń na pięciu mapach jest na jawnej liście `KNOWN_GAPS` i nie jest wymagane jako zgodne: ZIELONY TEST NIE OZNACZA zgodności z webem, dopóki lista nie jest pusta. Dla tych siedmiu test pilnuje tylko, że różnica nadal istnieje.

TESTY (dziś, 1.100.1):
- `p6_d4_rival_distance`: 2 z 2, 11,2 s lokalnie (profilu CI nie mierzyłem);
- pełne suite_g04 (nowy test, p6_d4_start_hex, p6_d4_start_city_names, p6_d4_genopts_session): 329 zdanych, 0 błędów, 4 pominięte; żaden z pominiętych nie jest nowy;
- pełne suite_g06 (p6_m00_skeleton): 330 zdanych; suite_guard: 7 zdanych;
- `clippy --locked --all-targets -D warnings`: exit 0. Pierwsze uruchomienie przerwał limit czasu zadania w tle, wynik jest z powtórki;
- `cargo fmt --check`, `git diff --check`, `generate.py` (0 zmian): zielone;
- KOD-EN: 0 trafień, 1 ostrzeżenie nieblokujące (tekst powodu odrzucenia z webu);
- diff wobec e5fad4d3f mieści się w allowliście.

Mutacje na kopii silnika, każda czerwieni test, i na kodzie bieżącym, i na kopii z poprawkami A i B:
- M1: próg planu 3 → 5;
- M2: próg planu 5 → 3;
- M3: pominięte odrzucanie kolizji w planie;
- M4: pominięte sprawdzenie odległości w `check_can_found`;
- M5: odwrócona kolejność kandydatów.
Bez mutacji test jest zielony w obu wariantach. Pełne A i B na kodzie z listą `KNOWN_GAPS` też czerwieni test, zgodnie z zamierzeniem.

KRYTERIA: 1 PRAWDA, 2 PRAWDA (zmierzone), 3 PRAWDA, 4 PRAWDA, 5 BLOCK (przyczyny ustalone, plik poza allowlistą), 6 PRAWDA, 7 PRAWDA, 8 PRAWDA. GOAL: FAŁSZ do czasu poprawki w `first_city.rs`.

BLOKADY: `rust-port/engine/src/domain/playable/first_city.rs` poza allowlistą (pozycja 7 w toku). Potrzebna decyzja kierownika działu: rozszerzyć allowlistę tego tematu o ten plik albo przekazać poprawki A i B właścicielowi pozycji 7. Wybór zachowania nie jest potrzebny, web rozstrzyga.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; równolegle decyzja kierownika o pliku `first_city.rs`.
DEPLOY/PUSH: NIE WYKONANO

Dane robocze: /tmp/claude-0/s/130721666475/scratchpad/wf-rywale-odleglosc (`all.json`: web, 63 mapy; `a-none.log`, `a-FIXA.log`, `a-FIXAB.log`: port; `n-*.log`, `nf-*.log`: mutacje).
