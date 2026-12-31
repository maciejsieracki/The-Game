STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Oceniany commit 5caf8750686bca6a19246b9886bc2fb8fd79194b. Diff względem bazy ad37b028e5 (git diff --name-status): dwa pliki, oba w katalogu runu (A 00-dispatch.md, A 10-operator-r1.md), razem +53 linie. Zero zmian w rust-port/, w tym w rust-port/engine/Cargo.toml i tests/. Zakres = allowlista (katalog runu). git diff --check: exit 0. Kandydat Cargo.toml (cargo-profile-r0.patch, [profile.test.package.civ-engine] opt-level = 3) jest poza commitem, zgodnie z raportem.
TESTY:
- Weryfikacja w świeżym worktree evaluatora na 5caf875068 (usunięty po weryfikacji):
  - git diff --check ad37b028e5 HEAD: exit 0.
  - cargo +1.100.1 fmt --all -- --check (w rust-port/engine): exit 0. Uwaga: domyślny stable rustfmt 1.9.0 zgłasza różnice, więc wymagany jest pin 1.100.1 z dispatchu.
  - python3 rust-port/engine/tests/suites/generate.py --check: OK, exit 0.
  - cargo test --locked --test suite_guard: 36 passed, 0 failed (zgodne z raportem).
  - cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0 (brak ostrzeżeń). Operator nie uruchomił clippy, patrz BLOKADY pkt 2.
  - cargo test --locked --test suite_g01 p6_d4: 10 passed, 0 failed, 2.81 s (sanity, nie pomiar).
  - Nie wykonano pełnego pomiaru czasów PRZED/PO (suite_slow ok. 3 min x3 plus g06/g01). Pomiar weryfikowałem na surowych logach operatora (zbiorcze „finished in” zgodne z raportem: slow 174,71/169,01/164,84 s PRZED i 159,84/159,53/170,06 s PO; g06 25,93/22,95/23,16 PRZED i 22,12/21,00/22,51 PO; g01 6,02/4,67/5,20 PRZED i 5,48/4,72/5,29 PO). Surowe logi nie zawierają czasu CPU (user), więc kolumna user z raportu nie ma źródła w zapisanych plikach.
- Lista testów złotych map w CI (suite_g01 p6_d4_golden_maps, suite_g06 p6_d4_golden_maps_108x74, suite_slow p6_d4_golden_maps_168x120): 16 przypadków, zgodnie z zakresem raportu.
BLOKADY:
1. K1 niespełnione literalnie: kryterium wymaga „listy testów złotych map z czasami przed”. Raport podaje czasy tylko zbiorcze dla trzech binarek (suite_g01/g06/slow), bez czasu per przypadek. Raport twierdzi, że libtest nie wypisuje czasu pojedynczego testu, ale nie pokazuje próby (np. uruchomienie każdego z 16 przypadków osobnym filtrem z `--exact` i pomiarem wall/user).
2. K3 niespełnione: kryterium wymaga clippy. Raport pisze „clippy nie uruchomiony: brak zmian w kodzie”, a kryteria tego nie zwalniają. Ewaluator uruchomił clippy i przeszło, więc to braki dokumentacyjne, nie defekt kodu, ale bramka nie została wykonana przez operatora.
3. Nieudowodnione zawężenie: raport kończy „dalsze skracanie wymagałoby zmiany kodu testów lub mapgen (poza allowlistą)” oraz „żadną zmianą w allowliście”. Zmierzono jeden kandydat (civ-engine opt-level=3 w profilu test). Nie zmierzono innych opcji dozwolonych przez allowlistę (np. [profile.test] / [profile.test.package."*"] z codegen-units, lto lub inną wartością opt-level dla zależności, czyli wpływ profilu na kompilację mapgen). Wniosek „nie da się” jest więc za mocny względem dowodów; poprawny jest wniosek „jeden kandydat nie dał mierzalnego skrócenia”.
4. Pochodzenie pomiaru PRZED nie jest udokumentowane: build-pre.log (14:46) i build-pre2.log (14:52) mają „Finished in 1.96s/0.02s” bez kompilacji civ-engine, czyli binarki PRZED pochodzą z wcześniejszego builda. Raport mówi, że na starcie rundy worktree miał niezacommitowaną zmianę Cargo.toml z przerwanej próby. Nie jest zapisane, z jakim stanem Cargo.toml te binarki zbudowano. Hash artefaktu PRZED (suite_slow-5acfb28286cbd904) różni się od PO (suite_slow-7fae8cb1095df04e), ale to nie dowodzi, że PRZED był na czystym ad37b028e5.
5. Pochodzenie zakresu listy: raport pomija p6_d4_gen_progress (tests/p6_d4_gen_progress.rs, „progress vectors cover the golden maps”). Nie wiadomo, czy to „złote mapy” w sensie poz. 156; raport powinien to jawnie rozstrzygnąć (wykluczyć z uzasadnieniem albo zmierzyć).
RUNDY: 1/10
NASTĘPNY KROK: Operator r2 (ten sam ID, ta sama gałąź claude-wip/d5-zlote) ma: (1) dodać per-przypadek czasy PRZED dla 16 testów (osobne uruchomienia z filtrem --exact, wall i user) albo opisać konkretną próbę, która się nie udała; (2) uruchomić clippy (pin 1.100.1, -D warnings, --all-targets) i wpisać wynik do TESTY; (3) zapisać, z jakim stanem Cargo.toml zbudowano binarki PRZED, a najlepiej odtworzyć PRZED na czystym ad37b028e5 w świeżym worktree; (4) zmierzyć albo wykluczyć pozostałe opcje profilu w allowliście i przeformułować BLOKADY zgodnie z dowodami; (5) rozstrzygnąć zakres p6_d4_gen_progress; (6) zapisać user-time w surowych logach. Następnie Evaluator r2 i Final Control, ten sam ID.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (dla Obrony):
1. 10-operator-r1.md, sekcja TESTY, K1: brak czasów per przypadek dla 16 testów złotych map (tylko sumy binarek). Oczekiwana poprawka: lista 16 przypadków z czasami PRZED (wall/user) albo udokumentowana, nieudana próba per-przypadek.
2. 10-operator-r1.md, sekcja TESTY, K3: clippy nie uruchomiony. Oczekiwana poprawka: uruchomić `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` w worktree i wpisać wynik (lokalnie ewaluator: exit 0).
3. 10-operator-r1.md, sekcja BLOKADY, pkt 1 (zdanie „żadną zmianą w allowliście”): wniosek nie jest poparty pomiarem jednego kandydata. Oczekiwana poprawka: zmierzyć dodatkowe warianty profilu w Cargo.toml (w allowliście) albo zawęzić zdanie do zmierzonego kandydata.
4. 10-operator-r1.md, sekcja TESTY, PRZED: brak dowodu stanu Cargo.toml w chwili budowy binarek PRZED (build-pre.log bez kompilacji). Oczekiwana poprawka: wpisać provenans albo odtworzyć PRZED na czystym ad37b028e5.
5. 10-operator-r1.md, sekcja TESTY, zakres: brak rozstrzygnięcia dla tests/p6_d4_gen_progress.rs. Oczekiwana poprawka: wpis z uzasadnieniem (wykluczenie albo pomiar).
6. Surowe logi (scratchpad zlote-work/out-*.txt, post-*.txt) nie zawierają user-time, a raport podaje kolumnę user. Oczekiwana poprawka: zapisać wyjście `time` obok logów albo usunąć kolumnę user z raportu.
