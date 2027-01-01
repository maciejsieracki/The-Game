STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PODZIAL-HANDLU-STAN-20270101 (D6-105)
GOAL: Podział Handlu w stanie sesji jak web (pin 07d2fbd72): pola w stanie, wpięcie w wejścia i turę ekonomii 1:1, zapis i wczytanie zachowują pola, stary zapis wczytuje się z domyślnymi. Kryteria K1-K4 z dispatchu.
ZMIANY/COMMIT: ocena commitu fc96c71785 (gałąź claude-wip/d6-handel). Nie zmieniano kodu ani gałęzi. Diff względem bazy 1e1dcfc23f: 3 pliki kodu w allowliście (rust-port/engine/src/domain/playable.rs, turn_economy_loop.rs, turn_economy_session.rs, łącznie +205/-1) plus katalog runu. Brak zmian w gra/, tests/, Cargo.toml, mapgen, render_frame. Allowlista: ZGODNA. git diff --check: czysto.
TESTY (pomiar własny, świeży worktree na fc96c71785, usunięty po ocenie):
  - cargo test --locked --lib podzial_handlu_stan: 3 passed, 0 failed.
  - Kontrola niepustości testu: tymczasowa asercja assert_ne!(tura(owner X), tura(owner Y)) przeszła, więc testy porównujące override z domyślnym nie są trywialne. Zmiana cofnięta (git checkout), worktree usunięty.
  - cargo test --locked --lib (civ-engine): 288 passed, 0 failed.
  - cargo fmt --all -- --check w rust-port/engine: czysto.
  - NIE powtórzono lokalnie: bridge_contract, suite_g01/g08/g09, clippy, tools/bramki-przed-push.mjs (wynik operatora 10-operator-r1.md niezweryfikowany).
  - Porównanie z uruchomionym webem (K2): NIE WYKONANO przez nikogo, brak wektorów podziału (patrz ustalenie 1).
BLOKADY:
  1. K2 niespełnione: dispatch wymaga porównania z uruchomionym webem (wzorem tests/p6_ekonomia_vectors/gen-ekonomia.mjs) dla co najmniej: domyślny podział, podział imperium zmieniony, wyjątek miasta. Operator sam to przyznaje (10-operator-r1.md, BLOKADY 1). Testy w turn_economy_session.rs porównują Rust z Rustem, nie z webem.
  2. Dowód "testy czerwienieją przed zmianą" (operator: log t-red) nie istnieje w artefaktach: brak pliku w d6-logs ani w runie.
  3. Luki K1 (tabela web -> port) niekompletne, patrz ustalenie 3.
  4. Pełna bramka K4 (bridge_contract, suite g02-g12, clippy, bramki-przed-push) nie jest potwierdzona przez oceniającego.
  5. Luka poza zakresem commitu, już jawnie opisana przez operatora: migrateHandelSplitOnLoad i odczyt pól podziału z zapisów web nie są portowane; klucz właściciela web 0 vs port PlayerId 1 (mapowanie istniejące).
RUNDY: 1/10
NASTĘPNY KROK: Operator (runda 2, ten sam ID) domyka ustalenia 1-4. Następnie Evaluator r2 i Final Control. Bez domknięcia K2 nie wchodzi do integracji.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (plik:linia, oczekiwana poprawka):

1. K2 — brak porównania z webem. Pliki: rust-port/engine/src/domain/turn_economy_session.rs (moduł podzial_handlu_stan_tests, ok. linie 668-793). Oczekiwana poprawka: dodać wektory wyjścia tury wygenerowane z uruchomionego webu pinu 07d2fbd72 (wzorem gen-ekonomia.mjs, katalog w stylu tests/p6_ekonomia_vectors) dla trzech przypadków: domyślny podział imperium, podział imperium zmieniony, wyjątek miasta (override on i off). Test ma porównać wynik silnika z wektorem, nie tylko z innym wynikiem silnika.

2. Dowód czerwonego testu przed zmianą. Plik: brak (log t-red nieobecny w d6-logs i w runie). Oczekiwana poprawka: dołączyć log uruchomienia testów z cofniętą zmianą w turn_economy_loop.rs (bloki D6-105 przy ok. 1476-1483 i 1515-1521) albo powtórzyć dowód i zapisać go w runie.

3. K1 — niepełna tabela web -> port. Plik: dyspozycje/autobot/runs/R-CLAUDE-D6-PODZIAL-HANDLU-STAN-20270101/10-operator-r1.md (sekcja K1). Brakuje:
   a) gra/src/game/cities.ts:707-710 (ensureCityPodzialDefaults): po wczytaniu override=true bez podzialHandlu web ustawia DEFAULT_PODZIAL_HANDLU, a nie domyślny podział imperium. Port (turn_economy_loop.rs:330-345) w tym przypadku przechodzi do ownerDefault. Nie ma tego w tabeli ani w luce. Oczekiwana poprawka: dodać wiersz i luki, albo jawnie uzasadnić, że ścieżka nie dotyczy zapisów sesji.
   b) Czytelnicy ownerDefaultPodzialHandlu po stronie web: main.ts:6487 (resolveCityPodzialHandlu bez paramsFallback) i main.ts:27101 (getOwnerDefault) nie są wymienione. Oczekiwana poprawka: dopisać do tabeli lub do luk.
   c) Operator sprawdzał wiersz "zapis web: main.ts ~37267", ale nie podał linii odczytu pól po stronie web przy wczytaniu; uzupełnić linią.

4. K3 — test "stary zapis" nie testuje starego zapisu. Plik: rust-port/engine/src/domain/turn_economy_session.rs, test podzial_fields_round_trip_and_old_saves_stay_byte_compatible (ok. linie 740-760). Test serializuje bieżący stan bez pól i odczytuje go z powrotem; sprawdza wpis "ownerDefaultPodzialHandlu" przez contains, co działa tylko dzięki skip_serializing_if. Oczekiwana poprawka: dodać literał JSON zapisu sprzed zmiany (bez kluczy owner_default_podzial_handlu / city_podzial_handlu, z rename camelCase) i odczytać go przez PlayableState, sprawdzając domyślne wartości. Dodatkowo: test end-to-end load_json po ustawieniu podziału (operator pisze, że brak mutatora; wystarczy test przez serde całego PlayableGame snapshotu albo jawna luka w BLOKADY).

5. Pokrycie wejść ekonomii (informacja, nie blokada commitu). Plik: rust-port/engine/src/domain/turn_economy_loop.rs:1385 (resolve z Some(&owner_split)). Oczekiwana poprawka: w runie jednym zdaniem wskazać, dlaczego ta ścieżka (poza run_session_economy_tick) nie czyta def_handlu ze stanu, albo dodać ją do tabeli K1.

Zakres K2 wynik: przypadek "podział imperium zmieniony" sprawdzony tylko wewnątrz silnika (test owner_default_in_state_changes_the_economy_tick: zmiana wpływa na wynik, PASS); przypadek "wyjątek miasta" sprawdzony tylko wewnątrz silnika (override on == domyślne Y, override off == domyślne X, PASS); przypadek "domyślny podział" nie ma porównania z webem. Żaden z trzech przypadków nie ma wektora z webu.
