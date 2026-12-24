# Final Control r5 — R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: Ocenić zarzuty Evaluatora 1–6 i odpowiedzi Obrony rundy 5 oraz zmierzyć kryteria końca z dispatchu i dopisków rundy 2 na stanie f5b8bd5350ebe8d176dd7e909ff783b9b0258e59 (gałąź claude-wip/d4-macierz-cywilizacji).
ZMIANY/COMMIT: FC nic nie zmienia i nie commituje. Ocenione: f5b8bd535 (HEAD gałęzi). Zakres tematu od e7cf08619 (baza po dołączeniu wip, dispatch runda 2): 691 plików, wszystkie w allowliście, 0 poza nią. Względem bazy z dispatchu (b1681ae5d) 1296 plików: skutek dołączenia wip a062e1f0c opisanego w dispatchu rundy 2; commity tematu (8ed5fe885…f5b8bd535) dotykają wyłącznie allowlisty; gra/ bez zmian (0 w wip). Raport zapisany w worktree operatora, bez commita.
TESTY: patrz sekcja „Bramki i pomiary” niżej (cargo test release 2 passed / 4 ignored, fmt exit 0, clippy -D warnings exit 0, git diff --check rc 0, odtworzenie 3 komórek 36/36 wierszy bez różnic, test mutacyjny czerwieni i wraca, agregat.py odtwarza agregat-pomiar.csv bajt w bajt).
BLOKADY: (1) kryterium 7 (start gracza) nie da się zmierzyć bez zmiany kodu gry — powód niżej; (2) dopiski rund 3–5 nie ma w 00-dispatch.md na gałęzi (tylko runda 1 i 2), więc kryteriów z tych dopisków nie mogę zmierzyć; katalogu raportów nie czytałem zgodnie ze zleceniem; (3) 27-evaluator-r5.md nie jest w gałęzi — DO DECYZJI CZŁOWIEKA; (4) trzy ustalenia do poprawy (1–3 niżej) blokują PASS.
RUNDY: 5/5 (ostatnia). Po FAIL w tej rundzie wykonanie poprawek wymaga decyzji kierownika (przekroczenie limitu albo ECHO).
NASTĘPNY KROK: Obrona (tekst, bez zmiany kodu): ustalenia 1–3; decyzja kierownika o nitach 4–6 i o pozycjach DO DECYZJI CZŁOWIEKA; po poprawkach ponowny FC na nowym HEAD gałęzi.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Zarzuty Evaluatora rundy 5 (werdykt per numer)

**1. NAPRAW.** Sprawdzone na mapy-czas-generacji.csv (630 wierszy):
- Gen 2 (CURRENT) powyżej 60 s: 55 map, w tym 21 OK i 34 LIMIT_CZASU. Malenki kontynenty 29 (2 OK + 27 LIMIT), Mały kontynenty 16 (12 OK + 4 LIMIT), Mały wyspy 10 (7 OK + 3 LIMIT). Zdanie „35 map… wszystkie w Mały, kontynenty” jest w raporcie opisane jako stan rundy 2.
- Gen 1 (FAITHFUL) powyżej 60 s: 43 mapy, wszystkie Standardowy (kontynenty 24 OK; wyspy 12 OK i 7 BRAK_KLASTRA_GRACZA). Liczba 89 (82 OK + 7 BRAK) pochodzi z commita 208eb790f (zweryfikowane).
- Zdanie „sprawdzona z mapy-czas-generacji.csv” nie występuje już w raporcie 14.
- Uwaga do odpowiedzi (nie do raportu): zdanie „43 mapy gen 1 w aktualnym CSV” pomija kwalifikator „powyżej 60 s”; CSV ma 70 wierszy gen 1 (55 OK, 15 BRAK). Raport 14 ma kwalifikator poprawnie.

**2. NAPRAW** (lista i tabela Mały kontynenty zgodne z CSV; zastrzeżenie w ustaleniu 1 poniżej). Sprawdzone: 50% — 20/20 OK, maks. 41,9 s, brak map >60 s; 60% — 20/20 OK, maks. 42,6 s; 70% — 19 OK + 1 LIMIT (seed 15), >60 s: seedy 1, 3, 4, 6, 10, 18; 80% — 17 OK + 3 LIMIT (seedy 3, 6, 19), >60 s: seedy 4, 9, 10, 14, 17, 18; seed 2 przy 80% = 42474 ms (42,5 s). Mediana w kolumnie 70%/80% liczona łącznie z wartością 120 s przerwanych map; opis w komórce to mówi, nagłówek nie (nit 5).

**3. NAPRAW.** Lista par usunięta, dodano akapit z regułą. Zweryfikowane: przy progu 90% jest 887 par w 28 komórkach Malenkiego i Małego (gen 2); każda z 28 komórek ma co najmniej jedną parę. Wiersze tabel w TABELA-LIMITOW.md są identyczne z tabelą wygenerowaną przez agregat.py z surowych CSV (tabele różnią się tylko ręczną tabelą większych rozmiarów). Dwie pary z zarzutu (Malenki wyspy 40%: 4×9 i 8×5) nie mają odpowiednika w danych — ta komórka ma k4 tylko dla c0, c3, c4; po usunięciu listy to bez znaczenia. Nit 6: 887 wlicza 196 par z zerem miast-państw (691 par z c≥1).

**4. NAPRAW.** Legenda kolumny gen (TABELA-LIMITOW.md, linia 21) jest zgodna z raportem 14 (560 map w rundzie 4) i z danymi: wszystkie komórki Malenkiego i Małego na gen 2 zmierzone w rundzie 4; Malenki 60–80% i Mały wyspy 60–80% pierwszy raz na CURRENT w rundzie 4.

**5. NAPRAW.** Dopisane zdanie w TABELA-LIMITOW.md linia 9. Sprawdzone w agregat-pomiar.csv: Malenki wyspy 40%, 4 civ × 3 cs: share_fits 0,90 (18/20); 5 civ × 3 cs: 0,80 (16/20), nie spełnia progu; przy 0 miast-państw 8 (pula). Zdanie z raportu 14 (linia 188) jest teraz prawdziwe także w tabeli.

**6. NAPRAW.** Commit f5b8bd535 dodaje osiem plików z zarzutu (15, 16, 17, 20, 21, 23, 24, 25) i 28-obrona-r5.md; zmienione są 14 i TABELA-LIMITOW.md; wszystkie 11 plików w runs/**. Pytania, które zostają przy kierowniku (nie są zarzutem FC): 27-evaluator-r5.md nie jest w gałęzi — DO DECYZJI CZŁOWIEKA; dopiski rund 3–5 w 00-dispatch.md — DO DECYZJI CZŁOWIEKA (zob. BLOKADY).

## 2. Ustalenia FC poza zarzutami (do poprawy przez Obronę)

**1. [important] Fałszywa liczba w raporcie 14, linia 125.** Kryterium 3 w sekcji „Odpowiedzi na kryteria końca” podaje: „Mały kontynenty 70% i 80% (16 i 15 seedów…)”. CSV i tabela w tym samym raporcie dają 19 i 17 zmierzonych seedów (po 20 wierszy, 1 i 3 LIMIT_CZASU). Sekcja „Stan danych po rundzie 4” (linia ~201) jest poprawna, ale linia 125 nie jest oznaczona jako nieaktualna. Odpowiedź na zarzut 2 twierdzi „maszynowe porównanie… 0 niezgodności”, a porównanie tej linii nie obejmowało. Poprawka: zastąpić liczbami z CSV albo wyraźnie oznaczyć zdanie jako stan rundy 2 z korektą.

**2. [important, granica dispatchu] „Kod nowy po angielsku”.** Dispatch (sekcja GRANICE) wymaga nowego kodu po angielsku; to nie jest pozycja §9 R-PROC-AUTOBOT, więc nie jest automatyczne FAIL, ale jest naruszeniem zlecenia, którego nie zgłosił Evaluator. Heurystyka: 99 z 126 linii komentarzy w rust-port/engine/tests/p6_d4_civ_capacity.rs ma polskie słowa (m.in. nagłówek modułu linie 1–30, dokumentacja funkcji np. ok. 61, 68, 849–853, 955; komunikaty #[ignore] w liniach 712, 771, 794, 956). agregat.py ma po polsku docstring i komentarze (linie 1–30 i dalej). Identyfikatorów nie przeglądałem w całości. Poprawka: przetłumaczyć komentarze, dokumentację i komunikaty na angielski (etykiety map z gry, np. „Mały”, zostają), albo kierownik wpisuje wyjątek do dispatchu.

**3. [important, dopisek rundy 2 pkt 4] Podsumowanie dla właściciela bez liczb zapasu.** Dopisek wymaga, by podsumowanie na początku TABELA-LIMITOW.md podawało, ile cywilizacji i miast-państw mieści się w zapasie, tylko dla Malenkiego i Małego i tylko tam, gdzie miejsce ogranicza bardziej niż dzisiejsze maksimum kreatora. Dziś linia 10 wymienia komórki bez liczb, linia 9 podaje jeden przykład. Liczby są dopiero w pełnych tabelach. Warianty zapasu i rekomendacja (linie 5, 13) są w porządku. Poprawka: przy każdej komórce z linii 10 podać wartości zapasu (cywilizacje · miasta-państwa) z agregat-pomiar.csv.

**4. [nit] Śledzony plik blokady.** rust-port/engine/tests/p6_d4_civ_capacity_data/porownanie/.lock (0 bajtów) jest w commicie; tworzy go uruchom-mape.sh (flock). Usunąć z drzewa.

**5. [nit] Nagłówek kolumny mediany.** Tabela Mały kontynenty w raporcie 14: „Mediana czasu generacji (zmierzone)” zawiera wartości 120 s przerwanych map dla 70% i 80%. Zmienić nagłówek.

**6. [nit] Doprecyzowanie w odpowiedziach.** Odpowiedź na zarzut 1: „43 mapy gen 1 w aktualnym CSV” → „powyżej 60 s”. Odpowiedź na zarzut 3: „887 par (cywilizacje × miasta-państwa)” → wyraźnie: 887 wlicza pary z zerem miast-państw (691 z ≥1).

**7. [DO DECYZJI CZŁOWIEKA] Ślad audytowy.** 27-evaluator-r5.md nie jest w gałęzi; kontrakt (CLAUDE.md, minimalny kontrakt raportu) wymaga zapisu każdego etapu w runs/<ID>/. Dopiski rund 3–5 nie ma w 00-dispatch.md na gałęzi (tylko runda 1 i 2). Decyzja kierownika zgodnie z 26-operator-r5.md.

**8. [informacja] Baza gałęzi.** Diff względem bazy z dispatchu (b1681ae5d) to 1296 plików przez dołączony wip (a062e1f0c, dispatch runda 2). Przy integracji nie scalać całej gałęzi; brać commity tematu allowlist-only, per plik i hunk.

## 3. Bramki i pomiary (stan f5b8bd535)

- `cargo test --release --locked --test p6_d4_civ_capacity` (CARGO_BUILD_JOBS=2): 2 passed, 4 ignored, exit 0 (fc-r5-scripts/test-release.log).
- Test mutacyjny: civs_placed w malenki-wyspy.csv (land 20, seed 1, k2 c0) +1 w roboczej kopii FC → `d4_capacity_control_cells` exit 101, `rozjazd civs_placed w komorce Malenki,wyspy,20,1,k2,2,c0,0`; po `git checkout` ponownie 1 passed. Kontrola czerwieni po zmianie danych.
- `d4_capacity_counts_do_not_change_map` (ignored, release): ok, 25,5 s.
- `d4_capacity_session_check` (ignored, release, D4_SIZE=malenki, D4_TYP=kontynenty, D4_LAND=50, D4_SEEDS=3, D4_K=5, D4_C=5): civs/cs 5/23, 5/24, 5/25 — zgodne z wierszami CSV (k5 c5, seedy 1–3, OK). Próbka 3 z 46 raportowanych przypadków.
- Odtworzenie losowych komórek (`d4_capacity_measure`, release, po jednej mapie; seedy wylosowane z ziarnem 20261224): Malenki kontynenty 40% seed 19; Malenki wyspy 60% seed 13; Mały wyspy 50% seed 14. Każda: 36/36 wierszy zgodnych z CSV, 0 różnic pól (poza gen_ms i plan_ms, które zależą od obciążenia).
- `python3 -I agregat.py` z surowych CSV: agregat-pomiar.csv i mapy-czas-generacji.csv identyczne bajt w bajt (diff rc 0); wiersze tabel w TABELA-LIMITOW.md identyczne z wygenerowanymi.
- `cargo fmt --check` (rust-port/engine): exit 0.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): exit 0.
- `git diff --check` (e7cf08619..HEAD i commity tematu): rc 0.
- Porównanie generatorów (R2-1), `porownaj-generatory.py` na czterech plikach porownanie/*.csv: 1728 par, 11 par z różnicą (Malenki wyspy 30%: 6; Malenki wyspy 20%: 2; Mały wyspy 30%: 2; Mały kontynenty 40%: 1) — zgodnie z raportem.

## 4. Kryteria końca (K1) — tabela

Źródło: dispatch (kryteria 1–8) i dopiski rundy 2 (pkt 1–5). Dopisków rund 3–5 nie ma w dispatchu na gałęzi, więc nie są w tabeli (zob. BLOKADY).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 (kryt. 1) Test z #[ignore] w release + szybki test kontrolny bez ignore, czerwieniący po zmianie danych | `cargo test --release --locked --test p6_d4_civ_capacity`: 2 passed, 4 ignored, exit 0. #[ignore] w liniach 712, 771, 794, 956; `d4_capacity_control_cells` bez ignore (linia 849). Mutacja danych: exit 101, rozjazd civs_placed; po przywróceniu 1 passed | spełnione |
| K2 (kryt. 2) Prawdziwy generator i rozmieszczenie z filtrami; liczone miasta postawione; plik:linia funkcji i progów | Linie sprawdzone w kodzie: cluster_layout.rs:516 (passes_min_capital_separation_gate), start_position.rs:177 i :187 (progi), :314 i :315 (użycie), cluster_compute.rs:469 (sep_for_map), cluster_layout.rs:321, cluster_mass.rs:1181 i wywołanie :1513, cluster_rivals.rs:125 i :687, playable/first_city.rs:177 (check_can_found) — zgodne. Walidacja sesji na 3 seedach: zgodna z CSV | spełnione (częściowo: próbka walidacji) |
| K3 (kryt. 3) Malenki i Mały: 7 udziałów × 2 typy, ≥20 seedów; Standardowy ≥5; większe: próba albo NIE_ZMIERZONO z czasem | Malenki i Mały: 28 komórek po 20 wierszy (n_wierszy = 20). Standardowy: 14 komórek × 5 seedów (70 wierszy gen 1). Czas jednej mapy (mapy-czas-duze.csv): Duży 153 s; Ogromny PRZERWANY po 1800 s (rc 137); Superogromny 929 s. Zastrzeżenie: 34 mapy LIMIT_CZASU; zmierzonych seedów OK poniżej 20 w 10 komórkach (raportowane) | spełnione z zastrzeżeniem (linia 125 — ustalenie 1) |
| K4 (kryt. 4) (a) max cywilizacji przy 0 miast-państw i przy min/dom miast-państw; (b) max miast-państw przy min/dom cywilizacji; pula epoki; uzasadnienie epoki | Kolumny (a) i (b) są w TABELA-LIMITOW.md; pula 8 i sufit 9 sprawdzane w `d4_capacity_wizard_levels_match_table` (ok). Uzasadnienie epoki „kamień” (domyślna epoka kreatora) jest w nagłówku testu (linie 28–29), w raporcie tylko deklaracja | spełnione (nit: uzasadnienie w kodzie, nie w raporcie) |
| K5 (kryt. 5) Dla komórki: liczba seedów, min, p10, mediana civs i cs, udział trafień na 4 poziomach, seedy bez klastra gracza | agregat-pomiar.csv ma kolumny n_seedow, civs_min/p10/med, cs_min/p10/med, cs_civ_*, share_fits, n_brak_gracza. Przeliczenie agregat.py: bajt w bajt zgodne | spełnione |
| K6 (kryt. 6) Definicja „z zapasem”, wariant ostrzejszy i łagodniejszy, propozycja do akceptacji | TABELA-LIMITOW.md linie 5 i 13: zapas ≥90%, ostrzejszy 100%, łagodniejszy ≥50%; oznaczone jako propozycja | spełnione |
| K7 (kryt. 7) Start gracza (pozycja 27): wynik albo powód | Nie zmierzono. Powód sprawdzony w kodzie: ComputeClustersOpts (cluster_compute.rs:116) nie ma pola startu gracza (pola: seed, aktywne_typy, player_typ, min_dystans, rywale_na_klaster, min_dystans_klastrow, start_epoch_id, civ_roster, preferred_civ_ids); wybór startu `player_pick` jest w build_cluster_spawn_plan (cluster_compute.rs:1343, 1454) | niemierzalne bez zmiany kodu gry (powód podany; osobno niżej) |
| K8 (kryt. 8) Dane: wiersz na (rozmiar, typ, ląd, żądanie, seed) albo agregat; polecenie odtworzenia i czas w raporcie | CSV i agregat jak wyżej; odtworzenie 3 komórek: 36/36 wierszy, 0 różnic pól. Polecenia w raporcie zgodne z D4_* w kodzie | spełnione |
| R2-1 (dopisek r2, pkt 1) Porównanie generatorów; ewentualnie ponowny pomiar ≤50% na CURRENT | porownaj-generatory.py: 1728 par, 11 różnic (4 komórki) — zgodnie z raportem; 0 wierszy gen 1 w plikach Malenki i Mały; wszystkie 560 map przemierzone w r4 | spełnione |
| R2-2 (pkt 2) Mały kontynenty 20–80%, 20 seedów, limit 120 s, osobny proces na mapę, LIMIT_CZASU | mapy/: 140 plików na komórkę rozmiar-typ; LIMIT w Mały kontynenty: 70% — 1, 80% — 3 | spełnione |
| R2-3 (pkt 3) 60–80% z rundy 1 oznaczone generatorem | Legenda w TABELA linia 21; dane 60–80% przemierzone w r4 na gen 2 | spełnione |
| R2-4 (pkt 4) Podsumowanie ≤ pół strony z liczbami zapasu tylko tam, gdzie miejsce ogranicza; 3 warianty z rekomendacją; korekta zdania o cywilizacjach | Warianty i rekomendacja: linie 5, 13. Korekta 20–40%: linia 9. Liczby zapasu w podsumowaniu: brak (linie 7–11) | CZĘŚCIOWO (ustalenie 3) |
| R2-5 (pkt 5) Lista map >60 s (rozmiar, typ, ląd, seed) do pozycji 15; czas webowy NIE_ZMIERZONO | Zliczone z CSV i porównane z listą w raporcie 14 (linie 75–88): zgodne dla wszystkich komórek; 55 map gen 2 i 43 gen 1 | spełnione |

Kryteria niemierzalne osobno: K7 (start gracza) — powód w tabeli. Dopiski rund 3–5 — nie ma ich w dispatchu na gałęzi; nie czytałem katalogu raportów zgodnie ze zleceniem.

## 5. Werdykt

**FAIL.** Pomiar jest powtarzalny: test kontrolny i test mutacyjny działają, agregat i tabela odtwarzają się bajt w bajt, cargo test, fmt i clippy przechodzą, 3 losowe komórki zgadzają się z CSV, sześć zarzutów jest w większości naprawionych. FAIL wynika z fałszywej tezy w raporcie (ustalenie 1, z jawnym twierdzeniem Obrony o zerowej liczbie niezgodności) oraz z dwóch niespełnionych wymagań zlecenia (ustalenia 2 i 3). Wszystkie trzy są poprawkami tekstowymi; wymagają jednej rundy Obrony bez zmiany kodu.

defenseNeeded: true
