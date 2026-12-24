# R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223 — Obrona, runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian w kodzie gry: rust-port/engine/src, src-tauri, locales, gra nietknięte)
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: w repo jest odtwarzalna tabela pomiarowa pojemności klastrów (cywilizacje i miasta-państwa) dla rozmiarów mniejszych niż Normalna, z danymi i propozycją limitów do akceptacji właściciela (pozycja 26 sekcji D4). Obrona: naprawa zarzutów 1–2 Evaluatora (filtr miast zgodny z sesją) i pozostałych punktów 3–5.

## ODPOWIEDZI NA ZARZUTY (pole odpowiedzi)

1. PRZYJMUJĘ — rywale tego samego typu liczeni z filtrem sesji. `tests/p6_d4_civ_capacity.rs:450–472` (`measure_combo`): kandydaci z `build_same_type_rival_candidate_hexes` (`mapgen/cluster_rivals.rs:687`), miasto liczone tylko gdy `session_can_found(.., true)` (próg `min_dist_start_city_state()` = 5, `cluster_rivals.rs:125`), względem stolicy i wcześniej postawionych rywali. `:517–518`: `pend_kolizje = rivals_target - rivals_placed`. Wszystkie komórki Malenkiego i Małego przemierzone (560 map). Dowód: `d4_capacity_session_check` (prawdziwa sesja) zgodne z pomiarem, patrz zarzut 2. Liczby po poprawce: `TABELA-LIMITOW.md`, sekcja „Ograniczenia”. Skala z zarzutu (górna granica) została zastąpiona pomiarem: Malenki wyspy 30%, k5 c4, zapas 0,90 → 0,55 (Evaluator: 0,60); Malenki wyspy 20%, k5 c3, 0,90 → 0,75 (Evaluator: 0,85); Malenki wyspy 40%, k4 c4, 0,90 → 0,85; Malenki kontynenty 20%, k3 c5, 0,90 → 0,55 (Evaluator: 0,75); wartości z `agregat-pomiar.csv`. Poprawka 14-operator-r2.md:119 wykonana (sekcja „Poprawka rundy 4”, zarzut 1).

2. PRZYJMUJĘ — sloty odrzucane przy wykładaniu. `tests/p6_d4_civ_capacity.rs:313–333` (`session_can_found`, kopia `check_can_found` z `playable/first_city.rs:177–216`: poza mapą, morze, góry, dystans do wszystkich postawionych miast, próg 5 dla miasta-państwa lub istniejącego miasta miasta-państwa z planu, w pozostałych 4). `:495–503`: przyjęte sloty w kolejności `spawn_cities` (po stolicy i rywalach, jak `found_first_city`, `first_city.rs:105–141`, `:458`). Efekt policzony: 46 uruchomień prawdziwej sesji (`PlayableGame::new` + `found_first_city`, test `d4_capacity_session_check`, `tests/p6_d4_civ_capacity.rs:957`): Malenki kontynenty 50% k5 c5 seedy 1–20, Malenki wyspy 30% k5 c4 seedy 1–10, Mały wyspy 20% k6 c5 seedy 1–6, Malenki kontynenty 20% k3 c4 seedy 1–10. Zgodność civs i cs: 46 z 46 (`/tmp/claude-0/s/130721666475/scratchpad/d4r4/sesja-wyniki.txt`). Stary pomiar (commit 208eb790f) w tych samych 46 przypadkach rozjeżdżał się w 15 z 46 (np. Malenki kontynenty 50% k5 c5 seed 1: sesja cs 23, stary 25). Wpływ na udział seedów z maksimum 5×5 / 6×6: Malenki kontynenty 20%: 25% → 5%; 30%: 100% → 75%; 50%: 100% → 75%; 60%: 100% → 88%; Malenki wyspy 20%: 60% → 20%; 30%: 80% → 30%; 40%: 75% → 50%; 50%: 100% → 90%; Mały kontynenty 20%: 90% → 60%; Mały wyspy 20%: 75% → 45%; 30%: 95% → 80%. Pełna tabela: `TABELA-LIMITOW.md`.

3. PRZYJMUJĘ — min, p10 i mediana w tabeli. `TABELA-LIMITOW.md`, sekcja „Pełne tabele”: wskazanie pliku `tests/p6_d4_civ_capacity_data/agregat-pomiar.csv` i kolumn `civs_min/p10/med`, `cs_min/p10/med`, `cs_civ_min/p10/med`, `n_limit`.

4. PRZYJMUJĘ — Standardowy „brak” nie był odtworzony na CURRENT; odtworzono i dopisano. Kontrola: wyspy 20%, 30%, 40%, seedy 1–5, CURRENT, 15 map (`tests/p6_d4_civ_capacity_data/kontrola-standardowy/standardowy-wyspy-current-20-40-s1-5.csv`): 5 z 5 seedów BRAK_KLASTRA_GRACZA na każdym udziale, zgodnie z danymi FAITHFUL rundy 1. Porównanie 540 wierszy (udział 20–40%, seedy 1–5, wszystkie kombinacje) z danymi rundy 1: 539 zgodnych, 1 różni się (20%, seed 3, k7 c7: civs 6 wobec 7, cs 48 wobec 49, fits 0 wobec 1). Ten sam seed na FAITHFUL z nowym filtrem (`kontrola-standardowy/standardowy-wyspy-faithful-nowy-filtr-20-s3.csv`) daje civs 7, cs 49, fits 1, zgodnie z danymi rundy 1, więc różnica wynika z generatora (CURRENT wobec FAITHFUL), nie z filtra. Dopisek o niezmierzonym wpływie filtra na Standardowy jest w `TABELA-LIMITOW.md`, sekcja „Ograniczenia”.

5. PRZYJMUJĘ — kopia kroku glue z `build_session_cluster_start_plan` w `measure_combo`: uwaga przyjęta, bez zmiany kodu w tej rundzie (nit bez wymogu poprawki). Wydzielenie wspólnej funkcji zostaje jako decyzja kierownika działu (do decyzji).

## ZMIANY/COMMIT

Commit: `d6e97050d8cce7c006362fa68f2bee2cccc69cec` (gałąź `claude-wip/d4-macierz-cywilizacji`, baza 208eb790f). Allowlista (zgodna z dispatchem): `rust-port/engine/tests/p6_d4_civ_capacity.rs`, `rust-port/engine/tests/p6_d4_civ_capacity_data/**`, katalog runu (`14-operator-r2.md`, `TABELA-LIMITOW.md`). Poza allowlistą: 0 plików. `gra/`, `rust-port/engine/src`, `src-tauri` nietknięte.
- `p6_d4_civ_capacity.rs`: `session_can_found` (kopia `check_can_found`), `measure_combo` przepisane na kolejność sesji (rywale z kandydatami sesji, próg 5; sloty z filtrem sesji); `pend_kolizje` = rywale nie postawieni; nowy test `d4_capacity_session_check` (#[ignore], walidacja prawdziwą sesją); aktualizacja komentarzy (nagłówek, kontrola).
- Dane: `malenki-kontynenty.csv`, `malenki-wyspy.csv`, `maly-kontynenty.csv`, `maly-wyspy.csv` przemierzone na CURRENT (gen 2; 5040 wierszy każdy); `mapy/` (560 map Malenki i Mały, stare FAITHFUL usunięte); `agregat-pomiar.csv` (1512 komórek z 22680 wierszy, przeliczony przez `agregat.py`); `mapy-czas-generacji.csv` (630 map); `kontrola-standardowy/` (dwa pliki kontrolne).
- Dokumenty: `TABELA-LIMITOW.md` (przepisana: podsumowanie, pary w zapasie, pełne tabele z generatora, ograniczenia); `14-operator-r2.md` (zdanie w linii 119 poprawione, dopisana „Poprawka rundy 4”).
- Nie dodano do commita (jak w rundach 1–3, bez zmiany): `15-evaluator-r2.md`, `16-obrona-r2.md`, `17-final-control-r2.md`, `20-obrona-r3.md`, `21-final-control-r3.md`, `23-evaluator-r4.md`, ten raport `24-obrona-r4.md`.

## TESTY

- `cargo test --locked --release --test p6_d4_civ_capacity` (rust-port/engine): `d4_capacity_control_cells` ok (dane nowe, marker z kolumny gen), `d4_capacity_wizard_levels_match_table` ok; 2 passed, 4 ignored.
- `d4_capacity_session_check` (ignored, release): 46 z 46 zgodnych (civs i cs), patrz zarzut 2.
- Pomiar: 560 map (Malenki 2×140, Mały 2×140 — wiersze: 5040 na plik), 36 kombinacji na mapę; 34 mapy `LIMIT_CZASU` (Malenki kontynenty 60–80%: 27; Mały kontynenty 70–80%: 4; Mały wyspy 60–70%: 3), wszystkie poza rozkładami.
- Agregat: `python3 agregat.py` — 1512 komórek z 22680 wierszy, bez duplikatów.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): rc 0 (przed ostatnim `cargo fmt`, który zmienił tylko formatowanie `println!`).
- `cargo fmt --check` (crate): rc 0 po formatowaniu.
- `git diff --check`: rc 0.
- Allowlista: `git diff --cached --name-only` przed commitem zawierał tylko pliki z allowlisty (567 plików: test, dokumenty runu, `p6_d4_civ_capacity_data/`, w tym 556 w `mapy/`).
- Czas map (pomiar rundy 4, zegar, z `mapy-czas-generacji.csv`): Malenki wyspy: do ok. 6 s na mapę; Malenki kontynenty 60–80%: często przerwane limitem 120 s; Mały wyspy: średnio ok. 16 s; Mały kontynenty 60–80%: od ok. 30 s do limitu 120 s. Całość ok. 2 godziny na maszynie współdzielonej (obciążenie 4–8 przy 4 rdzeniach). Szczegóły: `mapy-czas-generacji.csv`.

## BLOKADY

- **Komórki z przerwanymi mapami (decyzja kierownika działu, NIE_ZMIERZONO w pełni):** Malenki kontynenty 70% — 7 z 20 seedów (13 map LIMIT_CZASU), 80% — 10 z 20 (10 map), 60% — 16 z 20 (4 mapy); Mały kontynenty 70% — 19 z 20, 80% — 17 z 20; Mały wyspy 60% — 19 z 20, 70% — 18 z 20. Komórki obciążone; dla Malenki kontynenty 70–80% poniżej kryterium 20 seedów. Wydłużenie limitu dla 34 map to decyzja kierownika, nie wykonano.
- **Standardowy nie przeliczony po poprawce filtra.** Dane rundy 1 (FAITHFUL, 5 seedów) sprzed poprawki; wpływ filtra zmierzono tylko na jednym wierszu (wyżej). Dopisek w tabeli.
- **Pary nie są monotoniczne w liczbie cywilizacji** (np. Malenki kontynenty 50%: 6 przy 4 miastach-państwach = 100%, 5 przy 4 = 90%). Zapas czytać parami; tabela to zaznacza.
- Kryterium 7 (start gracza, pozycja 27): nadal nie zmierzone bez zmiany kodu gry (`player_pick`, `cluster_compute.rs:1454`); uzasadnienie w 14-operator-r2.md, „Uzupełnienie rundy 4”.
- Duży, Ogromny, Superogromny: tylko czas jednej mapy (runda 4 `mapy-czas-duze.csv`); liczby miast NIE_ZMIERZONO.
- Atrybucja commita: dispatch żądał `Co-Authored-By: Claude Opus 5.6`; użyto `Claude Haiku 5.5` zgodnie z przypomnieniem o atrybucji w sesji (jak w rundzie 2). Dispatch nie jest źródłem zgody na atrybucję.
- `.target` (katalog cargo w worktree) usunięto po bramkach.

## RUNDY

4/5 (Obrona). Następna runda (Evaluator 5/5) jest ostatnią. Zarzuty 1–2 i 4 wymagały ponownego pomiaru: wykonany. Jeśli Evaluator uzna brak 20 seedów przy Malenki kontynenty 70–80% za niespełnienie kryterium 3, właściwym wynikiem jest decyzja kierownika o limicie, nie kolejna poprawka w tej rundzie.

## NASTĘPNY KROK

Evaluator (runda 5/5): wylosować komórki i odtworzyć je przez `d4_capacity_session_check` albo `d4_capacity_measure`; przeliczyć `agregat-pomiar.csv` z CSV; sprawdzić `TABELA-LIMITOW.md` względem agregatu. Następnie Final Control. Decyzje dla właściciela po PASS: wariant (rekomendowany zapas, ≥90%), wydłużenie limitu dla 34 map przerwanych, Standardowy (przeliczenie po filtrze, osobny krok). Akceptacja przez właściciela (pozycja 28) dopiero po PASS.

DEPLOY/PUSH: NIE WYKONANO
