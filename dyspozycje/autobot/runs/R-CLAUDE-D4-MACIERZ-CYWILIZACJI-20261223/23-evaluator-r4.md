# R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223 — Evaluator, runda 4/5

STATUS: FAIL
DOMAIN: GAME (pomiar; ocena bez zmian w repo)
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: w repo jest odtwarzalna tabela pomiarowa pojemności klastrów (cywilizacje i miasta-państwa) dla rozmiarów mniejszych niż Normalna, z danymi i propozycją limitów do akceptacji właściciela (pozycja 26 sekcji D4). Ocena: czy kryteria końca 1–8 dispatchu są spełnione przez commit 208eb790f.

## ZMIANY/COMMIT

Oceniany commit: `208eb790f12e700043b183b3d2912f121d19c6b4` (gałąź `claude-wip/d4-macierz-cywilizacji`). Evaluator nie zmieniał repo i nie commitował.

Allowlista: wszystkie zmiany tematu od bazy rundy (`e7cf08619`, „Baza lokalna: wip + runda 1”) do `208eb790f` (6 commitów: `2a07e373e`, `02e6a119b`, `bfc3b8e80`, `36b94383c`, `0b744131d`, `208eb790f`) leżą w allowliście. Poza nią: 0 plików. Zmiany rust-port od `0b744131d` to wyłącznie `rust-port/engine/tests/p6_d4_civ_capacity_data/mapy-czas-duze.csv`. Uwaga: `git diff b1681ae5 208eb790f` pokazuje 1104 plików, bo baza tematu została w rundzie 2 zastąpiona przez `e7cf08619` (scalenie wip `a062e1f0c`); to nie jest zakres tematu.

## TESTY

Wszystko w świeżym worktree `/tmp/claude-0/s/130721666475/scratchpad/wf-macierz/eval-ERZ-CYWILIZACJI-20261223-r4` (detach na `208eb790f`), `CARGO_BUILD_JOBS=2`, `CARGO_INCREMENTAL=0`, katalog target własny (`.target-eval-r4`, usuwany na końcu).

- `cargo test --locked --release --test p6_d4_civ_capacity`: 2 passed (`d4_capacity_control_cells`, `d4_capacity_wizard_levels_match_table`), 3 ignored, 11,2 s. Wynik zgodny z raportem operatora.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): RC=0.
- `cargo fmt --check` (rust-port/engine): RC=0 dla commita.
- `git diff --check 0b744131d 208eb790f`: RC=0.
- Przeliczenie agregatów: `agregat.py` na surowych CSV (22 680 wierszy, 1512 komórek) daje plik `agregat-pomiar.csv` identyczny bajt w bajt z zapisanym w commicie.
- Tabela: pełne tabele w `TABELA-LIMITOW.md` (Malenki, Mały, Standardowy; oba typy; 7 udziałów) są identyczne z tabelą wygenerowaną z tego samego agregatu. Różnica to tylko sekcja „Większe rozmiary”.
- Zarzuty w wierszach zapas (≥90%) podsumowania: wszystkie wymienione pary (Malenki kontynenty 20% 3×5; Malenki wyspy 40% 4×4; Malenki wyspy 30% 5×4; Malenki wyspy 20% 5×3; Mały wyspy 20% 6×5; procenty 25/75/80/60/75/95/90) zgadzają się z danymi przy progu 3 (tak jak w commicie).
- Odtworzenie komórek (threshold 3, kod commita): Malenki wyspy 30%, seedy 4 i 8 (72 wiersze): zero rozjazdów we wszystkich polach.
- Odtworzenie komórek (threshold 3 → 5 tylko dla `pend_kolizje`, tymczasowa kopia testu poza commitem): Malenki kontynenty 20%, Malenki wyspy 20%, 30%, 40%; po 20 seedów × 36 kombinacji (2880 wierszy). Wszystkie pola poza `pend_kolizje` identyczne z CSV.
- Czas map: `d4_capacity_map_time` Duży, kontynenty 30%, seed 1, CURRENT: 182,1 s (CSV: 153 s), obciążenie maszyny ok. 8,4 na 4 rdzeniach. Ten sam rząd wielkości; czas jest niestabilny, zgodnie z raportem. Nie odtworzono Ogromnego ani Superogromnego (koszt czasu), ani Standardowego na CURRENT.
- Lista map >60 s w `mapy-czas-generacji.csv`: 124 mapy łącznie; generator CURRENT (gen 2): 35 (26 OK + 9 LIMIT_CZASU), FAITHFUL (gen 1): 89 (82 OK + 7 BRAK_KLASTRA_GRACZA). Zgodne z rozdziałem w 14-operator-r2.md.
- Plik:linia wskazane w raporcie 14 (uzupełnienie rundy 4) sprawdzone w kodzie: `ComputeClustersOpts` cluster_compute.rs:116, `build_cluster_spawn_plan` :1343, `player_pick` :1454, `passes_local_land_gate` :1513, `sep_for_map` :469, `min_city_distance` start_position.rs:177, `min_city_distance_start_city_state` :187, użycia :314/:315, `capital_min_separation_for_map_pin` cluster_layout.rs:321, `passes_min_capital_separation_gate` :516, `passes_local_land_gate` cluster_mass.rs:1181, `build_session_cluster_start_plan` playable_map_gen.rs:463. Wszystkie zgodne.
- Pominięte: pełna weryfikacja `cargo clippy` powtórzona (wynik zielony), `d4_capacity_counts_do_not_change_map` (#[ignore], dowód z rundy 3) nie uruchamiany ponownie.

## USTALENIA (FAIL)

Kryterium 2 („liczone są miasta naprawdę postawione, nie żądane … razem z filtrami, które w sesji odrzucają sloty”) nie jest spełnione. Dwa powiązane braki, oba w zakresie tematu.

1. `rust-port/engine/tests/p6_d4_civ_capacity.rs:418–422` (`pend_placed`, `cs_placed`, `cs_by_typ`): rywale tego samego typu (miasta-państwa gracza) są liczeni jako postawione z planu bez żadnego filtra. Sesja stawia ich inaczej: `playable/first_city.rs:335–393` (`spawn_pending_same_type_rivals`), kandydaci z `build_same_type_rival_candidate_hexes` (`mapgen/cluster_rivals.rs:687`), a każde miasto tylko wtedy, gdy `check_can_found(ctx, at, true, false)` przechodzi (`first_city.rs:393`). Próg w tej ścieżce to `min_dist_start_city_state()` = 5 (`mapgen/cluster_rivals.rs:125`, dane `data/derived/mapgen-cluster-rivals.json` `promien_miasta_panstwa_min_hex` = 5; użycie `first_city.rs:196`). Pomiar tymczasem liczy `pend_kolizje` z progiem 3 (`min_city_distance_start_city_state()`, `start_position.rs:187`, test `:447`). Próg 3 dotyczy startu planu, nie rywali. Raport 14-operator-r2.md:119 pisze „Liczone są miasta zaakceptowane przez filtr” — dla rywali to nieprawda.
   Scenariusz błędu (dane wzięte z uruchomienia z progiem 5, granica górna: wszystkie rywale w kolizji usunięci, bez zastępstw): Malenki wyspy 30%, k5 c4, zapas 0,90 → 0,60 (seedy 2, 4, 8, 10, 11, 17 tracą spełnienie); Malenki wyspy 20%, k5 c3, 0,90 → 0,85 (seed 15); Malenki wyspy 40%, k4 c4, 0,90 → 0,85 (seed 12); Malenki kontynenty 20%, k3 c5, 0,90 → 0,75 (seedy 1, 6, 17). Zapas w tabeli ownera zawiera więc pary, których nie da się utrzymać przy poprawnym progu.
   Oczekiwana poprawka: w `measure_combo` odtworzyć krok `spawn_pending_same_type_rivals`: kandydaci z `build_same_type_rival_candidate_hexes(generated, start, target, seed)`, miasto liczone jako postawione tylko przy odległości ≥ `min_dist_start_city_state()` od wszystkich już postawionych miast (gracz, zaakceptowane sloty, wcześniej postawieni rywale). Potem ponownie zmierzyć wszystkie komórki z `pend_raw > 0` (Malenki i Mały; Mały nie był sprawdzony progiem 5), przeliczyć `agregat-pomiar.csv` i `TABELA-LIMITOW.md`, a w 14-operator-r2.md:119 i w opisie progów (pozycja 2 uzupełnienia rundy 4) podać próg rywali 5 i sposób liczenia.

2. `tests/p6_d4_civ_capacity.rs:398–410` (`build_cluster_start_plan` → od razu akceptacja slotów): pomiar używa tylko filtra planu startu (progi 4 dla stolic, 3 dla miast-państw). Sesja ma drugi filtr odległości przy wykładaniu obcych slotów: `playable/first_city.rs:429–470`, `check_can_found(ctx, spawn.position, is_city_state, false)` na :458 sprawdza wszystkie już postawione miasta (gracz, rywale z punktu 1, wcześniejsze obce sloty). Dla miast-państw próg to 5 (`first_city.rs:196`, `founding_city_state` = true), dla pozostałych 4. Konsekwencja: slot zaakceptowany przez plan może zostać odrzucony w sesji (miasto-państwo w odległości 3–4 od innego miasta), a pomiar liczy go jako postawiony. Wpływa to na `civs_placed`, `cs_placed`, `cs_min_per_civ` i `fits`, czyli na wszystkie odsetki w tabeli. Nie policzono wielkości tego efektu. (Ustalenie oparte na kodzie; nie zweryfikowano uruchomieniem.)
   Oczekiwana poprawka: po akceptacji planu odtworzyć kolejność sesji (stolica gracza → rywale → `spawn_cities` w kolejności `to_spawn`) z `check_can_found`-równoważnym filtrem (progi 4/5 jak wyżej), albo mierzyć przez prawdziwą ścieżkę zakładania miast. Wynik ponownie zmierzyć i przeliczyć tabele; jeżeli efekt jest pomijalny, napisać to liczbami.

3. nit: `TABELA-LIMITOW.md`, sekcja „Pełne tabele” nie pokazuje minimum, 10. centyla ani mediany postawionych cywilizacji i miast-państw (kryterium 5). Te wartości są w `tests/p6_d4_civ_capacity_data/agregat-pomiar.csv` (`civs_min/p10/med`, `cs_min/p10/med`, `cs_civ_min/p10/med`, `n_brak_gracza`), poprawne według przeliczenia. Oczekiwana poprawka: wskazać ten plik w tabeli dla właściciela albo dołączyć wyciąg.

4. nit: Standardowy zmierzono tylko generatorem FAITHFUL (gen 1, 5 seedów), bez powtórki na CURRENT. Wniosek „brak” dla Standardowego wyspy 20–40% przy 0 miast-państw w TABELA-LIMITOW.md (linia z opisem) opiera się na sprawdzeniu Evaluatora rundy 3, którego nie odtworzyłem. Raport to ujawnia; wystarczy pozostawić dopisek.

5. nit (bez wymogu poprawki): `measure_combo` kopiuje krok po kroku glue z `build_session_cluster_start_plan` (`playable_map_gen.rs:463`). Sprawdzono: przesunięcie id AI (`shift_spawn_plan_owner_ids`, `playable_map_gen.rs:442–457`) jest równoważne kopii. Kopia zostanie większa po poprawkach 1–2.

## BLOKADY

- Katalog `.target` w worktree operatora (`/tmp/claude-0/s/130721666475/scratchpad/wt-macierz-cywilizacji/.target`) nie został usunięty przez Evaluatora (nie jest jego artefaktem; operator zgłosił blokadę usuwania wymagającą zgody właściciela).
- Pozostałe ustalenia 1–2 blokują PASS (kryterium 2). Nie da się ich zamknąć bez ponownego pomiaru Malenki i Małego z progiem 5 i z emulacją filtra z `first_city.rs:429–470`.

## RUNDY

4/5 (Evaluator). Następna runda to 5/5: ostatnia szansa dla Obrony. Jeśli poprawki 1–2 nie zostaną zrobione i zmierzone, a kryterium 2 nadal nie będzie spełnione, właściwym wynikiem jest LIMIT-5-EXCEEDED z decyzją właściciela.

## NASTĘPNY KROK

Obrona (zarzuty 1–5, ta sama runda 5/5): PRZYJMUJĘ/ODRZUCAM z dowodem dla każdego punktu. Poprawki 1–2 i ponowny pomiar Malenki i Małego (rywale i filtr spawnu), przeliczenie agregatu i tabeli, korekta zdania w 14-operator-r2.md:119. Potem Final Control. Akceptacja przez właściciela (pozycja 28) dopiero po PASS.

DEPLOY/PUSH: NIE WYKONANO
