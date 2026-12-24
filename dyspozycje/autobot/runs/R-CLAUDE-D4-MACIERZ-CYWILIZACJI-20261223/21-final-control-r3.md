# FINAL CONTROL — runda 3/5 — R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian w kodzie gry)
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: Tabela pomiarowa pojemności klastrów (cywilizacje i miasta-państwa) dla Malenkiego, Małego i Standardowego, z odtwarzalnymi danymi i propozycją limitów kreatora do akceptacji właściciela (pozycja 26 sekcji D4). Zgodnie z dispatchem i dopiskami rund 2 i 3.
ZMIANY/COMMIT: Stan końcowy 0b744131d (gałąź claude-wip/d4-macierz-cywilizacji), zweryfikowany przez `git rev-parse`.
  - Baza zakresu: a062e1f0c (baza rundy 2, opisana w dispatchu). Bazowy commit b1681ae5 jest jej przodkiem; diff względem b1681ae5 obejmuje pliki wip z a062e1f0c, więc nie jest miarą zakresu tematu.
  - `git diff --name-only a062e1f0c HEAD` poza allowlistą: 0 plików. Allowlista: rust-port/engine/tests/p6_d4_civ_capacity.rs, rust-port/engine/tests/p6_d4_civ_capacity_data/**, dyspozycje/autobot/runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/**.
  - Brak zmian w rust-port/engine/src, src-tauri, locales, gra (0 plików od a062e1f0c).
  - Commity tematu od a062e1f0c: 9 (2a07e373e ... 0b744131d).
  - Worktree FC: /tmp/claude-0/s/130721666475/scratchpad/wf-macierz/fc-ERZ-CYWILIZACJI-20261223-r3 (detached, usunięty na końcu).
TESTY:
  - `cargo fmt --check` (rust-port/engine): rc=0.
  - `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0): Finished, rc=0.
  - `git diff --check a062e1f0c HEAD`: rc=0.
  - `cargo test --locked --release --test p6_d4_civ_capacity` (bez --ignored): 2 passed (d4_capacity_wizard_levels_match_table, d4_capacity_control_cells), 3 ignored, 22,6 s.
  - `--list --ignored`: d4_capacity_counts_do_not_change_map, d4_capacity_map_time, d4_capacity_measure.
  - Odtworzenie CURRENT (gen 2), Standardowy wyspy, release, d4_capacity_measure:
    * 20% i 40%, seedy 1-2: 144 wierszy, 0 różnic w 12 porównywanych polach wobec zapisanych wierszy gen 1; c0 = BRAK_KLASTRA_GRACZA we wszystkich 4 mapach.
    * 20%, seed 3: 36 wierszy; 1 różnica: k7 c7 pend_kolizje, zapis gen 1 = 0, CURRENT = 1, fits bez zmian. Ponowny przebieg FAITHFUL (gen 1) daje 0, więc różnica jest po stronie generatora, nie szumu.
    * Seedy 4-5 i 30% nie odtwarzane przeze mnie (zob. zarzut 1).
  - Odtworzenie agregatu: `python3 -I agregat.py` (z katalogu tests/p6_d4_civ_capacity_data) daje agregat-pomiar.csv bit w bit identyczny z zapisanym (cmp: identyczne).
  - Czas jednej mapy (mapy-czas-generacji.csv): Malenki kontynenty 70%, seed 9, gen 1 = 804 128 ms (zgodne z zarzutem 3).

BLOKADY:
  - Kryteria niemierzalne w tym przeglądzie (osobno, z powodem): patrz sekcja „Kryteria nie zmierzone" niżej. Raporty w katalogu runs nie były czytane zgodnie z zakresem zadania; ustalenia opisane w raporcie są wyłącznie z danych, kodu, TABELA-LIMITOW.md i stanu repo.
  - Brak blokad integracji: wszystkie zarzuty rundy 3 są usunięte w wytworze.

RUNDY: 3/5 (Final Control rundy 3). Zarzuty 1-3 rundy 3: NAPRAW (wykonane w 0b744131d, sprawdzone). Brak LIMIT-5-EXCEEDED.

## Rozstrzygnięcie zarzutów rundy 3

Uwaga o numerach linii: w TABELA-LIMITOW.md w bieżącym stanie zdanie o komórkach „pozostałe zmierzone" jest w linii 21 (zarzut podawał :19), a wiersze propozycji są w liniach 24-28 (zarzut podawał :22-26). Ocena dotyczy treści, nie numerów.

1. NAPRAW (wykonane, sprawdzone). Zdanie o komórkach „mieszczą pełne maksimum" (TABELA-LIMITOW.md:21) nadal obejmuje Malenki kontynenty 60-80%, Malenki wyspy 60-80% i Mały wyspy 60-80%, ale każda z tych grup ma w zdaniu oznaczenie „gen 1, FAITHFUL, nieporównane z CURRENT”. Standardowy „brak” (:7) ma „gen 1” i podany stan sprawdzenia (CURRENT, 20% i 40%, seedy 1-5, bez powtórki w Obronie; 30% nie sprawdzone). Fakty zweryfikowane:
   - agregat (przeliczony): Standardowy wyspy c0, n_brak_gracza = 5 w każdym wierszu k2-k8 przy 20/30/40%, razem 105;
   - odtworzenie CURRENT: patrz TESTY (seedy 1-3 dla 20%, 1-2 dla 40%): brak potwierdzony, różnica 1 z 36 wierszy w seedzie 3 zgodna z opisem zarzutu;
   - markery gen w CSV: Malenki 60-80% (oba typy) i Mały wyspy 60-80% = gen 1; Mały kontynenty 30-80% i Malenki/Mały ≤50% = gen 2; Standardowy = gen 1.
   Zarzut 1 uznaję za usunięty w wytworze. Zastrzeżenie: wynik „brak” na CURRENT dla seedów 4-5 pozostaje na sprawdzeniu Ewaluatora (nie odtworzyłem).

2. NAPRAW (wykonane, sprawdzone). Znaczniki „≥” są w kolumnie „Cywilizacje przy maks. miast-państw” dokładnie tam, gdzie poziom wyższy nie był zmierzony przy maksimum miast-państw: Malenki kontynenty 20% (2 · ≥3 · ≥3), Malenki wyspy 40% (≥3 · ≥3 · 5), Malenki wyspy 30% (≥3 · ≥3 · 5), Malenki wyspy 20% (2 · ≥3 · 5), Mały wyspy 20% (≥4 · ≥4 · 6), Mały wyspy 30% (≥4 · 6 · 6), Mały kontynenty 20% (≥4 · 6 · 6). Przeliczenie z agregat-pomiar.csv zgadza się z każdą wartością i znacznikiem. Brak wierszy: Malenki k4 przy c5 (0 wierszy), Mały k5 przy c6 (0 wierszy). Pary propozycji mają share_fits = 0,9 (18/20): Malenki kontynenty 20% 3×5; Malenki wyspy 40% 4×4; Malenki wyspy 30% 5×4; Malenki wyspy 20% 5×3; Mały wyspy 20% 6×5. Propozycje w TABELA-LIMITOW.md oznaczają niezmierzony poziom jako dolną granicę.

3. NAPRAW (wykonane, częściowo sprawdzone). Stat commita 0b744131d: 14-operator-r2.md zmieniony o 1 linię (zgodne z dopiskiem „Powtórka Ewaluatora rundy 3”). Treści tej linii nie czytałem (katalog raportów poza zakresem). Czas z CSV: Malenki kontynenty 70%, seed 9, gen 1 = 804,1 s, zgodnie z zarzutem. Wartości 543,9 s i 36/36 nie odtwarzałem (powtórka ok. 9 min na jedną mapę); przypisane Ewaluatorowi w tekście, zgodnie z odpowiedzią.

## Kryteria końca K1 (dispatch + dopiski rund 2 i 3)

Pomiar wykonany na stanie 0b744131d.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 Narzędzie: test #[ignore] w --release i szybki test kontrolny bez #[ignore] | `cargo test --release --test p6_d4_civ_capacity`: d4_capacity_control_cells ok, d4_capacity_wizard_levels_match_table ok; 3 testy ignored (measure, map_time, counts_do_not_change_map). Mutacja danych nie testowana. | spełnione |
| K1.2 Prawdziwy generator i rozmieszczanie klastrów, filtry sesji, miasta postawione, nie żądane | Kod: session_generated_map (src/domain/playable_map_gen.rs:226), build_cluster_spawn_plan (src/domain/mapgen/cluster_compute.rs:1343), build_cluster_start_plan (src/domain/start_position.rs:302), min_city_distance_start_city_state (src/domain/start_position.rs:187), bramka passes_min_capital_separation_gate (src/domain/mapgen/cluster_layout.rs:516, importowana w cluster_compute.rs:55). Glue (przesunięcie id AI, zaakceptowane sloty, licznik miast) jest kopią kroków build_session_cluster_start_plan (playable_map_gen.rs:463); porównano krok po kroku, zgodne. Pola civs_placed/cs_placed to miasta zaakceptowane. | spełnione w części mierzalnej (kod i kopia glue); plik:linia z raportu nie zmierzone, zob. sekcja niżej |
| K1.3a Malenki i Mały: 7 udziałów × 2 typy | agregat-pomiar.csv: 14 komórek Malenki, 14 Mały, 14 Standardowy (oba typy, 20-80%). | spełnione |
| K1.3b ≥20 seedów na komórkę (Malenki, Mały) | Seedy zmierzone: wszystkie 20, z wyjątkiem Mały kontynenty 70% = 16 (n_limit 4) i 80% = 15 (n_limit 5). | niespełnione dla 2 komórek; odstępstwo przewidziane dopiskiem rundy 2 pkt 2 (limit 120 s, LIMIT_CZASU), oznaczone w TABELA-LIMITOW.md:66-67 i :115 |
| K1.3c Standardowy ≥5 seedów | 5 seedów w każdej z 14 komórek. | spełnione |
| K1.3d Większe rozmiary: pomiar próbny albo jawne NIE_ZMIERZONO z czasem jednej mapy | Brak plików danych dla duzy/ogromny/superogromny. Brak wpisu w TABELA-LIMITOW.md (grep: 0 trafień). Test d4_capacity_map_time obsługuje te rozmiary, ale nie ma wyniku. | niespełnione w artefaktach (zob. finding 1); czy raport zawiera wpis, nie sprawdzone |
| K1.4 Dwa pytania (a) i (b), żądania do maksimum puli, epoka uzasadniona | Kolumny (a) 0 miast-państw / min / dom. i (b) min / dom. cywilizacji są w pełnych tabelach. k_req = 2-8 we wszystkich 6 grupach (pula epoki = 8). Epoka kamień w nagłówku testu. | spełnione |
| K1.5 Tabela komórki: seedy, min, p10, mediana civs i cs, share_fits, n_brak_gracza | agregat-pomiar.csv (1512 komórek): kolumny civs_min/p10/med, cs_min/p10/med, n_seedow, n_brak_gracza, share_fits. TABELA-LIMITOW.md pokazuje progi, nie pełne statystyki. | spełnione w agregacie; TABELA pokazuje podzbiór |
| K1.6 Propozycja „z zapasem" z wariantami ostrzejszym i łagodniejszym | Definicje: ostrzejszy 100%, zapas ≥90%, łagodniejszy ≥50% (TABELA-LIMITOW.md:5, :30); oznaczone jako propozycja do akceptacji. | spełnione |
| K1.7 Wpływ zasady pozycji 27 (gracz wybiera miejsce) | W danych brak kolumny startu gracza; w TABELA-LIMITOW.md brak wzmianki o pozycji 27. | nie zmierzone (zob. sekcja niżej) |
| K1.8 CSV na (rozmiar, typ, ląd, żądanie, seed); agregat odtwarzalny; TABELA krótka, po polsku, bez nazw funkcji | Surowe CSV z kolumnami size, typ, land, seed, k_label, k_req, c_label, c_req; `python3 -I agregat.py` daje identyczny agregat (cmp). Górna część TABELA-LIMITOW.md (linie 1-30) po polsku; brak nazw funkcji. | spełnione (polecenie i czas w raporcie: zob. sekcja niżej) |
| R2.1 Porównanie generatorów, ponowny pomiar ≤50% na CURRENT, usunięcie starych danych | porownaj-generatory.py: 1728 par, 11 różnic w 4 komórkach (Malenki wyspy 30% ×6, Malenki wyspy 20% ×2, Mały kontynenty 40% ×1, Mały wyspy 30% ×2), wszystkie ≤50%. Każda komórka ≤50% ma w CSV jeden marker: gen 2. | spełnione |
| R2.2 Mały kontynenty: 20-50% i 60% po 20 seedów, 70-80% z limitem 120 s, wiersze LIMIT_CZASU | 20 seedów dla 20, 30, 40, 50 i 60%. 70%: 16 zmierzonych + 4 LIMIT_CZASU; 80%: 15 + 5. mapy-czas-generacji.csv: 9 wierszy LIMIT_CZASU z gen_ms = 120000. | spełnione z odstępstwem opisanym w K1.3b |
| R2.3 Komórki 60-80% z rundy 1 bez powtórki, oznaczone generatorem | Malenki kontynenty 60-80%, Malenki wyspy 60-80%, Mały wyspy 60-80% = gen 1; TABELA-LIMITOW.md:21 i kolumny „gen" w pełnych tabelach. | spełnione |
| R2.4 Krótkie podsumowanie dla właściciela (≤ pół strony, Malenki i Mały, trzy warianty z rekomendacją) | TABELA-LIMITOW.md:1-30: tylko Malenki i Mały, trzy warianty, rekomendacja zapas (:30). Zdanie „cywilizacje nie wymagają zmiany" ograniczone do 0 miast-państw (:7) i poprawione w :119. Poprawka zdania w raporcie 14-operator-r2.md: nie zmierzone. | spełnione w wytworze; poprawka w raporcie nie zmierzona |
| R2.5 Lista map z generacją >60 s (rozmiar, typ, ląd, seed) jako wejście do pozycji 15 | mapy-czas-generacji.csv: 108 map OK z gen_ms > 60 000 (wszystkie markery), 9 LIMIT_CZASU. Lista do odtworzenia z pliku; obecności w raporcie nie sprawdzałem. | wynik odtwarzalny z danych; obecność w raporcie nie zmierzona |

## Kryteria nie zmierzone w tym przeglądzie (z powodem)

- K1.2 plik:linia funkcji i progów odległości w raporcie: zapis w raporcie, którego katalog poza zakresem tej oceny.
- K1.3d wpis NIE_ZMIERZONO z czasem jednej mapy dla Duży, Ogromny, Superogromny w raporcie: w wytworze brak (zob. finding 1), w raporcie nie sprawdzone.
- K1.7 wynik lub uzasadnienie dla pozycji 27 (start gracza w kilku miejscach): w wytworze brak; w raporcie nie sprawdzone.
- K1.8 polecenie odtworzenia i czas w raporcie: nie sprawdzone w raporcie; polecenie i dane są w wytworze (uruchom-mape.sh, d4_capacity_measure).
- R2.4 poprawka zdania „cywilizacje nie wymagają zmiany" w raporcie 14-operator-r2.md: nie sprawdzone.
- R2.5 lista map >60 s w raporcie: dane pozwalają ją odtworzyć (zob. tabela), obecność w raporcie nie sprawdzona.
- Pierwsza runda: czas jednej mapy każdego rozmiaru w raporcie. Dane czasów: Malenki, Mały, Standardowy; Duży i większe brak.
- K1.1 mutacja danych (czy test czerwienieje po zmianie): nie wykonana.

## Ustalenia

1. TABELA-LIMITOW.md (brak wpisu o Duży, Ogromny, Superogromny; kryterium 3): dopisać jawne NIE_ZMIERZONO z podanym czasem jednej mapy, zmierzonym przez d4_capacity_map_time (D4_SIZE=duzy, ogromny, superogromny; D4_MARKER=2; jedna mapa każdy rozmiar; limit czasu w raporcie, jeśli mapa jest zbyt długa) albo pomiar próbny. Wpis wystarczy w TABELA-LIMITOW.md lub w raporcie; ważne, żeby był. Limity dotyczą tylko rozmiarów poniżej Normalnej, więc ten wpis nie zmienia propozycji.
2. Raport 14-operator-r2.md (poza zakresem tej oceny): potwierdzić lub dopisać: odpowiedź na pozycję 27 (kryterium 7; wynik albo powód braku), plik:linia funkcji i progów (kryterium 2), polecenie odtworzenia i czas (kryterium 8), listę map >60 s (R2.5), poprawkę zdania z R2.4.
3. Nit, bez wymogu poprawki: pomiar kopiuje glue z build_session_cluster_start_plan (test measure_combo, tests/p6_d4_civ_capacity.rs ok. l. 304-460). Dziś kroki są zgodne, ale zmiana w sesji nie zmieni pomiaru ani nie zaczerwieni testu kontrolnego. Warto to zapisać jako ograniczenie w raporcie.

## Werdykt

PASS-WITH-NOTES. Zarzuty 1-3 rundy 3 są usunięte, a ich fakty potwierdzone danymi i odtworzeniem. Fmt, clippy, diff --check, test kontrolny i zakres allowlisty są zielone. Otwarte: finding 1 (wpis o większych rozmiarach, do uzupełnienia w wytworze), finding 2 (sprawdzenie raportu, którego nie czytałem). Oba wymagają Obrony, więc defenseNeeded=true.

NASTĘPNY KROK: Obrona (runda 4) dla findings 1-2, z dowodem. Potem ponowny Final Control tylko dla zmienionych pozycji. Dopiero po tym akceptacja właściciela tabeli (pozycja 28).

DEPLOY/PUSH: NIE WYKONANO
