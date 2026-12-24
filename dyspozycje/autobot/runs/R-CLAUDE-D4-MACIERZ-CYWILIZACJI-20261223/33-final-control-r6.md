# Final Control, runda 6 — R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: Rozstrzygnąć trzy zarzuty Evaluatora rundy 6, ponownie zmierzyć każde kryterium końca (K1) z dispatchu i dopisków rund na stanie 57ab51dd69b295d8c7130e5963ea433b6fc62f96.
ZMIANY/COMMIT: Final Control niczego nie zmienił ani nie commitował. Stan: 57ab51dd69b295d8c7130e5963ea433b6fc62f96 (gałąź claude-wip/d4-macierz-cywilizacji). Zakres rundy 6 (8eb11b5a6..57ab51dd6, bez merge): 17 plików (2 dodane, 15 zmienionych), wszystkie w allowliście rozszerzonej rundy 6 (p6_d4_civ_capacity.rs, p6_d4_civ_capacity_data/agregat.py, TABELA-LIMITOW.md, 14-operator-r2.md, runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/30 i 32, suites/** wyłącznie przez generate.py). Wszystkie commity własne tematu (707 plików, bez merge): 0 plików poza allowlistą. Brak zmian w gra/, src-tauri, rust-port/engine/src, locales. Worktree FC (detached 57ab51dd6) usunięto po pomiarze.

## 1. Zarzuty (orzeczenie per numer)

1. NAPRAW (naprawione w 4fe62ba86, zweryfikowane). 14-operator-r2.md:125 zawiera teraz pełną listę przerwanych komórek. Pomiar: w surowych CSV kolejno Malenki kontynenty 60% 4 mapy przerwane (16 ważnych), 70% 13 (7), 80% 10 (10); Mały kontynenty 70% 1 (19), 80% 3 (17); Mały wyspy 60% 1 (19), 70% 2 (18); Malenki wyspy bez przerwań. Razem 34 mapy LIMIT_CZASU z 560 map Malenkiego i Małego (mapy-czas-generacji.csv: 34 wiersze LIMIT_CZASU, reszta OK). Zdanie „stan zweryfikowany” jest prawdziwe. Odsyłacz do sekcji „Przerwane mapy” w TABELA-LIMITOW.md istnieje.

2. NAPRAW (naprawione w 57ab51dd6, zweryfikowane). tests/p6_d4_civ_capacity.rs:768 to `time_per_seed_s`, :791 to `d4-time` i `generation_ms`, :829 to `d4-proof`. Grep po *.py, *.rs, *.md, *.sh, *.csv: żadne narzędzie nie parsuje starych ani nowych znaczników (trafienia tylko w raportach 30 i 32, które je opisują). Porównanie kodu bez komentarzy i literałów tekstowych, stary (8eb11b5a6) i nowy plik: 0 różnic. Literały zmienione: wyłącznie komunikaty konsoli, błędy assert i dokumentacja. Wartości zapisywane do CSV (`LIMIT_CZASU:generacja przekroczyla limit`, `panika w rozmieszczeniu klastrow...`) zostały bez zmian. W pliku nie zostały polskie komunikaty konsoli (etykiety Mały, Duży, Standardowy oraz statusy danych dopuszczone przez dispatch).

3. NAPRAW (naprawione, zweryfikowane). TABELA-LIMITOW.md:1 brzmi „... pomiar D4 (epoka kamień), runda 6”.

Odpowiedzi na zarzuty: wszystkie trzy PRZYJMUJĘ, zgodnie z dowodem. Bramki wymienione w odpowiedzi na zarzut 2 potwierdzone poniżej (fmt, test p6, clippy, git diff --check).

## 2. Pomiary FC na 57ab51dd

- `cargo fmt --check`: exit 0.
- `cargo test --release --locked --test suite_g04 p6_d4_civ_capacity::`: 2 passed (d4_capacity_wizard_levels_match_table, d4_capacity_control_cells), 4 ignored (d4_capacity_measure, d4_capacity_map_time, d4_capacity_counts_do_not_change_map, d4_capacity_session_check), exit 0.
- `cargo test --release --locked --test suite_guard`: 7 passed, exit 0.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): exit 0.
- `git diff --check` dla plików tematu (zakres 4b47c471..57ab51dd6 po wyłączeniu merge) i dla 8eb11b5a6..57ab51dd6: exit 0.
- `python3 tests/suites/generate.py --check`: OK (zgodne). Regeneracja bez zapisu: 0 plików zmienionych.
- Mutacja kontrolna: w malenki-wyspy.csv (land 20, seed 1) zmieniono civs_placed 2 -> 3. `d4_capacity_control_cells` FAILED (mismatch in civs_placed in cell Malenki,wyspy,20,1,k2,2,c0,0). Plik przywrócony (git checkout), status czysty.
- Agregaty, `python3 -I agregat.py agregat-pomiar.csv tabela.md mapy-czas-generacji.csv` z katalogu danych: skrypt z 8eb11b5a6 i skrypt z 57ab51dd6 dają bajt w bajt identyczne agregat-pomiar.csv (1512 komórek z 22680 wierszy), mapy-czas-generacji.csv (630 map) i tabela.md. Pliki w repo odtwarzają się bajt w bajt (cmp: identyczne). Zmiana agregat.py dotyczy wyłącznie docstringów i komunikatów wypisywanych na konsolę (różnica AST po usunięciu docstringów: 35 linii, same stringi print/błędów); tekst tabeli do TABELA-LIMITOW.md bez zmian.
- Próbka prawdziwej sesji (`d4_capacity_session_check`, D4_*): Malenki kontynenty 30%, seed 1, 5x5: sesja civs 5, cs 25; CSV OK 5/25. Malenki wyspy 50%, seed 2, 5x5: sesja 5/25; CSV OK 5/25. Mały kontynenty 80%, seed 1, 6x6: sesja 6/36; CSV OK 6/36. Trzy próbki zgodne. TABELA deklaruje 46 uruchomień zgodnych w 46 z 46; FC nie powtórzył wszystkich 46.
- Spójność tabel: 11 wierszy podsumowania w TABELA-LIMITOW.md (liczby zapasu) zgadza się z pełnymi tabelami tej samej pliku. Wszystkie 48 wierszy tabel wygenerowanych przez agregat.py z CSV występuje w TABELA-LIMITOW.md jako pełne linie (48/48).
- Weryfikacja twierdzeń z podsumowania z agregatu: 887 par z share_fits >= 0.90 w 28 komórkach Malenkiego i Mały (gen 2): zgodne. Maksimum 5x5 (Malenki) i 6x6 (Mały) poniżej 0.90 we wszystkich komórkach z podsumowania (wyjątek „na granicy”: Malenki wyspy 50% = 0.90): zgodne. Przykład niemonotoniczności (Malenki kontynenty 50%, c=4: 5 cywilizacji 0.90, 6 cywilizacji 1.00): zgodny z danymi.

## 3. Kryteria końca K1 (dispatch, pkt 1–8)

| # | Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| 1 | Narzędzie: test p6 z #[ignore] w --release i szybki test kontrolny bez #[ignore], czerwieniący po zmianie danych | `cargo test --release ... p6_d4_civ_capacity::`: 4 ignored (d4_capacity_measure, ...), 2 passed (d4_capacity_control_cells bez ignore). Mutacja civs_placed w CSV: control FAILED, przywrócono | spełnione |
| 2 | Prawdziwy generator i rozmieszczenie klastrów portu, filtry sesji, liczone miasta postawione (nie żądane), raport z funkcjami i progami plik:linia | rs:43–60 importuje build_cluster_spawn_plan, build_cluster_start_plan, SESSION_MAP_GENERATOR_CURRENT, min_city_distance; rs:312–340 progi 4 i 5. Kolumny civs_placed i cs_placed liczą postawione. Filtr session_can_found (rs:317) to kopia reguły check_can_found, potwierdzona 3 próbkami sesji. Treść raportu 26 (plik:linia) nie czytana, potwierdzono istnienie | spełnione z zastrzeżeniem: filtr jest kopią, nie wywołaniem funkcji gry |
| 3 | Malenki i Mały: 7 udziałów × 2 typy, ≥20 seedów na komórkę; Standardowy ≥5; większe rozmiary próbnie albo NIE_ZMIERZONO z czasem mapy | Malenki i Mały: 28 komórek × 20 uruchomień (CSV: po 20 seedów). Ważne wyniki (n_seedow): 20 w 21 komórkach; w 7 komórkach 7–19 (Malenki kontynenty 60% = 16, 70% = 7, 80% = 10; Mały kontynenty 70% = 19, 80% = 17; Mały wyspy 60% = 19, 70% = 18), bo 34 mapy LIMIT_CZASU (120 s). Standardowy: 14 komórek po 5 seedów. Duży 153 s (zmierzony), Ogromny >1800 s (przerwany), Superogromny 929 s (zmierzony), liczby miast NIE_ZMIERZONO (mapy-czas-duze.csv) | częściowo: uruchomienia spełnione, ważne wyniki w 7 komórkach poniżej 20; oznaczone w tabeli zgodnie z dispatchem rundy 2 pkt 2 |
| 4 | Dwa pytania rozdzielone: (a) max cywilizacji przy 0 CS, min i dom. CS; (b) max CS na cywilizację przy min i dom. cywilizacji; żądania do maksimum puli epoki | agregat-pomiar.csv: poziom_k civ_min/civ_def/civ_max, poziom_c cs_min/cs_def/cs_max oraz wiersz 0 CS; k_req 2..8 (pula 8, test d4_capacity_wizard_levels_match_table asertuje pulę 8, rs:847), c_req 0..9 (sufit 9). Uzasadnienie wyboru epoki w raporcie nie czytane | spełnione |
| 5 | Dla komórki: liczba seedów, min, p10, mediana cywilizacji i CS; odsetek seedów zmieszczonych dla min/dom./max; osobno seedy bez klastra gracza | agregat-pomiar.csv (1512 komórek): n_seedow, civs_min/p10/med, cs_min/p10/med, cs_civ_min/p10/med, share_fits, n_brak_gracza, n_limit. TABELA-LIMITOW.md podaje odsetek zapasu i odsyła min/p10/med do CSV | spełnione (dane w CSV; tabela właściciela je odsyła) |
| 6 | Definicja „z zapasem” i wynikające limity, z co najmniej jednym wariantem ostrzejszym i łagodniejszym; propozycja, nie decyzja | TABELA-LIMITOW.md: zapas = co najmniej 90% seedów; ostrzejszy = 100%; łagodniejszy = co najmniej 50%; rekomendacja zapas; „do akceptacji właściciela, nie decyzja” | spełnione |
| 7 | Wskazanie, czego pomiar nie obejmuje przy nowej zasadzie (gracz wybiera miejsce pierwszy); pomiar, jeśli możliwy bez zmiany kodu gry | BuildClusterStartInput (src/domain/start_position.rs:136) nie ma pola pozycji startu gracza (seed, player_civ_id, second_human_*). found_first_city(position) (src/domain/playable/first_city.rs:92) ustawia stolicę, ale plan klastrów generatora jest stały. Pomiar wymagałby zmiany kodu gry, zgodnie z dispatchem rundy 6 | NIEMIERZALNE bez zmiany kodu gry (uzasadnienie w TABELA; treść raportu 14 nie czytana) |
| 8 | Dane CSV lub agregat z rozmiarem, typem, lądem, żądaniem, seedem; polecenie odtworzenia i czas; TABELA-LIMITOW.md krótka, po polsku, bez nazw funkcji | Surowe CSV: 22680 wierszy = 630 map × 36 kombinacji, kolumny size, typ, land, seed, k_label, k_req, c_label, c_req. Odtworzenie: agregat.py (bajt w bajt), test D4_* (rs:1–16), uruchom-mape.sh. Czasy: mapy-czas-generacji.csv, mapy-czas-duze.csv. TABELA: 0 nazw funkcji, po polsku | spełnione |

## 4. Dopiski rund 2 i 6

Runda 2:
- pkt 1 (generator CURRENT): wszystkie wiersze Malenkiego i Mały mają gen = 2; dane FAITHFUL nie są w katalogu danych. Porównania z rundy 2 (11 różnic w 1728 parach, zgodnie z TABELA) nie powtarzano. Standardowy pozostaje gen 1 (poza zakresem pkt 1). Spełnione (dane).
- pkt 2 (Mały kontynenty 20–80, 20 seedów, limit 120 s, LIMIT_CZASU): zgodne z CSV (1 i 3 mapy przerwane w 70% i 80%).
- pkt 3 (oznaczenie generatora komórek 60–80%): kolumna gen w danych i TABELA. Spełnione.
- pkt 4 (TABELA: najwyżej pół strony, po polsku, trzy warianty z rekomendacją; korekta zdania o cywilizacjach): podsumowanie zajmuje około 35 linii z tabelą 11 wierszy, tekst po polsku, trzy warianty i rekomendacja są, korekta jest (spadek przy 20–40% lądu). Długość na granicy pół strony (nie blokuje).
- pkt 5 (lista map ponad 60 s dla pozycji 15): z mapy-czas-generacji.csv wynika 98 map (57 OK, 34 LIMIT_CZASU, 7 BRAK_KLASTRA_GRACZA). Listy nie ma w TABELA. Obecności listy w raporcie 14 FC nie sprawdzał (katalog raportów poza procedurą). Porównanie z webem: nie sprawdzone.

Runda 6:
- pkt 1 (14-operator-r2.md:125): zob. zarzut 1. Spełnione.
- pkt 2 (komentarze, dokumentacja i komunikaty po angielsku w p6_d4_civ_capacity.rs i agregat.py, logika bez zmian, agregat bajt w bajt): zob. zarzut 2 i sekcja 2. Spełnione.
- pkt 3 (podsumowanie TABELA, linie 9–10, zgodne z pełnymi tabelami i CSV): zob. sekcja 2. Spełnione.

Bramki rundy 6: testy p6 bez ignore (2 passed), suite_guard (7 passed), agregat.py bajt w bajt (identyczne), cargo fmt --check (exit 0), clippy -D warnings (exit 0), git diff --check (exit 0). Spełnione.

## 5. Uwagi (nie wymagają poprawki przed integracją)

a. Standardowy: dane rundy 1 (gen 1) sprzed poprawki filtra miast (TABELA deklaruje, nie przeliczono). Kryterium 2 dla Standardowego spełnione tylko w wersji sprzed poprawki; Standardowy jest punktem odniesienia.
b. Siedem komórek Malenkiego i Mały ma 7–19 ważnych wyników z powodu limitu 120 s. Podniesienie limitu i ponowny pomiar to decyzja kierownika działu, nie wykonana w tym temacie.
c. Filtr miast w pomiarze jest kopią reguły z gry (rs:317). TABELA deklaruje 46 uruchomień zgodnych; FC sprawdził 3.
d. Regeneracja suites (c9a68de70) zmieniła przynależność plików testów do grup g04–g12, w tym plików innych tematów z wciągniętego wip (np. p6_m16_doc, p6_m06b1_boundary). Dopuszczone allowlistą, generate --check OK. Warto odnotować przy integracji, bo zmienia przydział testów do suite'ów.
e. Kryterium 7 niemierzalne bez zmiany kodu gry; uzasadnienie w raporcie 14 nie zostało sprawdzone przez FC.
f. Raporty 14, 26, 30, 32 nie były czytane poza cytowanym wierszem 14:125. Grep po znacznikach trafił też w wiersze 30 i 32 opisujące zmiany.

## 6. Werdykt

STATUS: PASS-WITH-NOTES. defenseNeeded=false: żaden zarzut nie wymaga kolejnej rundy, wszystkie trzy są naprawione i zmierzone. ODDAL: brak. Do decyzji człowieka (poza tym tematem): (1) czy podnieść limit 120 s i ponowić 34 mapy (komórki 7–19 seedów); (2) akceptacja wariantu zapas (90%) w TABELA-LIMITOW.md przed pozycją 28.

RUNDY: 6/6 (runda dodatkowa zgodą właściciela z 2026-12-24, ponad limit 5). Po tej rundzie nie ma kolejnych.
NASTĘPNY KROK: integracja przez orkiestratora (Medium) i push -fc przez kierownika działu; tabela do akceptacji właściciela; potem pozycja 28.
DEPLOY/PUSH: NIE WYKONANO.
