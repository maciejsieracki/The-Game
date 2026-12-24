TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: haiku/high dla Operatora, Evaluatora, Obrony i Final Control (przydział orkiestratora: pomiar zasad gry, generator map bez zmian)

## WYZWALACZ
Decyzja właściciela z 2026-12-23 (dyspozycje/rust-port/REJESTR-RUST.md na gałęzi claude/rust-sivvrn, sekcja „2026-12-23 — decyzje właściciela (ABC)”, punkt 2b). Pozycja 26 sekcji D4. ODSTĘPSTWO OD WEBU ZATWIERDZONE PRZEZ WŁAŚCICIELA: kreator portu ma ograniczać liczbę cywilizacji i miast-państw na mapach mniejszych niż „Normalna”; od Normalnej w górę limitu nie ma. Ten temat daje tylko pomiar; limity wdroży pozycja 28, po akceptacji tabeli przez właściciela.

## KONTEKST
Rozmiaru „Normalna” w kreatorze nie ma. Przyjęte: to „Standardowy” (168x120), trzeci i domyślny rozmiar. Mniejsze to Malenki (76x52) i Mały (108x74). Większe: Duży 240x168, Ogromny 336x238, Superogromny 672x476.
Web (pin 07d2fbd72): gra/src/map/newGameMapDefaults.ts (LAND_FRACTION_PERCENT_OPTS 80..20 co 10; civTypesTripleForMapLabel, miastaPanstwaMenuForMapLabel), gra/src/map/clusters.ts, cluster-spawn.ts. Port: rust-port/engine/src/domain/mapgen/ (generate.rs, cluster_compute.rs: compute_clusters, build_cluster_spawn_plan, bramka passes_min_capital_separation_gate), domain/playable_map_gen.rs (build_session_cluster_start_plan, playable_map_generation testy). Znane: Standardowy/wyspy/20% bez miast-państw daje brak klastra gracza.

## GOAL
W repo jest odtwarzalna tabela pomiarowa, która dla każdego rozmiaru mapy, udziału lądu i typu (kontynenty, wyspy) mówi, ile cywilizacji i ile miast-państw mieści się z zapasem, i nadaje się na podstawę limitów kreatora.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Narzędzie pomiarowe to test tests/p6_d4_civ_capacity.rs z pomiarem oznaczonym #[ignore] (uruchamiany w --release) i szybkim testem kontrolnym bez #[ignore], który odtwarza wybrane komórki tabeli i czerwienieje po zmianie danych.
2. Pomiar używa prawdziwego generatora i prawdziwego rozmieszczania klastrów portu, razem z filtrami, które w sesji odrzucają sloty (odległość stolic, odległość miast). Liczone są miasta naprawdę postawione, nie żądane. Raport podaje, które funkcje i progi odległości działają, plik:linia.
3. Zakres: Malenki i Mały dla wszystkich 7 udziałów lądu i obu typów, co najmniej 20 seedów na komórkę. Standardowy: ten sam podział, co najmniej 5 seedów na komórkę, jako punkt odniesienia. Większe rozmiary: pomiar próbny albo jawne NIE_ZMIERZONO z podanym czasem jednej mapy.
4. Rozdzielone dwa pytania: (a) maksimum cywilizacji przy 0 miast-państw oraz przy najmniejszej i domyślnej liczbie miast-państw na cywilizację z kreatora; (b) maksimum miast-państw na cywilizację przy najmniejszej i domyślnej liczbie cywilizacji. Żądania idą co najmniej do maksimum puli cywilizacji danej epoki; wybór epoki uzasadniony.
5. Dla każdej komórki tabela podaje: liczbę seedów, minimum, 10. centyl i medianę postawionych cywilizacji oraz miast-państw i odsetek seedów, w których zmieściły się wszystkie żądane dla dzisiejszego minimum, wartości domyślnej i maksimum kreatora. Osobno liczba seedów bez klastra gracza.
6. Raport proponuje definicję „z zapasem” i wynikające z niej limity, obok co najmniej jednego wariantu ostrzejszego i jednego łagodniejszego. To propozycja do akceptacji właściciela, nie decyzja.
7. Raport wskazuje, czego pomiar nie obejmie przy nowej zasadzie z pozycji 27 (gracz wybiera miejsce pierwszy). Jeżeli da się to zmierzyć bez zmiany kodu gry, podaj wynik dla startu gracza w kilku miejscach mapy na próbie seedów; jeśli nie, napisz dlaczego.
8. Dane: plik CSV lub JSON z wierszem na (rozmiar, typ, ląd, żądanie, seed) lub agregatem wystarczającym do odtworzenia tabeli; polecenie odtworzenia i czas podane w raporcie. Tabela dla właściciela w pliku TABELA-LIMITOW.md: krótka, po polsku, bez nazw funkcji.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_civ_capacity.rs, rust-port/engine/tests/p6_d4_civ_capacity_data/**, dyspozycje/autobot/runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/**
Kodu gry (rust-port/engine/src, src-tauri, locales, gra) NIE zmieniasz.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Liczba żądana nie jest liczbą postawioną. Średnia nie dowodzi zapasu: decyduje dolny ogon rozkładu. Komórki, w których maksimum ogranicza pula cywilizacji lub kreator, a nie miejsce, oznacz osobno. Jeśli generator odrzuca seed lub zwraca błąd, wiersz zostaje w danych z powodem.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-macierz-cywilizacji, gałąź claude-wip/d4-macierz-cywilizacji, baza b1681ae5d5f15c87baf7bea0bc77cd327c85fe13. Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich. Procesy zatrzymuj wyłącznie po własnym PID; żadnego pkill ani killall po wzorcu.

## BRAMKI
CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0. Pomiar dziel na niezależne części (rozmiar × typ), najwyżej 2 procesy naraz, każda część zapisuje wynik od razu. Najpierw zmierz czas jednej mapy każdego rozmiaru w --release i podaj w raporcie. Testy tematu; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. Evaluator i Final Control nie powtarzają całego pomiaru: odtwarzają losowo wybrane komórki oraz przeliczają agregaty z danych.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Kod nowy po angielsku. Bez zmian gra/, bez merge, PR, push, parity-v2, deployu. Bez zmiany istniejących testów.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → tabela do akceptacji właściciela → pozycja 28.

## RUNDA 2 (2026-12-23, kierownik działu)
Rozstrzygnięcie blokady 4 z rundy 1: to sprawa techniczna, nie decyzja właściciela. Wybór wariantu „z zapasem” pozostaje dla właściciela i nie blokuje tematu; status końcowy to PASS albo PASS-WITH-NOTES, jeśli reszta jest gotowa.
Baza: do gałęzi dołączono wip a062e1f0c. Weszła na nią pozycja 6 (nowe opcje generatora, znacznik SESSION_MAP_GENERATOR_CURRENT = WEB_OPTIONS) oraz pozycja 24.
1. Runda 1 mierzyła dawnym generatorem (SESSION_MAP_GENERATOR_FAITHFUL). Nowe sesje używają CURRENT z opcjami session_web_gen_options. Przełącz narzędzie na CURRENT i tę samą ścieżkę, której używa start nowej gry. Porównaj na próbie (Malenki i Mały, oba typy, wszystkie udziały do 50%, co najmniej 3 seedy) pola civs/cs w obu wariantach. Jeśli pola liczące miasta są identyczne w całej próbie, dane rundy 1 zostają z dopiskiem o tym dowodzie. Jeśli choć jedno się różni, komórki do 50% lądu dla Malenkiego i Małego zmierz od nowa na CURRENT, a stare dane usuń.
2. Mały/kontynenty: zacznij od udziałów 20, 30, 40, 50 (20 seedów), potem 60, 70, 80 (20 seedów) z limitem 120 s na mapę. Mapa ponad limit: wiersz ze statusem LIMIT_CZASU (każdą mapę licz w osobnym procesie, który można przerwać po PID). W tabeli podaj liczbę map zmierzonych i przerwanych; zaznacz, że komórki z przerwanymi mapami mogą być obciążone.
3. Komórki 60-80% z rundy 1 (już zmierzone) nie wymagają powtórki; oznacz, którym generatorem powstały.
4. TABELA-LIMITOW.md: na początku najwyżej pół strony po polsku dla właściciela: ile cywilizacji i miast-państw się mieści (wariant zapas) tylko dla Malenkiego i Małego i tylko tam, gdzie miejsce ogranicza bardziej niż dzisiejsze maksimum kreatora; do tego trzy warianty zapasu z rekomendacją. Pełne tabele niżej. Popraw w raporcie zdanie, że cywilizacje nie wymagają zmiany: tabela pokazuje spadek przy 20-40% lądu, gdy są miasta-państwa.
5. Raport rundy 2 ma osobno podać listę map (rozmiar, typ, ląd, seed), których generowanie trwało ponad 60 s, jako wejście do pozycji 15. Czy web ma ten sam czas, pozostaje NIE_ZMIERZONO, chyba że sprawdzisz na 1-2 seedach.
Łącznie pomiar rundy 2 najwyżej 3 godziny; czego nie zmieścisz, oznacz NIE_ZMIERZONO z powodem i oddaj do Evaluatora.

## RUNDY 3-5 (uzupełnienie śladu, kierownik działu)
Zakres rund 3-5 wynikał wyłącznie z ustaleń poprzednich etapów; są w raportach 17 (FC r2), 21 (FC r3) i 25 (FC r4). Osobnych kryteriów końca te rundy nie dodały.

## RUNDA 6 (2026-12-24, kierownik działu)
Limit 5 rund wyczerpany. Właściciel zgodził się w sesji działu D4 na jedną dodatkową rundę, tylko na trzy poprawki tekstu z raportu 29 (FC r5). Runda 6 jest ostatnia.
Baza porównania: wip 4b47c471dbec5309db7a3d27bc613a7bb36d5dd3, dołączony przed rundą.
Do zrobienia:
1. Raport 14-operator-r2.md, linia 125: zamiast „16 i 15 seedów” prawdziwe liczby zmierzonych seedów z CSV (19 i 17 z 20).
2. Komentarze, dokumentacja i komunikaty w tests/p6_d4_civ_capacity.rs oraz tests/p6_d4_civ_capacity_data/agregat.py po angielsku. Etykiety map z gry (np. „Mały”), nazwy plików, kolumn, zmiennych środowiskowych i statusów w danych zostają. Żadnej zmiany logiki: agregat.py ma dawać te same pliki bajt w bajt; jeśli agregat.py wypisuje tekst do TABELA-LIMITOW.md, ten tekst zostaje po polsku.
3. TABELA-LIMITOW.md, podsumowanie (linia 9-10): przy każdej wymienionej komórce podać liczby zapasu (cywilizacje i miasta-państwa) z agregat-pomiar.csv, zgodne z pełnymi tabelami niżej.
Poza zakresem (znane, nie są zarzutem): nity 4-6 z raportu 29 oraz kryterium 7 (niemierzalne bez zmiany kodu gry). Nowych pomiarów nie robisz i danych CSV nie zmieniasz.
Allowlista rozszerzona o wynik generatora: rust-port/engine/Cargo.toml i rust-port/engine/tests/suites/** (tylko przez python3 tests/suites/generate.py).
Bramki: testy p6_d4_civ_capacity (bez #[ignore]), suite_guard, porównanie wyniku agregat.py bajt w bajt, cargo fmt --check, clippy -D warnings, git diff --check. Procesy zatrzymuj wyłącznie po własnym PID zapisanym przy uruchomieniu.
