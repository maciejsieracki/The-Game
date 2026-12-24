# R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223 — Evaluator, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; kod gry nietknięty)
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: w repo jest odtwarzalna tabela pomiarowa limitów kreatora dla Malenkiego i Małego (Standardowy jako punkt odniesienia), z definicją „z zapasem" i propozycjami do akceptacji właściciela. Ocena: cel spełniony. Dane odtwarzają się, agregaty są zgodne z surowymi wierszami. Do poprawy są opisy, jedna propozycja i kilka twierdzeń w raporcie.

Oceniany commit: 02e6a119b (gałąź claude-wip/d4-macierz-cywilizacji). Świeży worktree eval-ERZ-CYWILIZACJI-20261223-r2 został usunięty po ocenie, a katalog cargo target też.

ZMIANY/COMMIT:
- Zakres rundy 2 (2a07e373e..02e6a119b) i całość względem e7cf08619 (baza rundy 1 po scaleniu wip a062e1f0c): wszystkie zmienione pliki są w allowliście (rust-port/engine/tests/p6_d4_civ_capacity.rs, rust-port/engine/tests/p6_d4_civ_capacity_data/**, katalog runu). Poza allowlistą: 0 plików.
- Dla FC: diff względem bazy z dispatchu (b1681ae5) nie jest allowlistą, bo gałąź zawiera już scalone wip a062e1f0c oraz runy innych tematów (D3, D4-GENOPTS, D5). Zakres tego tematu należy liczyć od e7cf08619.
- git diff --check (2a07e373e..02e6a119b oraz e7cf08619..02e6a119b): OK.
- Ocena nie zmieniła kodu i niczego nie skomitowała. Raport zapisany jako nieskomitowany plik w worktree tematu.

TESTY (co sprawdzono, wynik):
1. Dane: sześć plików CSV. Malenki i Mały: 5040 wierszy na plik (7 udziałów x 20 seedów x 36 kombinacji). Standardowy: 1260 (7 x 5 x 36). Brak zduplikowanych kluczy, wszystkie seedy pełne. Mały kontynenty: 324 wiersze LIMIT_CZASU, czyli 9 seedów (70%: seedy 4, 6, 10, 15; 80%: seedy 3, 4, 6, 9, 19), zgodnie z raportem.
2. Agregaty: niezależny przelicznik z surowych CSV (osobny skrypt, nie agregat.py) dał 1512 komórek bez rozbieżności z agregat-pomiar.csv (n_seedow, min/p10/mediana cywilizacji i miast-państw, share_fits, gen). Ponowne uruchomienie agregat.py dało plik agregatu bajt w bajt taki sam. Tabele „Pełne tabele" w TABELA-LIMITOW.md są identyczne z wygenerowanymi, komórka po komórce.
3. Liczby w części dla właściciela (TABELA-LIMITOW.md, linie 1–44) przeliczone z agregatu: siedem wierszy tabeli maksimum, zestawienie „pozostałe komórki", zdanie o 8 cywilizacjach przy 0 miast-państw (wszystkie komórki 100%), zdanie o miastach-państwach przy minimalnej i domyślnej liczbie cywilizacji w zapasie (wszystkie komórki). Zgodne, z wyjątkiem ustalenia 1.
4. Porównanie generatorów (porownaj-generatory.py na porownanie/): 1728 par, 11 różnic w 4 komórkach (Malenki wyspy 30%: 6; Malenki wyspy 20%: 2; Mały wyspy 30%: 2; Mały kontynenty 40%: 1). Pola cs_placed, cs_min_per_civ, fits, pend_kolizje. Zgodne z raportem, więc przemierzenie komórek do 50% jest uzasadnione.
5. Dane rundy 1 dla 60–80%: pola wyniku są identyczne z e7cf08619. Zmienia się tylko kolumna gen. Dla komórek do 50% klucze są te same, a wartości zostały nadpisane pomiarem CURRENT (stare w historii e7cf08619).
6. Lista map powyżej 60 s: 35 map gen 2 (9 z LIMIT_CZASU), zgodna z raportem. Kolumna gen_ms w mapy-czas-generacji.csv zgodna z gen_ms w surowych CSV (560 wierszy, 0 rozbieżności).
7. Test kontrolny d4_capacity_control_cells (bez #[ignore], release): ok, 5,4 s.
8. Test dowodowy d4_capacity_counts_do_not_change_map (#[ignore], release): ok, 22,5 s (Malenki 30%, seedy 1–3, oba typy).
9. Reprodukcja losowych komórek w świeżym worktree (release, D4_MARKER jak w danych):
   - Malenki wyspy 40%, seed 7, gen 2 (CURRENT): 36/36 wierszy zgodnych w polach wyniku.
   - Mały wyspy 30%, seed 13, gen 2 (CURRENT): 36/36 zgodnych.
   - Malenki kontynenty 70%, seed 9, gen 1 (FAITHFUL): 36/36 zgodnych. Czas 439 s, w CSV zapisano 804 s (patrz ustalenie 5).
10. cargo fmt --check (rust-port/engine): rc 0. cargo clippy nie był powtarzany przez Evaluatora (operator podaje exit 0). NIE_ZMIERZONO w tej rundzie.
11. Kod: liczniki cywilizacji i miast-państw wpływają wyłącznie na pass_villages (generate.rs:1039–1057). Wioski nie wracają do kafelków mapy (generate.rs:835–837), a pass_final_gates nie dostaje wiosek. Pomiar używa session_generated_map (playable_map_gen.rs:226), czyli tej samej ścieżki co start nowej gry (first_city.rs:110; plan.map_generator = CURRENT w playable.rs:930 i 986).

BLOKADY: brak blokad technicznych. Ustalenia 1–4 wymagają poprawki przez Obronę przed Final Control. Ustalenia 5–6 to uwagi.

FINDINGS (ponumerowane):
1. TABELA-LIMITOW.md:27 — propozycja „Malenki wyspy 40%: najwyżej 4 cywilizacje" nie podaje liczby miast-państw. W pomiarze k=4 jest zmierzone tylko przy c=3 i c=4 (agregat-pomiar.csv, Malenki wyspy 40%), a brak jest punktu k=4, c=5, czyli maksimum kreatora. Oczekiwana poprawka: zmierzyć k=4, c=5 dla tej komórki i zaktualizować zdanie, albo podać parę (cywilizacje x miasta-państwa) zgodną z zmierzonymi punktami. Pozostałe propozycje (Malenki kontynenty 20%, Malenki wyspy 30% i 20%, Mały wyspy 20%) są zgodne z agregatem.
2. TABELA-LIMITOW.md:1–44 — część dla właściciela ma ok. 590 słów wraz z tabelą, a dispatch wymaga „najwyżej pół strony". Oczekiwana poprawka: skrócić, np. przenieść ograniczenia i poprawkę rundy 1 niżej, a przy tabeli zostawić definicje, tabelę i rekomendację.
3. rust-port/engine/tests/p6_d4_civ_capacity.rs:13 (oraz nagłówek linii 4–8) — dokumentacja wymienia nieistniejące już `session_generated_map_with_features` i „gałąź wiernego generatora". Kod używa `session_generated_map(&params, marker)` z domyślnym markerem CURRENT. Nagłówek nie opisuje D4_MARKER, D4_LIMIT_S, D4_SEED_FROM ani kolumny gen. Oczekiwana poprawka: zaktualizować komentarz modułu.
4. 14-operator-r2.md (sekcja „Zmiany w narzędziu", punkt o d4_capacity_control_cells) — zdanie „Test przechodzi na danych rundy 1 (dowód, że harness odtwarza FAITHFUL)" nie ma pokrycia w kodzie. Test (p6_d4_civ_capacity.rs:791–793) ma dwie komórki, obie gen 2 (Malenki kontynenty 30%, Malenki wyspy 20%), a żadna komórka FAITHFUL nie jest sprawdzana. Oczekiwana poprawka: dodać do listy komórkę gen 1 o krótkim czasie generacji albo skorygować zdanie w raporcie.
5. mapy-czas-generacji.csv (wiersze gen 1) i 14-operator-r2.md („Mapy powyżej 60 s") — dane rundy 1 zawierają wartości skrajne: Malenki kontynenty 60%, seed 19: 1197,8 s; 80%, seed 15: 928,1 s; 60%, seed 2: 831,0 s. Mediana FAITHFUL dla Malenkiego to 4,6 s. Raport tych wartości nie wymienia i nie wyjaśnia. Mój przebieg Malenki kontynenty 70%, seed 9, gen 1 dał identyczny wynik, ale czas 439 s zamiast 804 s, więc część czasu jest zależna od obciążenia, a część wygląda na właściwość mapy. Oczekiwana poprawka: wymienić te mapy w liście dla pozycji 15 i napisać, czy czas wynika z obciążenia, czy z generatora FAITHFUL. Uwaga, nie blokuje.
6. p6_d4_civ_capacity.rs:722–754 (test dowodowy) — sprawdza tylko Malenki 30%, seedy 1–3. Raport (14-operator-r2.md, „Dowód niezależności mapy od liczników") uogólnia wynik na wszystkie rozmiary i udziały. Kod (generate.rs:1039–1057 oraz 835–837) potwierdza zasadę, więc wystarczy zawęzić zdanie do zakresu dowodu albo dodać Mały do testu. Uwaga, nie blokuje.

RUNDY: 2/5 (ta ocena). Ustalenia 1–4 do poprawy przez Obronę, 5–6 do uwagi.
NASTĘPNY KROK: Obrona: poprawki 1–4 na gałęzi claude-wip/d4-macierz-cywilizacji (ustalenia 5–6 do decyzji Obrony). Następnie Final Control. Wybór wariantu zapasu pozostaje decyzją właściciela i nie blokuje tematu.
DEPLOY/PUSH: NIE WYKONANO
