# R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223 — Operator, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian w kodzie gry: rust-port/engine/src, src-tauri, locales, gra nietknięte)
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: w repo jest odtwarzalna tabela pomiarowa: dla każdego rozmiaru mapy, udziału lądu i typu (kontynenty, wyspy) mówi, ile cywilizacji i miast-państw mieści się z zapasem; nadaje się na podstawę limitów kreatora (pozycja 28).

## Wynik w skrócie

1. Narzędzie przełączone na generator CURRENT (marker 2, `SESSION_MAP_GENERATOR_CURRENT`), czyli tę samą ścieżkę co start nowej gry (`session_generated_map` -> `faithful_map_with_features` z `session_web_gen_options`). Runda 1 mierzyła FAITHFUL (marker 1).
2. Porównanie na próbie (Malenki i Mały, oba typy, udziały 20–50%, seedy 1–3, obie wersje): **różnice są, więc** Malenki i Mały ≤50% zmierzono od nowa na CURRENT, a stare wiersze FAITHFUL dla tych komórek usunięto.
3. Mały kontynenty: 20–80%, po 20 seedów, CURRENT, limit 120 s na mapę. Przerwane limitem: 4 mapy (70%: seed 15; 80%: seedy 3, 6, 19), wiersze `LIMIT_CZASU`, poza rozkładami (liczby z aktualnego `mapy-czas-generacji.csv`; tekst rundy 2 podawał 9 map, zob. tabelę czasów niżej).
4. TABELA-LIMITOW.md: na początku podsumowanie dla właściciela (po polsku, ok. pół strony), pełne tabele niżej.
5. Lista map powyżej 60 s (rozdział „Mapy powyżej 60 s”), wejście do pozycji 15.

Dodatkowo naprawiono błąd z rundy 1, o którym mowa w „Zmiany w narzędziu”: plik testu nie kompilował się na bazie a062e1f0c.

## Zmiany w narzędziu (tests/p6_d4_civ_capacity.rs)

- Plik testu z rundy 1 używał `session_generated_map_with_features`, której nie ma w bazie po scaleniu a062e1f0c (zmiana generatora, pozycja 6). Na tej bazie plik nie kompilował się. Przepisano na publiczne `session_generated_map(&params, marker)` z parametrami `StartGameParams` (`measure_params`): rozmiar, typ, seed, `land_fraction_percent` = udział, `advanced.land_fraction_custom = true` (udział jawny, jak suwak kreatora), liczniki cywilizacji i miast-państw = domyślne z kreatora. Logika rozmieszczenia klastrów (`measure_combo`) bez zmian.
- Marker generatora: zmienna `D4_MARKER` (domyślnie 2 = CURRENT; 1 = FAITHFUL). Nowa kolumna CSV `gen` na końcu wiersza; dane rundy 1 dostały `gen=1` (w pliku są dokładnie te same wartości poza nową kolumną).
- Limit czasu generacji: `D4_LIMIT_S` (generacja w wątku, `recv_timeout`). Po przekroczeniu wiersze mają status `LIMIT_CZASU`, `gen_ms` = limit, bez wyników rozmieszczenia. Przy limicie wymagany jest jeden seed na proces.
- `D4_SEED_FROM` (początek zakresu seedów; domyślnie 1).
- `d4_capacity_control_cells`: marker każdej komórki czytany z kolumny `gen`, nie na sztywno. Test sprawdza trzy komórki: Malenki kontynenty 30% i Malenki wyspy 20% (CURRENT, gen 2) oraz Malenki wyspy 80% (FAITHFUL, gen 1; seedy 1–2 generują się ok. 3 s), więc odtwarza także dane rundy 1.
- `d4_capacity_map_time`: przepisany na nowe API (bez zmian celu).
- Nowy test `d4_capacity_counts_do_not_change_map` (#[ignore], dowód): patrz „Dowód niezależności mapy od liczników”.
- Usunięto dwa nieużywane importy; `cargo fmt` na pliku testu i `cargo fmt --check` dla crate: exit 0.

Skrypty w katalogu danych `tests/p6_d4_civ_capacity_data/`:
- `uruchom-mape.sh`: jedna mapa w osobnym procesie; wiersze dopisywane do pliku surowego pod `flock`; pomijanie map już zmierzonych (wznawianie). Zapas bezpieczeństwa: `timeout -s KILL` po PID procesu (limit + 120 s). Przerwanie kolejki: po PID.
- Kolejka: `xargs -P 2` (najwyżej 2 procesy naraz).
- `agregat.py`: mapy `LIMIT_CZASU` poza rozkładami, liczone w `n_limit`; sprawdzanie duplikatów wierszy; kolumna `gen`; wypis czasów map (trzeci argument).
- `porownaj-generatory.py`: porównanie markerów 1 i 2 na próbie.

## Porównanie generatorów na próbie (krok 1)

- Próba: Malenki i Mały, kontynenty i wyspy, udziały 50/40/30/20%, seedy 1–3, marker 1 i 2 (96 map, każda z 36 kombinacjami). Dane: `tests/p6_d4_civ_capacity_data/porownanie/`. Brak przerwań limitem w próbie.
- Pary (1728): różnice w 11 parach w 4 komórkach:
  - Malenki wyspy 30%: 6 par
  - Malenki wyspy 20%: 2 pary
  - Mały wyspy 30%: 2 pary
  - Mały kontynenty 40%: 1 para
- Pola z różnicami: `cs_placed` (9 par), `cs_min_per_civ` (8), `fits` (8), `pend_kolizje` (2). `civs_placed`, `requested_typy`, `civs_raw`, `status` są identyczne we wszystkich parach.
- Decyzja z kroku 1: różnice są, więc Malenki i Mały ≤50% (kontynenty i wyspy) zmierzone od nowa na CURRENT; stare wiersze FAITHFUL tych komórek usunięte (kopia w historii gita, commit e7cf08619).
- Przyczyny różnic nie ustalono w tym temacie. Kandydaci (obecne tylko w CURRENT): jawna gęstość świata (`world_density`) i poziom trudności (`difficulty`). Liczniki cywilizacji nie są przyczyną (patrz następny punkt).

## Dowód niezależności mapy od liczników

`d4_capacity_counts_do_not_change_map` (uruchomiony: exit ok, 28,9 s): Malenki, udział 30%, seedy 1–3, oba typy. Mapa z domyślnymi licznikami, z (cywilizacje 2, miasta-państwa 0) i z (8, 9) jest identyczna (współrzędne, teren, las każdego kafelka).

Zakres pomiaru: tylko Malenki, 30%, seedy 1–3, oba typy. Mały i pozostałe udziały nie były sprawdzane tym testem. Poniższe uzasadnienie jest z kodu, a nie z pomiaru, i dotyczy wszystkich rozmiarów i udziałów.

Uzasadnienie w kodzie: `pass_villages` (generate.rs:1039–1092, cała funkcja) czyta stan tylko niezmiennie i zwraca `villages` osobno (wywołanie przed `pass_final_gates`: generate.rs:835–836); `GeneratedMap` powstaje z `hexes` (`hex_record_to_generated_map`), a `pass_final_gates` nie dostaje wiosek. Liczniki wpływają więc tylko na wioski, a te nie wchodzą do mapy używanej w pomiarze. Mapa liczona raz na seed (z domyślnymi licznikami), kombinacje zadań idą do rozmieszczenia osobno.

## Mały kontynenty (krok 2): czasy i przerwania

Kolejka 140 map (20–80%, seedy 1–20, marker 2, limit 120 s). Czas od ok. 20:52 do ok. 22:05. **Tabela poniżej jest odtworzona z aktualnego `mapy-czas-generacji.csv` (poprawka rundy 5, zarzut 2 Evaluatora):** wartości z przebiegu rundy 2 zostały zastąpione ponownym pomiarem z rundy 4 (commit d6e97050d, wszystkie komórki Malenkiego i Małego, 560 map).

| Udział lądu | Zmierzone seedy | Przerwane LIMIT_CZASU | Mediana czasu generacji (zmierzone) | Maks. zmierzone |
|---|---|---|---|---|
| 20% | 20 | 0 | 4,6 s | 5,8 s |
| 30% | 20 | 0 | 5,8 s | 8,4 s |
| 40% | 20 | 0 | 7,4 s | 11,6 s |
| 50% | 20 | 0 | 26,2 s | 41,9 s |
| 60% | 20 | 0 | 27,5 s | 42,6 s |
| 70% | 19 | 1 (seed 15) | 42,3 s (z wartością 120 s za przerwaną) | 113,5 s |
| 80% | 17 | 3 (seedy 3, 6, 19) | 54,3 s (z wartościami 120 s dla przerwanych) | 114,8 s |

Komórki 70% i 80% są obciążone (przerwane mapy to najwolniejsze wylosowane przypadki). W tabeli oznaczono je jako przerwane.

## Mapy powyżej 60 s (wejście do pozycji 15)

Dane pełne: `tests/p6_d4_civ_capacity_data/mapy-czas-generacji.csv` (630 map, obie generacje). Poniżej mapy rundy 2 (gen 2, CURRENT), czas generacji w sekundach; `*` = przerwana limitem 120 s.

Liczba map CURRENT (gen 2) powyżej 60 s w aktualnym CSV: 55, w tym 21 zmierzonych (OK) i 34 przerwanych limitem 120 s (Malenki, kontynenty: 2 OK + 27 `LIMIT_CZASU`; Mały, kontynenty: 12 OK + 4; Mały, wyspy: 7 OK + 3). W rundzie 2 podano 35 map, wszystkie z Mały, kontynenty; Malenki 60–80% i Mały wyspy 60–80% weszły na CURRENT dopiero w rundzie 4.

- Mały, kontynenty, 80%: 9 map. OK: seedy 4 (67,0 s), 9 (114,8 s), 10 (72,4 s), 14 (100,0 s), 17 (63,2 s), 18 (66,8 s); `LIMIT_CZASU` (120 s): seedy 3, 6, 19.
- Mały, kontynenty, 70%: 7 map. OK: seedy 1 (64,9 s), 3 (67,9 s), 4 (82,0 s), 6 (67,8 s), 10 (113,5 s), 18 (68,5 s); `LIMIT_CZASU`: seed 15.
- Mały, kontynenty, 60%: brak map powyżej 60 s (maks. 42,6 s).
- Mały, kontynenty, 50%: brak map powyżej 60 s (maks. 41,9 s).
- Malenki, kontynenty, 80%: 12 map. OK: seedy 10 (98,1 s), 18 (95,5 s); `LIMIT_CZASU`: seedy 1, 2, 4, 6, 7, 9, 11, 15, 16, 19.
- Malenki, kontynenty, 70%: 13 map, wszystkie `LIMIT_CZASU`: seedy 1, 3, 4, 7, 9, 10, 12, 13, 14, 15, 16, 17, 19.
- Malenki, kontynenty, 60%: 4 mapy, wszystkie `LIMIT_CZASU`: seedy 2, 11, 15, 19.
- Mały, wyspy, 70%: 6 map. OK: seedy 1 (96,8 s), 7 (68,1 s), 12 (76,1 s), 19 (73,5 s); `LIMIT_CZASU`: seedy 2, 3.
- Mały, wyspy, 60%: 4 mapy. OK: seedy 10 (60,4 s), 11 (76,1 s), 12 (81,4 s); `LIMIT_CZASU`: seed 3.
- Brak map powyżej 60 s w pozostałych komórkach: Malenki, kontynenty, 20–50%; Malenki, wyspy, 20–80%; Mały, kontynenty, 20–60%; Mały, wyspy, 20–50% (maks.: Malenki, kontynenty, 20–50% — 4,2 s; Mały, wyspy, 20–50% — 29,6 s).

Gen 1 (FAITHFUL, runda 1) w aktualnym `mapy-czas-generacji.csv`: 43 mapy powyżej 60 s, wszystkie Standardowy (kontynenty 24 OK; wyspy 12 OK i 7 `BRAK_KLASTRA_GRACZA`). Liczba 89 (82 OK, 7 `BRAK_KLASTRA_GRACZA`) z pierwotnej wersji tego zdania dotyczy pliku sprzed rundy 4 (commit 208eb790f): były tam jeszcze wiersze FAITHFUL Malenki, kontynenty, 60–80% (29 map powyżej 60 s) i Mały, wyspy, 60–80% (17), usunięte z katalogu danych (29 + 17 = 46).

Skrajne wartości rundy 1 (gen 1, FAITHFUL), wejście do pozycji 15: Malenki kontynenty 60%, seed 19: 1197,8 s; Standardowy kontynenty 50%, seed 5: 1045,1 s; Malenki kontynenty 80%, seed 15: 928,1 s; Malenki kontynenty 60%, seed 2: 831,0 s. Mediana FAITHFUL dla Malenkiego (120 map): 4,6 s. Powtórka Evaluatora: Malenki kontynenty 70%, seed 9, gen 1 dała te same pola wyniku (36/36), a czas spadł z 804 s (CSV) do 439 s (o 45%). Powtórka Final Control: ta sama mapa (Malenki kontynenty 70%, seed 9, gen 1), pola wyniku identyczne z CSV, czas 536,2 s (CSV: 804,1 s), obciążenie maszyny 4–5. Powtórka Ewaluatora rundy 3 (wg jego zarzutu 3; nie powtórzona w Obronie): ta sama mapa, 36/36 pól identycznych z CSV, czas 543,9 s. Zmienność między przebiegami; przyczyna nieustalona. Nie zmierzono, czy wartości 800–1200 s wynikają z obciążenia, czy także z generatora FAITHFUL: brak pomiaru na nieobciążonej maszynie.

Czasy zostały zmierzone na maszynie współdzielonej (średnie obciążenie 3–6 przy 4 rdzeniach). Ta sama mapa daje różne czasy w kolejnych przebiegach (zmienność między przebiegami; przyczyna nieustalona), więc pojedynczy pomiar czasu nie jest miarą stałą. Czasu webowego nie zmierzono: NIE_ZMIERZONO (nie uruchamiano generatora z gra/, ani na 1–2 seedach).

## Dane i tabela (kroki 3–4)

- Pliki surowe: `tests/p6_d4_civ_capacity_data/<rozmiar>-<typ>.csv`. Kolumna `gen`: 1 = FAITHFUL (runda 1), 2 = CURRENT (runda 2).
- Stan po rundzie 2:
  - Malenki kontynenty, Malenki wyspy, Mały wyspy: 20–50% CURRENT (gen 2), 60–80% FAITHFUL (gen 1).
  - Mały kontynenty: 20–80% CURRENT (gen 2).
  - Standardowy (oba typy): FAITHFUL (gen 1), bez zmian, 5 seedów na komórkę.
- Komórki 60–80% z rundy 1 (Malenki, Mały wyspy) nie były mierzone ponownie, zgodnie z dispatchem. Oznaczone `gen 1` w tabeli.
- `agregat-pomiar.csv`: agregat przeliczony z surowych danych przez `agregat.py` (1512 komórek).
- `TABELA-LIMITOW.md` (w tym katalogu runu): podsumowanie dla właściciela (bez nazw funkcji), potem pełne tabele.

## Wnioski do limitów (do akceptacji właściciela)

Definicja „z zapasem”: co najmniej 90% seedów mieści wszystko. Warianty: ostrzejszy 100%, łagodniejszy 50%. Szczegóły i tabele: TABELA-LIMITOW.md.

- Cywilizacje przy 0 miast-państw: 8 (pula epoki) wszędzie, kreator nie wymaga zmiany.
- Miasta-państwa przy minimalnej i domyślnej liczbie cywilizacji mieszczą się do maksimum kreatora w zapasie we wszystkich zmierzonych komórkach.
- Maksimum razem (5 × 5 dla Malenkiego, 6 × 6 dla Małego) nie mieści się w zapasie w:
  - Malenki kontynenty 20%: 25% seedów
  - Malenki wyspy 40%: 75%
  - Malenki wyspy 30%: 80%
  - Malenki wyspy 20%: 60%
  - Mały wyspy 20%: 75%
- Na granicy lub w zapasie: Mały wyspy 30% (95%), Mały kontynenty 20% (90%).
- Propozycja zapasu (do wyboru przez właściciela): Malenki kontynenty 20% do 3 cywilizacji; Malenki wyspy 40% do 4 cywilizacji; Malenki wyspy 30% do 5 cywilizacji i 4 miast-państw; Malenki wyspy 20% do 5 cywilizacji i 3 miast-państw; Mały wyspy 20% do 6 cywilizacji i 5 miast-państw.
- Poprawka do rundy 1: zdanie „cywilizacje nie wymagają zmiany” było za ogólne. Przy 20–40% lądu i zadanych miastach-państwach liczba cywilizacji spada wyraźnie (np. Malenki wyspy 40%, 3 miasta-państwa na cywilizację: w zapasie 4 cywilizacje, a przy 0 miast-państw 8).

## Odpowiedzi na kryteria końca (dispatch)

1. Spełnione: `d4_capacity_measure` (#[ignore], release) oraz `d4_capacity_control_cells` (bez #[ignore], przechodzi; czerwienieje po zmianie danych).
2. Spełnione (korekta rundy 4, patrz „Uzupełnienie rundy 4”, zarzut 1–2 Obrony): generator i rozmieszczenie jak w sesji (funkcje i progi: runda 1, `passes_min_capital_separation_gate` cluster_layout.rs:516, `min_city_distance()` start_position.rs:177, `min_city_distance_start_city_state()` start_position.rs:187, `passes_local_land_gate` cluster_mass.rs:1181). Liczone są miasta postawione przez filtr sesji (kopia `check_can_found`, playable/first_city.rs:177-216, w kolejności `found_first_city`): rywale tego samego typu z kandydatów sesji z progiem 5 (`min_dist_start_city_state()`, mapgen/cluster_rivals.rs:125), potem przyjęte sloty z progiem 4 albo 5. Zdanie „Liczone są miasta zaakceptowane przez filtr” z rundy 2 było nieprawdziwe dla rywali i dla slotów odrzucanych w sesji.
3. Zakres: Malenki i Mały: wszystkie 7 udziałów, oba typy, 20 seedów na komórkę, z wyjątkiem komórek z mapami przerwanymi limitem 120 s (zmierzone seedy z 20): Malenki kontynenty 60% (16), 70% (7), 80% (10); Mały kontynenty 70% (19), 80% (17); Mały wyspy 60% (19), 70% (18). Razem 34 przerwane mapy w 560 mapach Malenkiego i Małego; pełna lista w sekcji „Przerwane mapy” w TABELA-LIMITOW.md (stan zweryfikowany w agregat-pomiar.csv i mapy-czas-generacji.csv w rundzie 6, wszystkie 34 wiersze ze statusem LIMIT_CZASU, pozostałe OK). Standardowy: 5 seedów (runda 1). Duży, Ogromny, Super Huge: czasy jednej mapy z rundy 1 (Duży 102,5 s, Ogromny >1200 s przerwany, Super Huge 677,8 s), bez pełnego pomiaru (NIE_ZMIERZONO).
4. Spełnione: pula 8, dwa pytania rozdzielone; epoka kamień.
5. Spełnione w pliku danych (`agregat-pomiar.csv`); tabela dla właściciela zawiera skrót.
6. Spełnione: definicja zapasu i dwa warianty; propozycja, nie decyzja.
7. Bez zmian względem rundy 1: nie da się zmierzyć bez zmiany kodu gry (wybór startu gracza w `compute_clusters`, `player_pick`, cluster_compute.rs:1443–1484; `ComputeClustersOpts` nie przyjmuje startu).
8. Spełnione: dane CSV, agregat, polecenia poniżej.

Polecenia odtworzenia:
- Kontrola: `cargo test --release --locked --test p6_d4_civ_capacity d4_capacity_control_cells`
- Dowód liczników: `... --ignored --exact d4_capacity_counts_do_not_change_map --nocapture`
- Jedna mapa: `D4_SIZE=maly D4_TYP=kontynenty D4_LANDS=20 D4_SEED_FROM=1 D4_SEEDS=1 D4_MARKER=2 D4_LIMIT_S=120 D4_OUT=<plik> cargo test --release --locked --test p6_d4_civ_capacity -- --ignored --exact d4_capacity_measure --nocapture` (albo `uruchom-mape.sh`)
- Agregat: `python3 agregat.py agregat-pomiar.csv tabela.md mapy-czas-generacji.csv` (z katalogu `tests/p6_d4_civ_capacity_data`)
- Porównanie markerów: `python3 porownaj-generatory.py porownanie/*.csv`

## Bramki

- `cargo test --release --locked --test p6_d4_civ_capacity`: d4_capacity_wizard_levels_match_table ok, d4_capacity_control_cells ok (2 passed, 3 ignored).
- d4_capacity_counts_do_not_change_map (ignored, uruchomiony ręcznie): ok.
- `cargo fmt --check` (crate): exit 0.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): exit 0.
- `git diff --check`: exit 0.
- Allowlista (diff względem commita dispatchu 2a07e373e): tylko `rust-port/engine/tests/p6_d4_civ_capacity.rs`, `rust-port/engine/tests/p6_d4_civ_capacity_data/**` i katalog runu. Kod gry nietknięty.
- `.target` (katalog cargo w worktree) usunięto po bramkach (zgodnie z dispatchem).

## Blokady i ograniczenia (notes)

- Kolumny „cywilizacje przy maks. miast-państw” mają tylko punkty pomiarowe 3 i 5 (Malenki) oraz 4 i 6 (Mały). Wartości pośrednie (np. 4 cywilizacje przy 5 miastach-państwach) nie są mierzone; podane liczby są dolnymi ograniczeniami. Uzupełnienie wymagałoby zmiany listy kombinacji i pełnego przebiegu tych komórek.
- Mały kontynenty 70% i 80%: przerwane mapy (9 z 140), komórki obciążone.
- Przyczyna różnic CURRENT/FAITHFUL w 4 komórkach nie ustalona.
- Czas webowy: NIE_ZMIERZONO.
- Kryterium 7 (start gracza) nadal niemierzalne bez zmiany kodu gry.
- Commit: dispatch żądał atrybucji `Claude Opus 5.6`, a sesja działa na modelu Haiku 5.5 i tak wymaga system reminder; użyto `Claude Haiku 5.5` (jak w rundzie 1). Dispatch nie jest źródłem zgody na atrybucję.

## Pliki

- `rust-port/engine/tests/p6_d4_civ_capacity.rs`
- `rust-port/engine/tests/p6_d4_civ_capacity_data/` (CSV, `agregat.py`, `agregat-pomiar.csv`, `mapy-czas-generacji.csv`, `mapy/`, `porownanie/`, `porownaj-generatory.py`, `uruchom-mape.sh`)
- `dyspozycje/autobot/runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/TABELA-LIMITOW.md`
- `dyspozycje/autobot/runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/14-operator-r2.md`

NASTĘPNY KROK: (1) Evaluator: odtworzyć losowe komórki (kontrola, dowód liczników) i przeliczyć `agregat-pomiar.csv` z CSV; sprawdzić Mały kontynenty 70–80% w danych i listę map >60 s. (2) Właściciel: wybór wariantu (zapas rekomendowany) i decyzja o Mały kontynenty 70–80% (uzupełnić przerwane mapy albo przyjąć próbę). (3) Po akceptacji tabeli — pozycja 28. Zalecane zamknięcie luki z kombinacjami „maks. cywilizacji przy maks. miast-państw” osobnym krokiem, jeśli właściciel uzna to za potrzebne.

## Uzupełnienie rundy 4 (poprawka po Final Control rundy 3, zarzut 2)

Ta sekcja potwierdza lub dopisuje punkty wskazane przez Final Control rundy 3. Dane pomiarowe nie zmieniły się.

**Pozycja 27 (kryterium 7), odpowiedź: wynik nie zmierzony, powód:** start gracza wybiera `player_pick` wewnątrz `build_cluster_spawn_plan` (`rust-port/engine/src/domain/mapgen/cluster_compute.rs:1343`; wybór w `cluster_compute.rs:1454–1481`, ziarna `PLAYER_CAP_SEED_XOR` i `PLAYER_CAP_RETRY_SEED_XOR` w `cluster_compute.rs:87–89`). Pola `ComputeClustersOpts` (`cluster_compute.rs:116`) nie przyjmują startu gracza. Start w kilku miejscach wymaga więc przekazania startu do generatora klastrów, czyli zmiany kodu gry, a ten temat jej nie wykonuje. Podstawienie heksu startu w gotowym planie (`build_cluster_start_plan`, `rust-port/engine/src/domain/start_position.rs:302`) mierzyłoby tylko filtr odległości, bez wpływu na rozmieszczenie klastrów AI i liczniki, więc nie zostało wykonane. Do decyzji właściciela: czy taki pomiar częściowy ma być osobnym tematem.

**Kryterium 2, plik:linia funkcji i progów odległości (zweryfikowane w kodzie na tym commicie):**
- Odległość między miastami przy zakładaniu: `min_city_distance()` = 4 heksy (`rust-port/engine/src/domain/start_position.rs:177`; wartość w `rust-port/engine/data/miasto-params.json`, `min_dystans_miast`); użycie w `start_position.rs:314`.
- Odległość między miastem startowym a miastem-państwem: `min_city_distance_start_city_state()` = 3 heksy (`start_position.rs:187`; wartość w `rust-port/engine/data/derived/start-cluster-params.json`, `min_dystans_miast_start_miasto_panstwo`); użycie w `start_position.rs:315`.
- Odległość między stolicami: `passes_min_capital_separation_gate` (`rust-port/engine/src/domain/mapgen/cluster_layout.rs:516`); próg `min_capital_sep` z `sep_for_map` (`cluster_compute.rs:469–481`), a ten z `capital_min_separation_for_map_pin` (`cluster_layout.rs:321`). Próg zależy od rozmiaru, liczby cywilizacji i pól lądu, więc nie jest jedną stałą; wartości nie zapisano dla każdej komórki.
- Lądowa bramka gracza: `passes_local_land_gate` (`rust-port/engine/src/domain/mapgen/cluster_mass.rs:1181`; wywołanie `cluster_compute.rs:1513`).

**Kryterium 8, polecenie i czas:** polecenia jak wyżej, plus pomiar czasu jednej mapy dla dużych rozmiarów (runda 4, `mapy-czas-duze.csv`): `D4_SIZE=duzy|ogromny|superogromny D4_TYP=kontynenty D4_LAND=30 D4_SEED=1 D4_MARKER=2 cargo test --release --locked --test p6_d4_civ_capacity -- --ignored --exact d4_capacity_map_time --nocapture`, z zewnętrznym limitem czasu po PID. Czas przebiegu mierzonej części (Mały kontynenty, krok 2): ok. 73 min.

**Lista map powyżej 60 s (runda 2, pkt 5), liczby z `mapy-czas-generacji.csv` (stan po rundzie 4; poprawka rundy 5, zarzut 1 Evaluatora):**
- CURRENT (gen 2): 55 map powyżej 60 s (21 OK, 34 `LIMIT_CZASU`), wiersz po wierszu w sekcji „Mapy powyżej 60 s”. Malenki, kontynenty: 29 (2 OK, 27 `LIMIT_CZASU`: 60% — 4, 70% — 13, 80% — 10 przerwanych i 2 OK). Mały, kontynenty: 16 (12 OK, 4 `LIMIT_CZASU`: 70% — 6 + 1, 80% — 6 + 3). Mały, wyspy: 10 (7 OK, 3 `LIMIT_CZASU`: 60% — 3 + 1, 70% — 4 + 2).
- FAITHFUL (gen 1), aktualny CSV: 43 mapy powyżej 60 s (36 OK, 7 `BRAK_KLASTRA_GRACZA`), wszystkie Standardowy. Liczba 89 (82 OK, 7 BRAK) dotyczy pliku sprzed rundy 4 (commit 208eb790f), patrz sekcja „Mapy powyżej 60 s”.

**Korekty zdań:**
- Zdanie o czasach CURRENT 20–50% (linia 81) było niepełne. Malenki (kontynenty i wyspy) i Mały wyspy CURRENT 20–50%: żadna mapa nie przekroczyła 60 s (maks. w CSV: Malenki, kontynenty, 20–50% — 4,2 s; Mały wyspy 20–50% — 29,6 s).
- Zdanie „Cywilizacje przy 0 miast-państw: 8 (pula epoki) wszędzie” (linia 104) było zbyt szerokie. Dotyczy Malenkiego i Małego we wszystkich zmierzonych udziałach. Standardowy wyspy 20–40% przy 0 miast-państw daje „brak” (5 z 5 seedów bez klastra gracza, dane gen 1).
- Zdanie o cywilizacjach „nie wymagają zmiany” jest poprawione w poprzedniej sekcji „Poprawka do rundy 1” i w TABELA-LIMITOW.md.

**Duży, Ogromny, Superogromny (kryterium 3):** w rundzie 2 podano czasy z rundy 1 (FAITHFUL, bez pliku danych). Od rundy 4 pomiar CURRENT jest w `mapy-czas-duze.csv`: Duży 153 s, Superogromny 929 s, Ogromny przerwany po 1800 s. Liczby miast dla tych rozmiarów: NIE_ZMIERZONO (TABELA-LIMITOW.md, sekcja „Większe rozmiary”).

## Poprawka rundy 4 (Obrona, zarzuty Evaluatora 1–5)

- **Zarzut 1 (rywale, próg 5): PRZYJMUJĘ.** `measure_combo` odtwarza `spawn_pending_same_type_rivals`: kandydaci z `build_same_type_rival_candidate_hexes` (`mapgen/cluster_rivals.rs:687`), miasto liczone tylko przy `session_can_found(.., true)` (próg 5 względem stolicy i wcześniej postawionych rywali; `tests/p6_d4_civ_capacity.rs`, `measure_combo`). `pend_kolizje` = rywale nie postawieni przez filtr (lub brak kandydata). Wszystkie komórki Malenkiego i Małego zmierzone od nowa (560 map, CURRENT, seedy 1–20, limit 120 s).
- **Zarzut 2 (sloty przy wykładaniu): PRZYJMUJĘ.** Ta sama funkcja `session_can_found` (poza mapą, morze, góry, dystans do wszystkich postawionych miast; próg 5 dla miasta-państwa albo dla istniejącego miasta miasta-państwa z planu, w pozostałych 4) w kolejności `found_first_city`: stolica gracza, rywale, potem `spawn_cities`. Dowód: `d4_capacity_session_check` (prawdziwa sesja `PlayableGame::new` + `found_first_city`) zgadza się z pomiarem w 46 z 46 uruchomień (civs i cs), stary pomiar w 15 z 46. Wpływ liczbowy: `TABELA-LIMITOW.md`, sekcja „Ograniczenia”.
- **Zarzut 3 (min/p10/med): PRZYJMUJĘ.** Wskazanie pliku `agregat-pomiar.csv` w sekcji „Pełne tabele” tabeli dla właściciela.
- **Zarzut 4 (Standardowy, „brak” na CURRENT): PRZYJMUJĘ, z dopiskiem i kontrolą.** Kontrola CURRENT wyspy 20–40%, seedy 1–5 (15 map, `tests/p6_d4_civ_capacity_data/kontrola-standardowy/`): 5 z 5 seedów BRAK_KLASTRA_GRACZA na każdym udziale, zgodnie z danymi rundy 1. Z 540 porównanych wierszy jeden różni się (20%, seed 3, k7 c7); ten sam seed na FAITHFUL z nowym filtrem daje wynik zgodny z danymi rundy 1, więc różnica pochodzi z generatora. Standardowy nie został przeliczony po poprawce filtra; dopisek jest w tabeli.
- **Zarzut 5 (kopia glue, nit bez wymogu): PRZYJMUJĘ bez zmiany kodu w tej rundzie.** Kopia kroku z `build_session_cluster_start_plan` zostaje w `measure_combo`; decyzja o wydzieleniu wspólnej funkcji należy do kierownika (do decyzji).

**Stan danych po rundzie 4 (zastępuje opisy rund 1–2 tam, gdzie się różnią):**
- Malenki (oba typy) i Mały (oba typy), 20–80%: CURRENT (gen 2), 20 seedów na komórkę, z wyjątkiem map przerwanych limitem 120 s (34 z 560: Malenki kontynenty 60–80% — 27, Mały kontynenty 70–80% — 4, Mały wyspy 60–70% — 3). Dane FAITHFUL (gen 1) dla tych rozmiarów usunięto z katalogu; kopia w historii gita (commit 208eb790f).
- Standardowy: bez zmian (FAITHFUL, runda 1), sprzed poprawki filtra.
- Dane surowe: `tests/p6_d4_civ_capacity_data/<rozmiar>-<typ>.csv`; agregat: `agregat-pomiar.csv` (przeliczony przez `agregat.py`, 1512 komórek); czasy map: `mapy-czas-generacji.csv`.

**Polecenia odtworzenia (runda 4):**
- Jedna mapa: `D4_SIZE=maly D4_TYP=kontynenty D4_LANDS=80 D4_SEED_FROM=1 D4_SEEDS=1 D4_MARKER=2 D4_LIMIT_S=120 D4_OUT=<plik> cargo test --release --locked --test p6_d4_civ_capacity -- --ignored --exact d4_capacity_measure --nocapture` (kolejka: `uruchom-mape.sh`, dwa procesy naraz).
- Walidacja sesji: `D4_SIZE=malenki D4_TYP=kontynenty D4_LAND=50 D4_SEED_FROM=1 D4_SEEDS=20 D4_K=5 D4_C=5 cargo test --release --locked --test p6_d4_civ_capacity -- --ignored --exact d4_capacity_session_check --nocapture`.
- Kontrola: `cargo test --release --locked --test p6_d4_civ_capacity d4_capacity_control_cells`.
- Agregat: `python3 agregat.py agregat-pomiar.csv tabela.md mapy-czas-generacji.csv` (z katalogu danych).

**Czas.** Pomiar rundy 4 (Malenki i Mały, 560 map) zajął ok. 2 godzin (zegar, dwa procesy naraz) na maszynie współdzielonej (obciążenie 4–8 przy 4 rdzeniach); najdłuższe są Malenki kontynenty i Mały kontynenty 60–80%.

**Korekty zdań z rund 1–2 (stan po rundzie 4):**
- „Malenki kontynenty 60–80% i Mały wyspy 60–80% FAITHFUL, bez powtórki” jest nieaktualne: przemierzone na CURRENT (patrz wyżej).
- „Cywilizacje przy 0 miast-państw: 8 (pula)” pozostaje prawdziwe dla wszystkich zmierzonych komórek Malenkiego i Małego.
- Liczby zapasu z rund 1–2 (np. Malenki kontynenty 30–50%: 100%) były zawyżone przez brak filtra rywali i slotów; aktualne wartości są w `TABELA-LIMITOW.md`.

DEPLOY/PUSH: NIE WYKONANO
