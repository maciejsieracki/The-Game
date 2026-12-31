STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user).
ZMIANY/COMMIT: Brak zmian w kodzie silnika ani w allowliście testów. Kandydat zmiany (rust-port/engine/Cargo.toml: [profile.test.package.civ-engine] opt-level = 3) zmierzony i ODRZUCONY, bo nie daje mierzalnego skrócenia; patch zachowany poza repo: /tmp/claude-0/s/978716030049/scratchpad/zlote-work/cargo-profile-r0.patch. Plik Cargo.toml jest w HEAD (git diff --quiet HEAD -- rust-port/engine/Cargo.toml: zgodne). Pliki w commicie tej rundy: 10-operator-r1.md, 10c-pomiar-przypadki-PRZED-r2.txt, 12-obrona-r1.md.
TESTY:
- Stan wyjściowy: commit 69b701a2e5 (00-dispatch.md) oraz niezacommitowana zmiana Cargo.toml z poprzedniej, przerwanej próby (odrzucona, przywrócona do HEAD).
- Provenans PRZED (Obrona r1, pkt 4): binarki PRZED zbudowano ponownie w tej rundzie z drzewa, w którym rust-port/ jest identyczny z ad37b028e5 (git diff --stat ad37b028e5 HEAD -- rust-port: pusty) i Cargo.toml == HEAD. Log budowy: /tmp/claude-0/s/978716030049/scratchpad/zlote-work/build-pre-r2.log (Finished test profile in 3m 37s; Executable tests/suites/g01.rs, g06.rs, slow.rs). Wcześniejsze build-pre.log i build-pre2.log (Finished in 1.96s / 0.02s) nie są dowodem stanu Cargo.toml i nie są podstawą pomiaru PRZED.
- K1, czasy PRZED per przypadek (baza ad37b028e5, Cargo.toml == HEAD, --exact, --test-threads=1, jeden przebieg na przypadek, wall s / user s / sys s). Pełna tabela surowa: dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/10c-pomiar-przypadki-PRZED-r2.txt; logi: zlote-work/case-pre-r2-*.log.
  - p6_d4_golden_maps_168x120 (suite_slow, 5 przypadków):
    - seed_17: 71,80 / 65,17 / 0,09
    - seed_314159: 9,46 / 8,98 / 0,02
    - seed_4711: 10,06 / 9,60 / 0,02
    - seed_765432: 62,47 / 61,24 / 0,04
    - seed_86420: 25,40 / 25,06 / 0,01
    - suma wall 179,19 s, suma user 170,05 s
  - p6_d4_golden_maps_108x74 (suite_g06, 5 przypadków):
    - seed_17: 2,42 / 2,41 / 0,02
    - seed_314159: 3,17 / 3,16 / 0,01
    - seed_4711: 14,24 / 14,18 / 0,00
    - seed_765432: 2,59 / 2,48 / 0,11
    - seed_86420: 1,94 / 1,94 / 0,00
    - suma wall 24,36 s, suma user 24,17 s
  - p6_d4_golden_maps (suite_g01, 6 przypadków, w tym p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size):
    - seed_17: 0,96 / 0,96 / 0,00
    - seed_314159: 0,62 / 0,61 / 0,00
    - seed_4711: 0,89 / 0,88 / 0,00
    - seed_765432: 1,06 / 1,05 / 0,01
    - seed_86420: 1,75 / 1,75 / 0,01
    - p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size: 0,005 / 0,005 / 0,000
    - suma wall 5,29 s, suma user 5,28 s
  - Uwaga: to jeden przebieg na przypadek. Rozrzut między przypadkami jest duży (seed_17 vs seed_314159 w 168x120: 71,8 s vs 9,5 s), więc pojedynczy przypadek nie nadaje się do porównania przed/po; liczby służą do wskazania, gdzie jest czas. Suma per-przypadek (179,2 s dla 168x120) zgadza się z czasem zbiorczym binarki suite_slow (174,7 s w przebiegu z logu out-suite_slow-1.txt) w granicach jednego przebiegu.
- Zbiorcze czasy przed/po (pomiar wcześniejszy, z logów zlote-work/out-*.txt i post-*.txt; zapisane są tylko wartości „finished in” = wall; kolumna user dla przebiegów zbiorczych została usunięta, bo nie ma źródła w zapisanych plikach):
  - PRZED, suite_slow (3 przebiegi): 174,71 / 169,01 / 164,84 s (mediana 169,01 s)
  - PRZED, suite_g06 (3 przebiegi): 25,93 / 22,95 / 23,16 s (mediana 23,16 s)
  - PRZED, suite_g01 (3 przebiegi): 6,02 / 4,67 / 5,20 s (mediana 5,20 s)
  - PO (kandydat Cargo.toml opt-level=3, 3 przebiegi): suite_slow 159,84 / 159,53 / 170,06 s (mediana 159,84 s); suite_g06 22,12 / 21,00 / 22,51 s (mediana 22,12 s); suite_g01 5,48 / 4,72 / 5,29 s (mediana 5,29 s)
  - Wniosek z pomiaru: różnica mediany suite_slow ok. -5 %, g06 ok. -5 %, g01 ok. +2 %; rozrzut pojedynczych przebiegów (ok. 10 s w suite_slow) jest tego samego rzędu, więc dla zmierzonego kandydata nie jest to dowiedzione skrócenie.
- K2: nie dotyczy, bo nie zmieniono testów ani asercji. Mutacja oczekiwanej wartości nie była wykonywana, bo nie ma zmiany do sprawdzenia.
- K3 (na HEAD = ad37b028e5 + raport, Cargo.toml == HEAD):
  - cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0 (Finished `dev` profile in 59.19s; log zlote-work/clippy-r2.log)
  - cargo test --locked --test suite_guard: 36 passed, 0 failed (runda 1, potwierdzone przez ewaluatora)
  - cargo fmt --all -- --check (pin 1.100.1): exit 0
  - python3 tests/suites/generate.py --check: OK, grupy i Cargo.toml zgodne z generatorem
  - git diff --check: exit 0
- Zakres listy (Obrona r1, pkt 5): tests/p6_d4_gen_progress.rs NIE jest w liście. Powód: plik sprawdza raporty postępu generatora (sekwencja onProgress: key, pct, phaseNum, phaseTotal) względem wektorów p6_d4_gen_progress_vectors/, a nie wyjścia złotych map z p6_d4_golden_maps_vectors/ (nagłówek pliku, linie 1-7, 13-14). Jest kompilowany w suite_g05 jako osobny moduł i nie jest testem złotych map w sensie poz. 156. Nie mierzono go; jeśli właściciel uzna go za „złote mapy”, wymaga osobnej pozycji.
- Build: CARGO_TARGET_DIR w worktree/.target (usunięty po bramkach), CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0. Pomiary na 4 rdzeniach wspólnych z innymi tematami.
BLOKADY:
1. Zmierzono jeden kandydat profilu testowego (civ-engine opt-level = 3 w [profile.test.package.civ-engine]). Dla tego kandydata nie wykazano mierzalnego skrócenia (zob. TESTY). Nie zmierzono innych wariantów profilu dozwolonych allowlistą (np. inny opt-level, codegen-units lub lto dla profilu testowego); nie wiadomo więc, czy któryś z nich skraca czas. Wniosek ogranicza się do zmierzonego kandydata.
2. Cel skrócenia nie został osiągnięty w tej rundzie. Dalsze kroki wymagają decyzji, czy badać kolejne warianty profilu (w allowliście) czy zmienić zakres/próg testów (decyzja właściciela).
3. Zakres p6_d4_gen_progress.rs został wykluczony z listy z uzasadnieniem w TESTY (nie mierzony).
RUNDY: 1/10 (poprawki Obrony na zarzuty 11-evaluator-r1.md, ten sam ID i gałąź)
NASTĘPNY KROK: Evaluator weryfikuje poprawki (10c, clippy, provenans PRZED, zakres, BLOKADY). Decyzja właściciela, czy badać pozostałe warianty profilu.
DEPLOY/PUSH: NIE WYKONANO
