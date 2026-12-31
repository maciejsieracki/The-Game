STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Stan 8a326c5c3dd9ed485319183871565a04232d97b8 (gałąź claude-wip/d5-zlote). Merge-base z ad37b028e5 = ad37b028e5 (baza). Zakres ad37b028e5..HEAD: 11 plików, wszystkie w katalogu runu (00-dispatch, 10/10c/12/14/16/16c/16d/16e/18/20). Zero zmian w rust-port/ (w tym Cargo.toml i tests/), gra/ i WERSJE.md. Zakres = allowlista (katalog runu). Brak commita tej rundy poza dokumentacją. Raport FC zapisany jako plik nieśledzony, nie commitowany.
TESTY:
- git diff --check ad37b028e5..HEAD: exit 0.
- Świeży worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc-5-ZLOTE-MAPY-CI-20261231-r3 (detached, 8a326c5c3d), usunięty na końcu.
- Dane FC: /tmp/claude-0/s/978716030049/scratchpad/fc5r3/fc-pomiar-r3.tsv, log: /tmp/claude-0/s/978716030049/scratchpad/fc5r3/run-measure.log, bramki: /tmp/claude-0/s/978716030049/scratchpad/fc5r3/gates.log.

Tabela kryteriów końca (dispatch K1-K3 oraz cel z GOAL; brak dopisków rund poza nimi):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista testów złotych map z czasami PRZED | (a) Ponowny pomiar FC na 8a326c5c3d: `cargo +1.100.1 test --locked --no-run` (rc 0, build 3m54s), następnie każdy test z listy `--exact --test-threads=1` (5 binarek: suite_g11 12, suite_g04 9, p6_d4_biome_stats 17, p6_d4_deposit_stats 5, p6_d4_relief_seeds 24). Wynik: 67/67 rc=0, passed=True; nazwy identyczne z 16e-pomiar-mapgen-r3.tsv (diff pusty). (b) Czasy PRZED: 16e (67 testów, wall 377,28 / user 370,06 s) zgodne arytmetycznie z wierszami TSV (wall sumuje się do 377,29, różnica zaokrąglenia). Tabela czasów 16c (35 testów rundy 2) i 16d (3 testy start-city) zweryfikowana awk. (c) Zakres: patrz uwagi do zarzutu 1 — lista NIE obejmuje `parity_suite::map_generator_golden_vector_matches_the_public_wire_contract`. | NIESPEŁNIONE: lista z czasami jest kompletna tylko dla zbioru wybranego przez Operatora; zbiór wykluczeń zawiera fałszywą tezę (zarzut 1). |
| K2: po zmianie ta sama liczba przypadków i asercji; mutacja oczekiwanej wartości czerwieni | Brak zmiany kodu testów, asercji i Cargo.toml (diff rust-port pusty). Mutacja nie wykonana (nie było czego porównywać). Klauzula awaryjna dispatchu („Jeśli nie da się skrócić bez osłabienia: raport z liczbami”) była uruchomiona przez Operatora i jest wypełniona liczbami (16c: kandydat -7,1 % user dla 15 przypadków). | NIESPEŁNIONE w literze (brak zmiany, brak mutacji); pokryte klauzulą awaryjną dispatchu. Ocena: nie blokuje, o ile obrona nie zmieni zakresu. |
| K3a: clippy | `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` rc=0 | SPEŁNIONE |
| K3b: suite_guard | `cargo +1.100.1 test --locked --test suite_guard` → 36 passed, 0 failed | SPEŁNIONE |
| K3c: fmt 1.100.1 | `cargo +1.100.1 fmt --all -- --check` rc=0 | SPEŁNIONE |
| K3d: git diff --check | `git diff --check ad37b028e5 HEAD` rc=0 | SPEŁNIONE |
| K3e (dopisek bramek): generate.py | `python3 -I tests/suites/generate.py --check` → „OK: grupy i Cargo.toml zgodne z generatorem”, rc=0 | SPEŁNIONE |
| GOAL: pomiar PO (wall i CPU user) | Brak zmiany do zmierzenia po stronie drzewa. Kandydat PO zmierzony w 16c (wiersze `cand`): user -7,1 % (15 przypadków map), -7,2 % (34–35 testów). | NIEMIERZALNE w tej rundzie dla drzewa (brak zmiany) — pokryte klauzulą awaryjną; wynik kandydata nierozstrzygnięty (patrz zarzut 4). |

Kryteria niemierzalne osobno: pomiar PO dla drzewa po zmianie (brak zmiany kodu, nic do zmierzenia). Rozrzut między przebiegami nie jest zmierzony w tej rundzie ani w poprzednich (potwierdzone przez dane: patrz uwaga poniżej).

Uwaga pomiarowa FC (nie dotyczy poprawności, dotyczy rozrzutu): ponowny pomiar FC wykonano w innym obciążeniu rdzeni niż 16e. relief_seeds: 376,16 s (suma harness „finished in”) wobec 269,42 s wall w 16e (+40 %). Suma harness dla 67 testów: 489,79 s wobec 377,28 s. Różnica między sesjami jest większa niż zysk kandydata (-7 %), co potwierdza, że rozrzut pomiaru jest duży i niezmierzony w sposób powtarzalny. Nie jest to dowód skrócenia ani wady kodu.

Weryfikacja tez zarzutów (punkt po punkcie, na faktycznym stanie):
- Mapowanie CI potwierdzone: rust-engine.yml:101 i :234 `cargo test --locked --all-targets --no-fail-fast`; :109 i :242 `cargo test --locked --test suite_slow --test p6_d4_relief_seeds`; :95 i :228 `cargo test --locked --test parity_suite`. Cargo.toml: p6_d4_biome_stats (81-82) i p6_d4_deposit_stats (85-86) bez `test = false`; p6_d4_relief_seeds (90-92) z `test = false`; suite_slow (241-242) z `test = false`. Suite membership: g11 -> map_generator.rs, mapgen_gen_opts.rs; g04 -> playable_mapgen_d1b.rs; g05 -> p6_d4_gen_progress.rs; slow -> p6_d4_start_city_names.rs (tests/suites/*.rs).
- Liczby testów potwierdzone przez `--list`: 12, 9, 17, 5, 24 (suma 67). Uwaga: `grep -c '#\[test\]'` daje 2 dla biome_stats i 5 dla relief_seeds (testy generowane makrem), więc liczby 17 i 24 są poprawne tylko po `--list`.
- Sumy 16c/16e zweryfikowane awk (wiersz g01 base 5 przypadków: 5,311 s wall / 4,929 s user; cand 4,588 / 4,571; razem 15 przypadków base 189,38 / 182,42, cand 170,74 / 169,48, -7,1 % user; 34 testy -7,2 %; V2–V5 i user/wall dla 10 przypadków zgodne z tekstem, różnice ≤0,01 s).
- Golden: `grep -li golden tests/*.rs` = 15 plików. Zakres 10 plików (map_generator, mapgen_gen_opts, playable_mapgen_d1b, p6_d4_biome_stats, p6_d4_deposit_stats, p6_d4_relief_seeds, p6_d4_gen_progress, p6_d4_golden_maps, _108x74, _168x120) jest zmierzony lub przypisany. Pięć wykluczonych: p4_1h_move_model, p4_1h_move_q6, p4_1j_planned_march_state, parity_suite, view_overlays_siege_wonder_save. Teza „golden tylko dla stanu zapisu/ruchu” jest FAŁSZYWA dla parity_suite.rs (patrz zarzut 1). Pozostałe cztery: 0 trafień generatora w grep `generate(|generate_map|mapgen|MapGenerator|map_gen|generate_world|generator::`, teza prawdziwa.

ZARZUTY (rozstrzygnięcie):

1. NAPRAW (do wykonania przez Obronę; zarzut uznany, odpowiedź Obrony błędna co do parity_suite).
   Odpowiedź „PRZYJMUJĘ” była tylko częściowo prawdziwa. Zmierzono 67 testów i mapowanie CI jest poprawne. Ale wykluczenie parity_suite.rs jest fałszywe: tests/parity_suite.rs:66-67 to `fn map_generator_golden_vector_matches_the_public_wire_contract()`, który wywołuje `generate_map(12, 10, 42, WorldType::Continents)` i asertuje wymiary, seed i liczbę kafelków (120), a linia 89 generuje tę samą mapę ponownie i porównuje wektor. Jest to test złotej mapy według definicji samego Operatora („generuje mapę generatora albo porównuje jej wektory”). Teza w 18-operator-r3.md (sekcja K1) i w 20-obrona-r3.md („bez generacji mapy i bez hashy mapy”) jest zatem fałszywa. Wymagana poprawka: zmierzyć ten test PRZED (`cargo test --locked --test parity_suite -- --exact map_generator_golden_vector_matches_the_public_wire_contract`) i dopisać go do K1 z pomiarem, albo przeformułować wykluczenie z prawdziwym uzasadnieniem. Parity_suite jest też w CI (rust-engine.yml:95, :228), więc to nie jest test pomijany.
   Dodatkowo: definicja zakresu w K1 („każdy test silnika, który generuje mapę generatora”) jest literalnie szersza niż zmierzony zbiór. Grep wywołań generatora trafia w 129 plików tests/*.rs (m.in. p6_m* i p6_d4_*), a wykluczenia opierają się wyłącznie na grep „golden”. Obrona musi zawęzić definicję precyzyjnie (np. „test porównujący wynik generatora z zapisanym wektorem, plikiem golden lub stałą hashu”), wylistować klasyfikację komendą (np. grep na include_str/golden/vektory/stałe hashy w plikach z wywołaniem generatora) i uzasadnić każde wykluczenie plik po pliku, a nie tylko grep „golden”. Bez tego K1 nie jest zamknięte.

2. NAPRAW — zrealizowane. 16-obrona-r2.md, sekcja ZMIANY/COMMIT: „110 wierszy danych + nagłówek, czyli 111 linii”. Dowód: `wc -l 16c-pomiar-r2.tsv` = 111. Zarzut uznany i poprawka wykonana. Brak dalszych uwag.

3. NAPRAW — zrealizowane. 16-obrona-r2.md, tabela sum: wiersz g01 podaje „5 przypadków 76x52; kontrola 0,004 s base / 0,003 s cand poza sumą”. Dowód: 0,960+0,897+1,836+0,653+0,965 = 5,311 s (base wall); kontrola base 0,004 s, cand 0,003 s (16c). Suma 322,43 obejmuje 34 testy (15 przypadków + 19 gen_progress), kontrola poza sumą. Zarzut i korekta faktu zgodne z danymi.

4. NAPRAW — zrealizowane w 18-operator-r3.md, BLOKADY 1 (usunięte „tego samego rzędu co rozrzut”; wynik nierozstrzygnięty; jeden przebieg na wariant; rozrzut niezmierzony). Zarzut uznany. Nit (nie blokuje): liczby V2/V3 są w tekście „ok. 25-30 %”, a dane dają user V2 +27,8 %, V3 +23,9 %, wall V2 +26,6 %, V3 +26,5 % względem bazy; zalecane „ok. 24-28 %”. Uwaga historyczna: 16-obrona-r2.md (BLOKADY 1 oraz akapit „PO user”) nadal zawiera „tego samego rzędu co rozrzut”; to zapis rundy 2 i nie jest objęte zarzutem 4, ale ta sama teza jest tam nieprawdziwa jako wniosek — dopisać adnotację.

Nity (nie blokują, poprawić przy okazji): 16e TSV suma wall 377,29 vs tekst 377,28 (zaokrąglenie); 18-operator-r3 podaje „105 testów PRZED” — po dopisaniu parity_suite liczba zmieni się.

DECYZJA CZŁOWIEKA: nie wymagana. Wszystkie punkty są rozstrzygalne przez pomiar i poprawkę dokumentu (K1 zakres), nie przez decyzję właściciela. Próg testów i zakres poz. 156 nie są zmieniane przez tę rundę.

BLOKADY:
1. K1 niespełnione: zakres zawiera fałszywe wykluczenie (parity_suite.rs:66-67, 89) i zbyt szeroką definicję bez klasyfikacji (zarzut 1).
2. Cel skrócenia nie osiągnięty; kandydat nierozstrzygnięty (-7,1 % user, jeden przebieg na wariant, rozrzut niezmierzony; pomiar FC pokazuje rozrzut między sesjami rzędu +40 % dla relief_seeds). Zgodne z klauzulą awaryjną dispatchu, nie blokuje samego raportu.
3. Brak pomiaru PO dla drzewa (brak zmiany kodu) — nie do zmierzenia w tej rundzie, pokryte klauzulą awaryjną.

RUNDY: 3/10 (ten sam ID i gałąź claude-wip/d5-zlote; FC r3 wynik FAIL; kolejna runda Obrony wymagana)
NASTĘPNY KROK: Obrona r4 (Operator/Obrona): (1) zmierzyć parity_suite::map_generator_golden_vector_matches_the_public_wire_contract PRZED i dopisać do K1, (2) zawęzić definicję „testy złotych map” i wylistować klasyfikację komendą z uzasadnieniem każdego wykluczenia, (3) nity: 18-operator-r3 „25-30 %” → „ok. 24-28 %”, adnotacja w 16-obrona-r2 BLOKADY 1 i akapicie PO-user, liczba 105 po korekcie. Następnie Evaluator r4 i Final Control r4.
DEPLOY/PUSH: NIE WYKONANO
