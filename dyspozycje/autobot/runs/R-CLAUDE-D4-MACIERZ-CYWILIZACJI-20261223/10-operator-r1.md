# R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223 — Operator, runda 1/5

STATUS: DECISION_REQUIRED
DOMAIN: GAME (pomiar; bez zmian w kodzie gry)
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: w repo jest odtwarzalna tabela pomiarowa: dla każdego rozmiaru mapy, udziału lądu i typu (kontynenty, wyspy) mówi, ile cywilizacji i miast-państw mieści się z zapasem; nadaje się na podstawę limitów kreatora (pozycja 28).

## Wynik w skrócie

- Zmierzone w pełni (20 seedów × 7 udziałów lądu): Malenki kontynenty, Malenki wyspy, Mały wyspy. Standardowy (5 seedów × 7 udziałów lądu): kontynenty i wyspy.
- NIE_ZMIERZONO w wymaganym zakresie: Mały kontynenty — tylko 80% lądu, 2 seedy (pozostałe 6 udziałów: 0 seedów). Przyczyna: czas generatora (sekcja BLOKADY).
- Pomiar czasu jednej mapy: Duży 102,5 s; Ogromny >1200 s (przerwany limitem 20 min, bez wyniku); Super Huge 677,8 s.
- Najważniejsze wnioski dla limitów (szczegóły w TABELA-LIMITOW.md):
  1. Przy 0 miast-państw pula cywilizacji epoki kamień (8) mieści się niemal wszędzie. Wyjątek: Standardowy wyspy 20–40% — brak klastra gracza (BRAK_KLASTRA_GRACZA) we wszystkich 5 seedach. Dotyczy wyłącznie zadania z 0 miast-państw; przy ≥1 klaster gracza powstaje.
  2. Miasta-państwa na cywilizację: przy udziale lądu ≥50% sufit kreatora (9) mieści się we wszystkich seedach. Przy 20–40% na małych mapach limit ostrzejszy przy domyślnej liczbie cywilizacji spada do 3–6 miast-państw na cywilizację (Malenki kontynenty 20%: 3; Malenki wyspy 20%: 4). Dla Malenki kontynenty 20% przy domyślnych 3 cywilizacjach: we wszystkich seedach mieszczą się 3 miasta-państwa na cywilizację (wariant ostrzejszy), w co najmniej 90% seedów — 5 (zapas), więc domyślne 4 mieszczą się w zapasie, nie w wariancie ostrzejszym.
  3. Standardowy kontynenty: żaden limit kreatora nie jest ograniczony miejscem (pula i sufit we wszystkich udziałach, 5 seedów).

## Kryteria końca

1. **Spełnione.** Narzędzie: `rust-port/engine/tests/p6_d4_civ_capacity.rs`. Pomiar `d4_capacity_measure` (#[ignore], --release). Test kontrolny `d4_capacity_control_cells` (bez #[ignore]) odtwarza 2 komórki (Malenki kontynenty 30%, Malenki wyspy 20%, seedy 1–2, 36 kombinacji) i porównuje pola z zapisem. Test czerwienieje po zmianie danych: sprawdzone mutacją jednego pola (civ_slots_raw +1 → panika na komórce), plik przywrócony bajt-w-bajt.
2. **Spełnione.** Używany jest prawdziwy generator sesji (`session_generated_map_with_features`, galąź FAITHFUL) i rozmieszczanie portu (`build_cluster_spawn_plan`, `build_cluster_start_plan`), z krokami z `build_session_cluster_start_plan` (przesunięcie id AI, klaster gracza, przejezdność startu). Liczone są miasta zaakceptowane przez filtr, nie żądane. Funkcje i progi (plik:linia): stolice — `passes_min_capital_separation_gate` (cluster_layout.rs:516), progi `capital_min_separation_for_map` (cluster_layout.rs:260), użycie cluster_compute.rs:1028, 1516, 1548; miasta startowe — pętla akceptacji start_position.rs:330–345 z `min_city_distance()` (start_position.rs:177, wartość 4, miasto-params.json) i `min_city_distance_start_city_state()` (start_position.rs:187, wartość 3, start-cluster-params.json); odległość obcych od gracza — cluster_compute.rs:515 (`min_dist_foreign_from_player`, cluster_rivals.rs:130); lądowa bramka lokalna — `passes_local_land_gate` (cluster_mass.rs:1181), próg 0,7 (mapgen-cluster-mass.json, start_gracza.lokalny_lad_frakcja; cluster_mass.rs:950), użycie cluster_compute.rs:1513 (obce) i 1454–1484 (gracz, `require_local_land`).
3. **NIE SPEŁNIONE dla Mały kontynenty** (2 z 20 seedów, tylko 80%). Spełnione: Malenki (oba typy), Mały wyspy, Standardowy (oba typy).
4. **Spełnione.** Epoka: kamień (domyślna epoka kreatora, `defaulty.start_epoch_id`), pula `epoch_civ_type_pool` = 8. Żądania: cywilizacje 2..8 przy 0, min i domyślnej liczbie miast-państw; cywilizacje min i domyślna przy każdej liczbie miast-państw 1..9; maksimum kreatora razem. Kolumny (a) i (b) rozdzielone w tabeli.
5. **Spełnione w pliku danych, nie w tabeli właściciela.** Dla każdej komórki i kombinacji zadań `agregat-pomiar.csv` podaje: liczbę seedów, minimum, p10 (metoda najbliższego rzędu) i medianę cywilizacji, miast-państw i miast-państw na klaster, odsetek seedów, w których zmieściło się wszystko, liczbę seedów bez klastra gracza. TABELA-LIMITOW.md jest celowo krótka.
6. **Spełnione.** Definicja: „z zapasem” = co najmniej 90% seedów, w których zmieściło się wszystko, co zadano. Warianty: ostrzejszy = 100% seedów, łagodniejszy = 50%. Propozycja do akceptacji właściciela, nie decyzja.
7. **Nie zmierzone — i nie da się bez zmiany kodu gry.** Wybór miejsca startu gracza odbywa się wewnątrz `compute_clusters` (cluster_compute.rs:1443–1484, `player_pick`). `ComputeClustersOpts` (cluster_compute.rs:116) nie przyjmuje startu gracza. Podstawienie startu po obliczeniu zmierzyłoby filtr, a nie rozmieszczenie klastrów.
8. **Spełnione.** Dane: `tests/p6_d4_civ_capacity_data/<rozmiar>-<typ>.csv` (wiersz na seed × udział lądu × kombinację zadań, 18 pól + czasy), agregat `agregat-pomiar.csv`, przeliczany przez `agregat.py`. Odtworzenie (przykład): `D4_SIZE=malenki D4_TYP=kontynenty D4_SEEDS=20 D4_OUT=<plik> cargo test --release --test p6_d4_civ_capacity -- --ignored d4_capacity_measure --nocapture` (zmienna `D4_LANDS` ogranicza udziały). Czas: sekcja BLOKADY i kolumny gen_ms/plan_ms.

## Definicja „z zapasem” i warianty (kryterium 6)

| Wariant | Odsetek seedów | Zastosowanie |
|---|---|---|
| ostrzejszy | 100% | najgorszy seed nadal się mieści |
| zapas (proponowany) | ≥90% | jeden na dziesięć seedów może nie zmieścić zadania |
| łagodniejszy | ≥50% | połowa seedów |

Propozycja: limit kreatora brać z wariantu zapas. Dla kamienia: cywilizacje nie wymagają zmiany (pula 8 mieści się we wszystkich komórkach z klastrem gracza, kreator daje 5/6/7; wyjątek: Standardowy wyspy 20–40% przy 0 miast-państw). Miasta-państwa: sufit kreatora (5/6/7 dla maksimum) mieści się w wariancie zapas we wszystkich zmierzonych komórkach Malenki i Standardowy; przy domyślnej liczbie cywilizacji Malenki kontynenty 20% daje 5 w zapasie i 3 w ostrzejszym wariancie. Decyzja o wariancie należy do właściciela.

## Zakres pomiaru

| Rozmiar | Kontynenty | Wyspy |
|---|---|---|
| Malenki (76×52) | 20 seedów × 7 udziałów (kompletne) | 20 × 7 (kompletne) |
| Mały (108×74) | 2 seedy × 1 udział (80%); reszta NIE_ZMIERZONO | 20 × 7 (kompletne) |
| Standardowy (168×120) | 5 × 7 (kompletne) | 5 × 7 (kompletne) |
| Duży, Ogromny, Super Huge | NIE_ZMIERZONO (pomiar czasu jednej mapy, patrz niżej) | |

## Ustalenia

- **Brak klastra gracza** (Standardowy wyspy 20/30/40%): 105 wierszy, wyłącznie przy 0 miast-państw; dla 1–9 miast-państw klaster gracza powstaje. Dispatch wskazał 20%; dane pokazują to samo także dla 30% i 40%. Przyczyny nie ustaliłem w tym temacie. Punkt wyjścia: wybór stolicy gracza, cluster_compute.rs:1454–1484.
- **Rywale gracza bez filtra dystansu**: rywale tego samego typu co gracz (`pending_same_type_rival_hexes`) przechodzą do planu startu bez filtra dystansu (start_position.rs:458, 512). W 148 wierszach 182 razy rywal leży bliżej niż 3 heksy od zaakceptowanego miasta (kolumna pend_kolizje). Nie naprawiałem, bo to decyzja o zasadzie gry.
- **Pojedynczy seed ponad progiem**: Malenki kontynenty 40%, 3 cywilizacje, seed 20 — najsłabsza cywilizacja dostaje o jedno miasto-państwo mniej niż żądano (żądanie 5 → 4; 9 → 8). Ten seed sam obniża odsetek do 95% przy każdym żądaniu 5–9, więc wariant ostrzejszy dla tej komórki wynosi 4, a zapas 9.
- **Czas generatora przy wysokim lądzie** (kontynenty 60–80%): pojedyncze mapy od kilku sekund do około 20 minut, także dla Malenkiego (76×52). Mediany (gen_ms_med): Malenki kontynenty 3,7 s, Malenki wyspy 2,2 s, Mały wyspy 25 s, Standardowy kontynenty 110 s, Standardowy wyspy 70 s. Maksima: 1198 s; 19 s; 706 s; 1045 s; 192 s. Maszyna była współdzielona (średnie obciążenie ok. 6 przy 4 rdzeniach), więc czasy są zawyżone o nieznany czynnik.

## Czas jednej mapy (kryterium 3, większe rozmiary)

| Rozmiar | Czas jednej mapy (kontynenty, udział domyślny 30%, seed 1) |
|---|---|
| Duży (240×168) | 102,5 s |
| Ogromny (336×238) | >1200 s (przerwano limitem 20 min; wynik NIE_ZMIERZONO) |
| Super Huge (672×476) | 677,8 s |

## Blokady

1. **Mały kontynenty**: 2 z 20 seedów, tylko 80%. Seedy 1–2 trwały 9 s i 33 s; seed 3 nie zakończył się przez ponad godzinę. Szacunek pełnego przebiegu: wiele godzin. Przebieg zatrzymany przez operatora, bo dalszy czas nie był proporcjonalny do przyrostu danych. Pozostałe udziały: NIE_ZMIERZONO.
2. **Duży, Ogromny, Super Huge**: tylko czas jednej mapy (tabela wyżej), bez pełnego pomiaru.
3. **Kryterium 7**: nie da się zmierzyć bez zmiany kodu gry (patrz kryterium 7).
4. **Decyzja właściciela (DECISION)**: czy zaakceptować mniejszą liczbę seedów dla kontynentów Mały przy 70% i więcej, czy czekać na pełny przebieg (wiele godzin).
5. **Podpis commita**: dispatch żądał `Co-Authored-By: Claude Opus 5.6`. Dopisałem linie z atrybucją systemową (`Claude Haiku 5.5`), bo model tej sesji to Haiku 5.5. Dispatch nie jest źródłem zgody użytkownika na atrybucję.

## Bramki

- `d4_capacity_wizard_levels_match_table`: PASS (poziomy kreatora zgodne z menu portu).
- `d4_capacity_control_cells`: PASS (2 komórki, 36 kombinacji × 2 seedy) oraz czerwienieje po mutacji danych (patrz kryterium 1).
- `rustfmt --check` (plik testu): exit 0; `cargo fmt --check` (crate): exit 0.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): exit 0.
- `git diff --check`: exit 0.
- Allowlista: zmiany tylko w `rust-port/engine/tests/p6_d4_civ_capacity.rs`, `rust-port/engine/tests/p6_d4_civ_capacity_data/**` i `dyspozycje/autobot/runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/**`. `gra/`, `src/`, `src-tauri/`, `locales/` nietknięte. Natywnej aplikacji Tauri nie uruchamiano. `npm run build`/`dev` nie wykonano.
- Katalog `.target` usunięty po bramkach.

## Pliki

- `rust-port/engine/tests/p6_d4_civ_capacity.rs`
- `rust-port/engine/tests/p6_d4_civ_capacity_data/` (`malenki-kontynenty.csv`, `malenki-wyspy.csv`, `maly-kontynenty.csv` (2 seedy), `maly-wyspy.csv`, `standardowy-kontynenty.csv`, `standardowy-wyspy.csv`, `agregat.py`, `agregat-pomiar.csv`)
- `dyspozycje/autobot/runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/TABELA-LIMITOW.md`

## Poza zakresem (do osobnych tematów)

- Wydajność generatora przy kontynentach 60–80% i rozmiarach Ogromny/Super Huge (pozycja D4-15 WYDAJNOSC-GEN).
- Start gracza bez klastra na wyspach 20–40% przy 0 miast-państw.
- Rywale gracza bez filtra dystansu (pend_kolizje).

NASTĘPNY KROK: (1) Evaluator: odtworzyć losowe komórki i przeliczyć agregat z CSV (`agregat.py`). (2) Właściciel: decyzja z BLOKADY 4 (Mały kontynenty) i wybór wariantu z zakresu „z zapasem”. (3) Dokończenie Mały kontynenty (seedy 3–20 przy 80%, potem 70–20%) w kolejnej rundzie, o ile właściciel nie zaakceptuje mniejszej próby. (4) Po akceptacji tabeli — pozycja 28.

DEPLOY/PUSH: NIE WYKONANO
