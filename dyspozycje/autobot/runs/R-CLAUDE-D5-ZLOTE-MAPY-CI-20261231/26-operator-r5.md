# 26 — Operator r5 — R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Baza: 50acaa61e1 (gałąź claude-wip/d5-zlote, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-zlote). Zmiany wyłącznie w katalogu runu R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231:
  - 16f-klasyfikacja-r4.py: wersja 4, nowa reguła (2) — literalny pin liczbowy `assert_eq!(count(...), N)` (N >= 2 cyfry). Dotyczy wyłącznie testu gestosc_relief_pustynia_las_zmieniaja_mape_zgodnie_z_kierunkiem_weba (mapgen_gen_opts.rs:118, pin 49 w linii 149). Reguła nie zmienia nic poza tym testem (zweryfikowane: różnica 1 test między wersją 3 a 4).
  - 16f-klasyfikacja-r4.tsv: przeliczony (73 GOLDEN, 21 GEN-bez-oczekiwania, 4773 bez-generatora).
  - 16f-pomiar-K1-r5-PRZED.tsv (nowy): pomiar PRZED wall/user/sys dla wszystkich 73 testów złotych, jednym zestawem (lista z klasyfikatora v4).
  - 26-operator-r5.md (nowy): ten raport.
  Rust (rust-port/, Cargo.toml, engine/tests) i gra/: 0 zmian. Nieśledzone 11-, 13-, 19-, 21-, 23-, 25-*.md nie wchodzą do commita.
  Commit: patrz pole commit w odpowiedzi strukturalnej.

## K1 — lista testów złotych z czasami PRZED (rozwiązane)

Stan wejściowy (ustalenie 1 FC r4) opierał się wyłącznie na plikach 16f-pomiar-*-r4-PRZED.tsv (35 zmierzonych). Pełny zapis PRZED istnieje też w starszych plikach runu, na tym samym kodzie (cały zakres zmian względem ad37b028e5f1 nie dotyka rust-port/, więc kod testowany jest bitowo ten sam we wszystkich rundach):
- 16c-pomiar-r2.tsv (wariant base; gen_progress, genopts, land_modes, start_hex, start_variants, m18_b, player_cluster, civ_capacity, rival_distance i inne),
- 16d-pomiar-start-city-r3.tsv (start_city_names, 3 testy),
- 16e-pomiar-mapgen-r3.tsv (map_generator, mapgen).
Stąd "38 bez czasu PRZED" z FC r4 było błędem kompletności arkusza 16f, nie braku pomiarów. Ten run scala wszystko w jednym pliku.

Pomiar r5 (ten sam kod, ta sama procedura, jeden przebieg na test, `--exact --test-threads=1`, rc i "1 passed" sprawdzone):
- Binarki zbudowane jedną komendą `cargo test --locked --test ... --no-run` (CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_TARGET_DIR prywatny, rc=0).
- Pomiar w dwóch przebiegach, bo 11 testów (deposit_stats, 168x120, start_city_names) nie było w pierwszym odwzorowaniu binarek (suite_slow, p6_d4_deposit_stats). Oba przebiegi: rc=0, 1 passed.
- Wynik: 73/73 testów, wall suma 773,9 s, user suma 765,3 s. Szczegóły: 16f-pomiar-K1-r5-PRZED.tsv.
- Zakres binarek: parity_suite, suite_g01, suite_g04, suite_g05, suite_g06, suite_g08, suite_g10, suite_g11, suite_g12, suite_slow, p6_d4_deposit_stats.
- Rozrzut między przebiegami NIEZMIERZONY (jeden pomiar na test); inne tematy działały równolegle na 4 rdzeniach.

Ustalenie 2 FC r4 (niespójna klasyfikacja gestosc_relief): rozwiązane regułą (2) klasyfikatora v4. Lista wykluczeń (16f-wykluczone-r4.tsv, 21 wierszy) jest teraz dokładnie równa zbiorowi GEN-bez-oczekiwania klasyfikatora (sprawdzone `comm`: brak różnic). Test gestosc_relief jest w K1 jako GOLDEN, jego pomiar PRZED jest w 16f-pomiar-pin49-r4-PRZED.tsv i w tabeli r5.

## K2 — skracanie bez osłabienia: udokumentowane liczbami (nie wykonano zmiany testów)

Nie wprowadzono zmiany w testach. Powody, liczbami:
1. Test złoty = jedno wywołanie generatora. Helper `check()` (rust-port/engine/tests/p6_d4_golden_maps_vectors/golden.rs:203-215) wywołuje `generate(...)` raz na przypadek; reszta to hashowanie FNV części (kilkadziesiąt tys. znaków dla 168x120).
2. Czas testu to prawie w całości generator. Helper wypisuje czas samego `generate` (golden.rs:214-221, `eprintln!("p6_d4 {tag}: {} ms")`). Zmierzone przy `--nocapture --test-threads=1`:
   - p6_d4_76x52_seed_17: generate 959 ms z 960 ms całości (wall 0,96 s),
   - p6_d4_108x74_seed_4711: generate 13 458 ms z 13 469 ms całości (wall = user 13,47 s).
   Wall ≈ user w całym pomiarze (np. 25,48 / 25,36 s), czyli CPU-bound. Skrócenie wymaga szybszego generatora.
3. Generator to rust-port/engine/src (poza allowlistą R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231: tylko tests/** i profil testowy Cargo.toml). Zmiana kodu silnika jest zakazana (GOAL: bez zmiany zachowania silnika).
4. Jedyna dźwignia w allowliście: profil testowy w Cargo.toml (`[profile.dev] opt-level = 1`, `[profile.dev.package."*"] opt-level = 2`). Pomiar z rundy 3 (civ-engine opt-level = 3 w profilu testowym): -7,1 % user, rozrzut niezmierzony, kandydat odrzucony. W tej rundzie NIE powtórzono pomiaru ani nie wprowadzono zmiany w Cargo.toml.
5. Skracanie przez cache wyników generatora między testami (OnceLock) odpadłoby: zmieniłoby to to, co testy obserwują (np. raporty postępu w p6_d4_gen_progress), czyli osłabienie.

Wniosek: bez osłabienia i bez zmiany silnika nie ma skrócenia w zakresie allowlisty poza profilem testowym (-7,1 % zmierzone w r3, nie powtórzone). To jest „raport z liczbami" z GOAL. Decyzja, czy wprowadzić zmianę profilu (i wtedy wykonać mutację, pomiar PO i bramki K3), należy do Final Control / właściciela; nie wykonano jej w tej rundzie.

## Bramki K3 (bez zmian względem FC r4)
- Ten run nie zmienił rust-port/, Cargo.toml ani gra/ (git diff --stat -- rust-port gra: puste). Wyniki FC r4 na 50acaa61e1 pozostają ważne dla tego samego drzewa rust: suite_guard 36 passed; cargo clippy --tests -- -D warnings rc=0; cargo fmt --check -p civ-engine rc=0 (toolchain 1.97.0; 1.100.1 nie odtworzono, niezmierzone); git diff --check rc=0.
- Nie uruchamiano ponownie bramek rust (brak zmian kodu). Prywatny CARGO_TARGET_DIR (wt-zlote/.target) usunięty po pomiarach. Worktree tematu nie usunięto.
- `git diff --check` na zmienionych plikach: rc=0.

## Odpowiedzi na ustalenia FC r4
1. [important] K1 — PRZYJMUJĘ, naprawione: 73/73 PRZED w 16f-pomiar-K1-r5-PRZED.tsv; błąd FC polegał na pominięciu starszych plików pomiaru (16c/16d/16e) i na tym, że 11 testów wymagało drugiego przebiegu binarek.
2. [important] Klasyfikator vs reklasyfikacja — PRZYJMUJĘ, naprawione regułą (2) v4; 16f-klasyfikacja-r4.tsv przeliczony; wykluczenia = GEN-bez-oczekiwania.
3. [important] GOAL, brak skrócenia — PRZYJMUJĘ JAKO UDOKUMENTOWANE: patrz K2 (liczby: generate = 99,9 % czasu testu; allowlista; profil -7,1 % w r3). Bez zmiany testów.
4. [nit] Stara nazwa „klasyfikacja3.py” w 24-obrona-r4.md (tracked) — pozostaje jako tekst historyczny runu; linia 6 skryptu poprawiona w r4. Bez zmiany.
5. [nit] 23-evaluator-r4.md nieśledzony — nie wchodzi do commita (zgodnie z zarzutem 3 r4); uzupełnienie: plik pozostaje nieśledzony.

## BLOKADY
1. Skrócenie testów bez osłabienia w allowliście nie jest wykonane (K2 udokumentowane; ewentualna zmiana profilu testowego wymaga decyzji FC/właściciela i pełnych bramek).
2. Rozrzut przebiegów nieznany (jeden pomiar na test; równoległe tematy na 4 rdzeniach).
3. Fmt 1.100.1 niezweryfikowane w tym środowisku (toolchain 1.97.0).
4. Brak decyzji właściciela. DECISION_REQUIRED nie zgłaszam: rozstrzygnięte w kodzie i pomiarem.

RUNDY: 5/10
NASTĘPNY KROK: Evaluator r5 (16f-klasyfikacja-r4.py v4 i tsv, 16f-wykluczone-r4.tsv = GEN-bez-oczekiwania, 16f-pomiar-K1-r5-PRZED.tsv: 73 wiersze + DONE, sekcja K2 tego raportu); potem Final Control r5.
DEPLOY/PUSH: NIE WYKONANO
