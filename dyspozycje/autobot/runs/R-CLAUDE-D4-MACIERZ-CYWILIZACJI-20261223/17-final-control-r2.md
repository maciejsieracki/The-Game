# R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223 — Final Control, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: w repo jest odtwarzalna tabela pomiarowa dla każdego rozmiaru mapy, udziału lądu i typu (kontynenty, wyspy), mówiąca, ile cywilizacji i miast-państw mieści się z zapasem; nadaje się na podstawę limitów kreatora (pozycja 28).
ZMIANY/COMMIT: FC nie zmieniał ani nie commitował kodu. Badany stan: bfc3b8e80bc918dd15fa5c48eeec7bc0d5bd7d95 (gałąź claude-wip/d4-macierz-cywilizacji), świeży worktree detached, usunięty po weryfikacji. Allowlista liczona względem a062e1f0c (wip zawarty w e7cf08619; diff względem b1681ae pokazuje też cały wip, więc nie jest miarodajny): 497 plików zmienionych, wszystkie w allowliście (p6_d4_civ_capacity.rs, p6_d4_civ_capacity_data/**, katalog runu). Poza allowlistą: 0. gra/: 0 zmian. `git diff --check` a062e1f0c..HEAD: rc 0; 02e6a119b..bfc3b8e80: rc 0.
TESTY: zob. tabelę K1 i „Ślad pomiarów FC” niżej. Wszystkie bramki zielone.
BLOKADY: nie ma blokad technicznych. Kryteria niemierzalne (start gracza, web, większe rozmiary) wymienione osobno w sekcji „Kryteria niemierzalne”.
RUNDY: 2/5
NASTĘPNY KROK: Obrona usuwa ustalenia 1–5 (tylko dokumenty w allowliście, bez zmian testu i kodu gry); potem FC runda 3 na zmienionych plikach. Wybór wariantu „z zapasem” pozostaje dla właściciela.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Odpowiedzi na zarzuty (rozstrzygnięcie per numer)

1. NAPRAW (spełnione). Zarzut przyjęty; wybrano wariant „para zmierzona”. TABELA-LIMITOW.md:23 podaje „najwyżej 4 cywilizacje przy najwyżej 4 miastach-państwach na cywilizację (4 × 4 = 90%)”. Sprawdzone w danych: agregat-pomiar.csv, Malenki/wyspy/40, k4 c4: n_fits 18 z 20, share 0,9. Zdanie zgodne z pomiarem.

2. NAPRAW (spełnione). Część dla właściciela to linie 1–31 TABELA-LIMITOW.md: 376 słów łącznie z tabelą (proza ok. 236 słów). Brak nazw funkcji w tej części (sprawdzone grepem). Ograniczenia i poprawka rundy 1 przeniesione do linii 110–117; linia 3 odsyła tam.

3. NAPRAW (spełnione). Komentarz modułu p6_d4_civ_capacity.rs:1–24 zgodny z kodem: `session_generated_map(&params, marker)` (l. 18–19, istnieje w playable_map_gen.rs:226), D4_MARKER (l. 9–10), D4_LIMIT_S (l. 10–11), D4_SEED_FROM (l. 5–6), kolumna gen (l. 12; odpowiedź podaje l. 13, to drobna pomyłka w odpowiedzi, nie w kodzie). Stara nazwa `session_generated_map_with_features` nie występuje w pliku testu; występuje tylko w 10-operator-r1.md i 14-operator-r2.md jako cytat historii.

4. NAPRAW (spełnione). Test d4_capacity_control_cells ma trzecią komórkę gen 1: `("Malenki", "malenki", "wyspy", 80_u32)` (l. 803). Test przechodzi. Test czerwieni się po zmianie danych (zob. punkt 3 „Zmiana danych” niżej). Zdanie w 14-operator-r2.md:24 mówi o trzech komórkach zgodnie z kodem.

5. NAPRAW (częściowo, do poprawy w ustaleniu 1–2). Lista „Skrajne wartości rundy 1” w 14-operator-r2.md:85 pomija Standardowy kontynenty 50% seed 5 = 1045,1 s (mapy-czas-generacji.csv, gen 1), większy niż 831,0 s i 804,1 s z listy. Wartości z listy zgodne z CSV: Malenki kontynenty 60% seed 19 = 1197,8 s; 80% seed 15 = 928,1 s; 60% seed 2 = 831,0 s; mediana FAITHFUL Malenkiego (120 map) = 4,63 s. Pytanie „obciążenie czy generator” pozostaje NIE USTALONO. Powtórka FC (zob. niżej): 536,2 s przy obciążeniu 4–5, pola wyniku identyczne z CSV. Trzy przebiegi tej samej mapy: 804,1 s (CSV), 439 s (odpowiedź, poza repo), 536,2 s (FC). To potwierdza zmienność między przebiegami, ale nie przyczynę. Zdanie „czas jest co najmniej częściowo zależny od obciążenia” jest hipotezą, nie wnioskiem.

6. NAPRAW (spełnione). Komentarz dowodu liczników zawężony do zakresu testu (p6_d4_civ_capacity.rs:722–727: Malenki, 30%, seedy 1–3, oba typy). Uzasadnienie z kodu zweryfikowane: pass_villages (generate.rs:1039, do 1092) przyjmuje `&MapGenState` (tylko odczyt); wywołanie generate.rs:835, pass_final_gates generate.rs:836 nie dostaje wiosek. Test uruchomiony ponownie: `d4_capacity_counts_do_not_change_map` ok, 6 par, 33,4 s.

---

## 2. Tabela K1 (kryteria końca z dispatchu i dopisków rund 1–2)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 Test z #[ignore] w release; szybki test kontrolny bez #[ignore], czerwieni się po zmianie danych | grep: d4_capacity_measure #[ignore] (l. 646–647), d4_capacity_control_cells bez #[ignore] (l. 783–784). `$BIN --exact d4_capacity_control_cells`: ok, 17,1 s. Mutacja: +1 w civs_placed (malenki-wyspy.csv, land 20, seed 1, k3 c3), ten sam test: FAILED, `rozjazd civs_placed w komorce Malenki,wyspy,20,1,k3,3,c3,3`, rc 101; przywrócono (git checkout), worktree czysty | spełnione |
| K1.2 Prawdziwy generator i rozmieszczanie klastrów portu z filtrami; liczone miasta zaakceptowane; raport podaje funkcje i progi plik:linia | Test używa session_generated_map (playable_map_gen.rs:226), build_cluster_spawn_plan (test l. 325; definicja cluster_compute.rs:1343), build_cluster_start_plan (test l. 398; start_position.rs:302). Funkcje z raportu: passes_min_capital_separation_gate cluster_layout.rs:516; min_city_distance start_position.rs:177; min_city_distance_start_city_state start_position.rs:187; passes_local_land_gate cluster_mass.rs:1181 — numery zgodne z kodem | spełnione |
| K1.3 Zakres: Malenki i Mały, 7 udziałów, oba typy, ≥20 seedów; Standardowy ≥5 seedów; większe: próba albo NIE_ZMIERZONO z czasem jednej mapy | agregat.py (przeliczony): Malenki i Mały n_seedow = 20 we wszystkich 28 komórkach, poza Mały kontynenty 70% (16 zmierzonych + 4 LIMIT_CZASU) i 80% (15 + 5); Standardowy 5 seedów w obu typach; Duży/Ogromny/Super Huge: NIE_ZMIERZONO z czasami z rundy 1 (10-operator-r1.md:12, 59–61: 102,5 s; >1200 s przerwany; 677,8 s) | spełnione; Mały kontynenty 70/80% niepełne, zadeklarowane |
| K1.4 Dwa pytania rozdzielone; żądania do puli epoki (8); epoka uzasadniona | combos_for (p6_d4_civ_capacity.rs:245–285): (a) k 2..=8 przy c ∈ {0, cs_min, cs_def}; (b) k ∈ {civ_min, civ_def} przy c 1..=9; (c) maksimum razem. Epoka kamień = domyślna epoka kreatora (default_start_epoch_id). d4_capacity_wizard_levels_match_table: ok | spełnione |
| K1.5 Dla każdej komórki: seedy, min, p10, mediana cywilizacji i miast-państw, odsetek seedów mieszczących wszystko (zapas/ostrzejszy/łagodniejszy), osobno seedy bez klastra gracza | agregat-pomiar.csv: przeliczony z 22 680 surowych wierszy przez agregat.py, 1512 komórek, plik identyczny bajt w bajt (cmp). Zawiera civs_min/p10/med, cs_min/p10/med, n_fits, share_fits, n_brak_gracza. TABELA-LIMITOW.md: pełne tabele (l. 36–106) zgodne z wygenerowanymi (diff: tylko nagłówek) — pokazują progi i seedy bez klastra; min/p10/mediana są w CSV, nie w tabelach dla właściciela | spełnione (w pliku danych), patrz uwaga N3 |
| K1.6 Definicja „z zapasem”, limity, co najmniej jeden wariant ostrzejszy i łagodniejszy; propozycja, nie decyzja | TABELA-LIMITOW.md:3, 5, 28: zapas ≥90%, ostrzejszy 100%, łagodniejszy ≥50%; „do akceptacji właściciela, nie decyzja” | spełnione |
| K1.7 Start gracza: wynik, albo dlaczego nie da się zmierzyć bez zmiany kodu gry | ComputeClustersOpts (cluster_compute.rs:116–126) nie ma pola startu; wybór startu gracza w player_pick (cluster_compute.rs:1454–1484). Uzasadnienie zweryfikowane w kodzie; brak pomiaru z powodem | spełnione (niemierzalne z powodem) |
| K1.8 Dane CSV lub agregat, polecenie odtworzenia i czas w raporcie | Pliki: p6_d4_civ_capacity_data/*.csv, agregat-pomiar.csv, mapy-czas-generacji.csv (630 wierszy). Polecenia: 14-operator-r2.md:127–132. Czasy map: w raporcie | spełnione |
| R2.1 Przełączenie na CURRENT; porównanie na próbie; re-pomiar ≤50% gdy różnice; usunięcie starych danych FAITHFUL | porownaj-generatory.py porownanie/*.csv: 1728 par, różnice w 11 parach w 4 komórkach (Malenki wyspy 30%: 6; Malenki wyspy 20%: 2; Mały kontynenty 40%: 1; Mały wyspy 30%: 2), pola cs_placed 9, cs_min_per_civ 8, fits 8, pend_kolizje 2 — zgodnie z raportem. Wiersze gen 1 w landach ≤50% w czterech plikach: 0 | spełnione |
| R2.2 Mały kontynenty 20–80%, 20 seedów, limit 120 s, LIMIT_CZASU, liczba zmierzonych i przerwanych | agg: n_limit 4 (70%) i 5 (80%); mapy-czas: 9 wierszy LIMIT_CZASU gen 2, dokładnie seedy z 14-operator-r2.md:66–67 | spełnione |
| R2.3 Komórki 60–80% z rundy 1 bez powtórki, oznaczone gen | gen 1: po 720 wierszy w Malenki kontynenty 60/70/80, Malenki wyspy 60/70/80, Mały wyspy 60/70/80; kolumna gen w tabelach | spełnione |
| R2.4 TABELA: część dla właściciela ≤ pół strony, 3 warianty z rekomendacją; korekta zdania rundy 1 | TABELA-LIMITOW.md:1–31: 376 słów z tabelą; warianty w l. 5, 28; korekta w l. 117 | spełnione |
| R2.5 Lista map >60 s (runda 2) osobno, wejście do pozycji 15 | Przeliczone z mapy-czas-generacji.csv: 35 map gen 2 (w tym 9 LIMIT), lista zgodna z 14-operator-r2.md:77–80 co do seedów i czasów. Gen 1: 89 map (zgodnie z raportem). Lista skrajnych gen 1 niepełna (ustalenie 1) | spełnione z ustaleniem 1 |
| Bramka: cargo test --release --locked --test p6_d4_civ_capacity | Build: 5 min 3 s, rc 0. Domyślny przebieg: 2 passed, 3 ignored, rc 0 | spełnione |
| Bramka: cargo fmt --check (civ-engine) | rc 0 | spełnione |
| Bramka: cargo clippy --locked --all-targets -- -D warnings | rc 0 (4 min 20 s) | spełnione |
| Bramka: git diff --check; allowlista; gra/ nietknięte | rc 0; 497 plików w allowliście, 0 poza nią; gra/ 0 zmian | spełnione |
| Bramka: czas jednej mapy każdego rozmiaru w release | Malenki–Mały: w CSV (mapy-czas-generacji.csv). Duży/Ogromny/Super Huge: z rundy 1 (10-operator-r1.md:12) | spełnione, czas Dużego i większych z rundy 1 |

---

## 3. Kryteria niemierzalne (osobno, z powodem)

- Web (czas generacji webowej): NIE_ZMIERZONO w raporcie. FC nie uruchamiał generatora z gra/ (poza zakresem, dispatch ograniczał pomiar do repo rust-port).
- Start gracza w wielu miejscach mapy (kryterium 7): niemierzalne bez zmiany kodu gry. Uzasadnienie zweryfikowane (ComputeClustersOpts nie przyjmuje startu).
- Duży, Ogromny, Super Huge: pełny pomiar NIE_ZMIERZONO; czasy jednej mapy z rundy 1, nie z rundy 2.
- Przyczyna zmienności czasu map gen 1 (obciążenie czy generator): NIE USTALONO. Wymaga pomiaru na nieobciążonej maszynie.

---

## 4. Ustalenia do naprawy (defenseNeeded = true)

1. 14-operator-r2.md:85 — lista „Skrajne wartości rundy 1” pomija Standardowy kontynenty 50% seed 5 = 1045,1 s (mapy-czas-generacji.csv). Dopisać tę pozycję albo zawęzić zdanie do Malenkiego (np. „Najdłuższe mapy Malenkiego gen 1”).
2. 14-operator-r2.md:85 i :87 — zdanie „Wniosek: czas jest co najmniej częściowo zależny od obciążenia” i „są zawyżone o nieznany czynnik” przedstawiają hipotezę jako ustalenie. Zmienić na: „zmienność między przebiegami (ta sama mapa: 804 s w CSV, 439 s i 536 s w powtórkach; obciążenie 4–5 przy 4 rdzeniach); przyczyna nieustalona”. Dopisać powtórkę FC: Malenki kontynenty 70% seed 9 gen 1 = 536,2 s, 36 wierszy, pola identyczne z CSV.
3. TABELA-LIMITOW.md:7 — zdanie „Cywilizacje przy 0 miast-państw: 8 (pula) wszędzie; kreator nie wymaga zmiany” jest prawdziwe dla Malenkiego i Małego, ale właściciel może je odczytać ogólnie. Zawęzić do Malenkiego i Małego i dopisać: Standardowy wyspy 20–40% przy 0 miast-państw: „brak” (5 z 5 seedów bez klastra gracza; agregat n_brak_gracza = 5, n_fits = 0).
4. TABELA-LIMITOW.md:115 — „W porównaniu na próbie różnice między generatorami są rzadkie (11 z 1728 par)” dotyczy wyłącznie udziałów 20–50%. Dopisać, że komórki 60–80% gen 1 nie były porównane z CURRENT, więc ich zgodność z generatorem CURRENT nie jest zmierzona.
5. 14-operator-r2.md:53 — zakres „pass_villages (generate.rs:1039–1057)” jest częścią funkcji (funkcja kończy się w linii 1092), a „generate.rs:835–837” to dwa wywołania w liniach 835–836. Poprawić zakresy.

---

## 5. Uwagi (nie blokują integracji)

- N1. Zmiana w czasie generacji po obciążeniu: zob. ustalenie 2. Obserwacja FC: trzy przebiegi tej samej mapy dają 439–804 s przy obciążeniu 4–5.
- N2. Mały kontynenty 70% i 80%: 4 i 5 map przerwanych limitem (najwolniejsze). Wynik 100% na zmierzonych seedach nie dowodzi zapasu (raport to mówi, TABELA-LIMITOW.md:113).
- N3. Kolumny min/p10/mediana są w agregat-pomiar.csv, a tabele dla właściciela pokazują progi. Kryterium K1.5 jest spełnione w pliku danych. Jeśli właściciel ma widzieć medianę w tabeli, to decyzja do podjęcia przy pozycji 28.
- N4. Kolumny „cywilizacje przy maks. miast-państw” (Malenki 5, Mały 6) są dolnymi ograniczeniami: brak punktów k4 c5 (Malenki) i k5 c6 (Mały). Raport to mówi (TABELA-LIMITOW.md:112). Dla Malenki wyspy 40% przy 5 miastach-państwach wartość „zapas = 3” jest więc ograniczeniem dolnym, nie pomiarem.
- N5. Odpowiedź na zarzut 3 podaje „kolumna gen: l. 13”. W pliku to l. 12. Bez wpływu na kod.

---

## 6. Ślad pomiarów FC (świeży worktree bfc3b8e80, usunięty)

- Agregat: `python3 -I agregat.py` na 22 680 surowych wierszach: agregat-pomiar.csv identyczny bajt w bajt; tabela pełna zgodna z TABELA-LIMITOW.md (l. 36–106).
- Tabela główna (l. 9–17) i propozycje (l. 22–26) sprawdzone na agregacie: 25 %, 75 %, 80 %, 60 %, 75 %, 95 %, 90 %; progi 2·3·3, 3·3·5, 3·3·5, 2·3·5, 4·4·6, 4·6·6, 4·6·6 — zgodne. Propozycje: Malenki kontynenty 20% 3×5 = 18/20; Malenki wyspy 40% 4×4 = 18/20; Malenki wyspy 30% 5×4 = 18/20; Malenki wyspy 20% 5×3 = 18/20; Mały wyspy 20% 6×5 = 18/20 — wszystkie 0,9.
- Test release: domyślny przebieg 2 passed / 3 ignored (16,1 s); control cells 1 passed (17,1 s); counts proof ok (33,4 s, 6 map porównanych).
- Odtworzenie losowe (losowanie ziarnem 20261223): Mały wyspy 20% (gen 2, seedy 3–4); Mały kontynenty 50% (gen 2, seedy 18–19); Mały kontynenty 40% (gen 2, seedy 4–5). 72 wiersze na komórkę, 216 łącznie, wszystkie pola wyniku zgodne z danymi.
- Odtworzenie czasu: Malenki kontynenty 70% seed 9 gen 1: 536,2 s; 36 wierszy, pola identyczne (0 rozbieżności).
- Mutacja danych: opisana w K1.1; worktree przywrócony, 0 zmian.
- Porównanie generatorów: 1728 par, 11 różnic (zgodnie z raportem).
- cargo fmt --check, cargo clippy -D warnings: rc 0.
- Nie czytano katalogu raportów Evaluatora i Obrony (zakaz z zadania).
- Worktree FC i katalog cargo target usunięte.

---

## Werdykt

PASS-WITH-NOTES. Wszystkie zarzuty 1–6 zostały uznane i poprawione zgodnie z odpowiedziami; zmierzone kryteria końca są spełnione. Pozostaje pięć drobnych ustaleń dokumentacyjnych (sekcja 4), z których 1 i 3 dotyczą treści podawanej właścicielowi. Defense ma je usunąć, potem FC runda 3 na zmienionych plikach. Nie ma zmian w kodzie i testach, które wymagałyby kolejnej rundy pomiaru.

DEPLOY/PUSH: NIE WYKONANO
