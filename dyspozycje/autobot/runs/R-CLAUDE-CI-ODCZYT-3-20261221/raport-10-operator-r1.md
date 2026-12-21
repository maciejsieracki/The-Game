STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-CI-ODCZYT-3-20261221
GOAL: odczyt (gh api REST) przebiegow rust-engine.yml (Linux+Windows) i frontend-v2.yml po merge CI-NORM-TERRAIN-A; wynik i czas krokow, dokladne bledy, czy CI zielone, propozycje napraw.
ZMIANY/COMMIT: brak zmian w repo (temat tylko do odczytu). Worktree tematu bez zmian, HEAD = e401ea4c54f590ccaac4a4841c719b5fe2984bc6. Logi surowe: scratchpad/ci-odczyt-3/job-Public.log, job-Native.log.
TESTY (odczyt CI):
 Sledzone przebiegi rust-engine.yml (concurrency cancel-in-progress: nowy push anuluje poprzedni):
  - 50753178967 @ e401ea4c5 (HEAD z dispatchu): ANULOWANY po ~15 min przez push 4f7975c41 (kroki "All engine targets" cancelled, Clippy/Bench/smoke skipped).
  - 50755325917 @ 4f7975c41 (najnowszy, kod gry = jak e401ea4c5; roznice tylko dokumentacja): ZAKONCZONY failure. Push 925e0f12e (tylko raporty I18N) NIE uruchomil rust-engine (path filter).
 Przebieg 50755325917, czasy krokow:
  Linux (Public parity, tests, clippy and benchmarks): Free disk space 87 s; Checkout 37 s; Format check OK 7 s; Public parity and golden vectors OK 57 s;
   All engine targets FAILED po 45 min 10 s (07:58:51 -> 08:44:01), kompilacja test-profile 56,8 s + 2 m 58 s; Clippy SKIPPED; Benchmark profile compile SKIPPED; Deterministic module benchmark smoke SKIPPED.
  Windows (Native Windows parity...): Format check (batched) OK 15 s; Public parity and golden vectors OK 1 m 29 s;
   All engine targets FAILED po 51 min 56 s (07:58:16 -> 08:50:12); Clippy/Benchmark/smoke SKIPPED. Limit job 90 min (zapas ok. 38 min).
 Uruchomiono ok. 475 binarek testowych, wszystkie wczesniejsze "test result: ok", 0 failed. NORM-TERRAIN-A dziala: zadnego bledu norm_terrain / Unicode w tym przebiegu.
 JEDYNY blad (identyczny Linux i Windows):
  tests/p6_siege_tactics_loop_body_pin.rs:815:9, test dir_mutant_selftest_wykrywa_zamiane_kierunkow:
  "tryb 1: samotest zakonczony kodem Some(1): fatal: path 'gra/src/battle/battleScene.ts' exists on disk, but not in '07d2fbd72f758705f8e1d59cc4968027ffbafe75'"
  stos: Error: Command failed: git show 07d2fbd72...:gra/src/battle/battleScene.ts, p6_siege_tactics_loop_body_gen.mjs:72 (gitShow), :73.
  Test zgodnosc_ciala_z_tekstem_pinu_end_to_end w tym samym pliku: ok (czyta zacommitowane wektory).
 frontend-v2.yml: NIE uruchomil sie dla HEAD (path filter src-tauri/frontend-v2/**; od 39c85a4e0 nic tam nie zmieniono). Ostatni przebieg 50744091327 @ 39c85a4e0: SUCCESS, 85 s (Checkout 36 s, Playwright 28 s, Typecheck 5 s, Harness mapy 168x120 8 s). Dla HEAD nie wymaga ponowienia.
 Czy CI zielone: NIE. Rust engine Linux = failure, Windows = failure; frontend-v2 = success (ostatni).
PRZYCZYNA (ustalona z logu i weryfikacji git; hipoteza wysokiej pewnosci): actions/checkout@v4 (rust-engine.yml linie 51 i 101) robi plytki clone (fetch-depth 1); commit pinu 07d2fbd72 NIE jest przodkiem HEAD (git merge-base --is-ancestor = NOT-ANCESTOR; jest tylko na galeziach wip/*), wiec go nie ma w CI. Pelny 40-znakowy SHA git przyjmuje bez sprawdzenia istnienia, stad mylacy komunikat "exists on disk, but not in". Lokalnie test przechodzi, bo pin jest w klonie. fetch-depth: 0 NIE pomoze (pin poza historia galezi).
 NIE_ZMIERZONO: (1) wynik ok. 105 binarek testowych po p6_siege_tactics_loop_body_pin (cargo test bez --no-fail-fast zatrzymuje sie na pierwszej porazce; z 580 plikow tests/*.rs w kolejnosci alfabetycznej do niego doszlo ok. 475) — moga ukrywac kolejne bledy; (2) Clippy -D warnings, Benchmark compile, benchmark smoke na tym HEAD (nigdy nie dotarly); (3) potwierdzenie, ze git fetch po SHA dziala na tym repo (GitHub zwykle zezwala na fetch osiagalnego SHA — do sprawdzenia przebiegiem).
 Najwolniejsze testy (ostrzezenia "running for over 60 s"): akcje_na_siatce_klatki_po_zmianie_predkosci_i_powtorka, tryb_reczny_ciala_*_zgodny_z_pinem, pick_auto_improvements_matches_pinned_web_vectors (okno 08:10-08:18 Linux), kolejnosc_trafienia_wiezy..., kontrakt_czasu_*, predkosc_bitwy_*, wektory_pinu_pelnej_bitwy_*, zmiana_predkosci_w_trakcie_*, rivers_d_b_vectors_match_web, q4_vectors_match_web (Windows), compute_clusters_matches_web_maps_over_5000_hexes, apply::wektory_z_pinu_apply_zgodne. Sam "All engine targets" to 45-52 min.
 Wczesniejsze przebiegi dla kontekstu: 50741997619 @ 750b92103 failure (All engine targets ~36 min Linux / ~40 min Windows, przed NORM-TERRAIN-A), 5 przebiegow cancelled przez kolejne pushe.
BLOKADY: brak (temat odczytowy). Przy pushach co ~15 min cancel-in-progress anuluje przebieg trwajacy 45-52 min — dlatego do wyniku doszedl dopiero przebieg bez kolejnego push kodu Rust.
RUNDY: 1/5
NASTEPNY KROK (propozycje tematow naprawczych):
 1. R-CLAUDE-CI-PIN-FETCH-A-20261221: w obu jobach rust-engine.yml po Checkout dodac krok `git fetch --no-tags --depth=1 origin 07d2fbd72f758705f8e1d59cc4968027ffbafe75` (Linux working-directory ., Windows analogicznie; zrodlo SHA = stala PIN z p6_siege_tactics_loop_body_gen.mjs:47), albo test dir_mutant_selftest_* ma wymagac pinu jawnie z czytelnym komunikatem. Bez #[ignore]. Zweryfikowac, czy inne testy/gen.mjs wolane z cargo test uzywaja `git show` (z git grep: tylko p6_siege_tactics_loop_body_pin.rs uruchamia node).
 2. R-CLAUDE-CI-NOFAILFAST-A-20261221: `cargo test --locked --all-targets --no-fail-fast` w obu jobach (lub osobny krok informacyjny), zeby jedna porazka nie ukrywala ok. 105 nieuruchomionych binarek i zeby Clippy/Benchmark dostaly szanse; po tej zmianie zmierzyc brakujace wyniki.
 3. R-CLAUDE-CI-TESTY-WOLNE (istniejace Q67): skrocenie 45-52 min "All engine targets" (testy wymienione wyzej), zeby nie zblizac sie do limitu 90 min i by push co 15 min nie anulowal kazdego przebiegu.
 4. R-CLAUDE-CI-CONCURRENCY-A-20261221 (opcjonalnie, decyzja produktowa/proces -> ABC): cancel-in-progress: false lub grupa per SHA dla galezi wip, albo path filter pomijajacy zmiany tylko w dyspozycje/** (juz dziala dla raportow), bo bez tego wynik CI dla kodu Rust jest niedostepny przy ciaglych pushach.
 5. Po 1+2 ponowny odczyt CI (R-CLAUDE-CI-ODCZYT-4) z pomiarem Clippy, Benchmark compile i smoke.
DEPLOY/PUSH: NIE WYKONANO
