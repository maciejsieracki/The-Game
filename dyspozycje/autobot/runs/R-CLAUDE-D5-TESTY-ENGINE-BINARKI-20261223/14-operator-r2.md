# 14-operator-r2 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: Pełny zestaw testów silnika buduje się i biegnie w kilku–kilkunastu binarkach, z tą samą listą testów i asercji, wyraźnie szybciej niż przed zmianą.
RUNDA: 2/5 (wariant A z dopisku 2026-12-23 14:45 UTC w 00-dispatch.md)

## ZMIANY/COMMIT

Gałąź: claude-wip/d5-testy-engine-binarki, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testy-engine-binarki. Wip bazowy: 794246a09 (już w gałęzi od 524ab18c6). Commity rundy 2, bez push:

- e928b6da4 — R2-4: komentarz w tools/clean-test-binaries.sh (linia 26), tylko komentarz.
- 5f6a2b974 — R2-1 i R2-6: rust-port/engine/tests/suites/generate.py (dwa wpisy STANDALONE), regeneracja Cargo.toml (blok GENERATED), tests/suites/g04.rs–g12.rs, tests/suites/README.md.
- commit z tym raportem i listami K2 (dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223/).

Pliki testów (tests/*.rs) nie zmieniły treści w tej rundzie. `git diff 794246a09 HEAD -- rust-port/engine/tests` poza tests/suites/ pokazuje wyłącznie suite_guard.rs (dodany w rundzie 1). Nie zmieniono src/, .github/ ani gra/.

Odchylenia od dispatchu (z uzasadnieniem):
1. R2-4 wskazuje „opis liczby binarek” w tools/clean-test-binaries.sh:26. Linia 26 nie zawiera liczby binarek. Nieaktualne było zdanie „Wyjatek czeka na decyzje wlasciciela” (wyjątek od K1 dla flock). Rozstrzygnięcie zapadło dopiskiem i jest w 17-final-control-r2 (R-CLAUDE-D5-HARNESS-DYSK-20261223). Zmieniono to zdanie. Inna liczba binarek w tym pliku nie występuje.
2. R2-6 wykrył błąd, którego runda 1 nie objęła: p6_m07b3_q3 i p6_m07b4_q4 są wołane przez `cargo test --test <nazwa>` w mutate_m07b3_q3.py i mutate_m07b4_q4.py. Po układzie rundy 1 nie istniały jako cele (były modułami grup), więc skrypty padłyby z „no test target”. Dodano je do STANDALONE z powodem.

## TESTY

R2-1 (rejestracja plików dodanych na wip):
- Wip dodał tests/p6_d4_start_hex.rs (3 testy). Używa include_str! z podkatalogu p6_d4_start_hex_vectors/ (względem pliku), bez crate::, bez stanu procesu, bez statyków. Generator przypisał go do suite_g04; g04–g12 przesunięte o jeden plik.
- generate.py --check: OK.
- suite_guard: 7/7 zielone.
- Stan: 602 pliki tests/*.rs = 33 samodzielne (w tym parity_suite, suite_guard) + 569 w grupach; 0 bez rejestracji, 0 podwójnych, 0 wskazań na brakujące pliki.

R2-2 (K2 od nowa względem wip 794246a09, ta sama maszyna, równoległe katalogi target):
- PRZED (wip, 1 plik = 1 binarka): 603 wykonywalne (601 celów testowych + lib + bench), 4839 wierszy listy: 4837 passed, 0 failed, 2 ignored.
- PO (układ r2): 45 celów testowych (33 samodzielne + 12 grup) + lib + bench = 47 binarek, 4846 wierszy: 4844 passed, 0 failed, 2 ignored.
- Różnica PO − PRZED: wyłącznie 7 testów suite_guard (guard_accepts_consistent_layout, guard_rejects_unregistered_new_file, guard_rejects_stale_standalone_registration, guard_rejects_stale_group_member, guard_rejects_group_without_cargo_target, guard_rejects_double_registration, real_tree_is_fully_registered). Zero utraconych, zero dodanych poza nimi.
- Ignored identyczne: p6_order_lane::e2e::dump_tick1_econ_for_web_generator, playable_map_generation::pomiar_czasu_createsession_i_rozmiaru_odpowiedzi.
- Mapowanie: prefiks modułu grupy (`stem::`) → nazwa dawnej binarki. Lista kanoniczna bez strażnika (4839 wierszy) ma sha256 8c5c98b40c9a864bdd04c6486da8bf22001fdf5f95cc707acfdfcf23ca6d4f9a dla PRZED i PO (cmp: identyczne).
- Pliki: dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223/k2-r2-lista-PRZED-wip-kanon.tsv.gz oraz k2-r2-lista-PO-kanon.tsv.gz (kolumny: binarka, nazwa testu, rodzaj). Listy z rundy 1 (k2-lista-*-kanon.tsv.gz) zostają bez zmian.

R2-3 (pełny bieg na finalnym układzie i K4):
- Pełny bieg PO: `cargo test --locked --all-targets --no-fail-fast` na 5f6a2b974 (kod testowany = ten commit; późniejszy commit raportu nie zmienia kodu). Wynik: EXIT 0, 47 binarek, 4844 passed, 0 failed, 2 ignored, real 19m50s (obciążenie maszyny 4–8, równoległe tematy).
- Bieg grup 2: `cargo test --locked --test suite_gNN --no-fail-fast` dla g01–g12: 4306 passed, 0 failed, 2 ignored, 1256 s, wszystkie rc 0.
- Bieg grup 3: ten sam skład: 4306 passed, 0 failed, 2 ignored, 1267 s, wszystkie rc 0.
- K4: trzy kolejne zielone biegi (pełny + dwa biegi grup), bez zmian w kodzie między nimi.
- Dla porównania PRZED (794246a09, pełny bieg, ta sama maszyna): EXIT 0, 4837 passed, 0 failed, 2 ignored, 2657 s. Czasy nie są pomiarem K7 (obciążenie różne, K7 zmierzone w CI wg dopisku).
- Porównanie statusów per test: sparsowano wyniki z obu logów po binarce i nazwie. Na wspólnych testach 0 różnic statusu (ok/ignored). Parser odczytał 4833 z 4839 wierszy PRZED i 4840 z 4846 PO (po 6 wierszy na stronę nie sparsowano; nie zbadano dlaczego, wynik tych wierszy objęty jest liczbami z podsumowania cargo).

Bramki (na 5f6a2b974 i e928b6da4):
- cargo fmt --all -- --check: rc 0.
- cargo clippy --locked --all-targets -- -D warnings: rc 0, bez ostrzeżeń.
- node tools/cargo-locked-check.mjs: rc 0 (workflow=8, komend-cargo=35, Cargo.lock=7, naruszeń=0); node --test tools/cargo-locked-check.test.mjs: 18/18.
- node tools/rust-lint-coverage.mjs --root .: rc 0 (pokryte=6, wyjątki=1, brak=0); node --test tools/rust-lint-coverage.test.mjs: 13/13.
- git diff --check: czysto.
- tools/clean-test-binaries.test.sh: 85 ok, 0 FAIL, 0 SKIP; bash -n: ok.

R2-4: wykonane (e928b6da4), test skryptu zielony (patrz wyżej).

R2-5 (instrukcja do DZIALY.md):
```
Jeden dawny plik testowy silnika (katalog rust-port/engine):
  cargo test --locked --test suite_gNN <stem>::
  gdzie suite_gNN to grupa pliku (mapa: tests/suites/README.md, sekcja „Grupy”).
  Samodzielny cel: cargo test --locked --test <stem>

Dodanie nowego pliku testu:
  1. Utwórz tests/<stem>.rs. Dane z podkatalogu przez include_str!/include_bytes! są w porządku.
  2. Ręcznie sprawdź, czy plik nie używa crate::, nie zmienia env/cwd/hooków, nie ma
     globalnego nadpisania ani statyków na poziomie modułu i nie zależy od liczby wątków.
     Jeśli używa, dopisz <stem> do STANDALONE w tests/suites/generate.py z powodem.
     Generator tego NIE sprawdza automatycznie.
  3. Z rust-port/engine: python3 tests/suites/generate.py, potem
     python3 tests/suites/generate.py --check (kod 0).
  4. cargo test --locked --test suite_guard (7/7).
  5. Commit razem: tests/<stem>.rs, tests/suites/g*.rs, tests/suites/README.md, Cargo.toml.
Dodanie pliku przesuwa inne pliki między grupami (sortowanie po nazwie, 12 części).
To jest oczekiwane.
```

K5: parity_suite zachowany jako samodzielny cel o tej samej nazwie. Wszystkie nazwy `--test` z rust-port/engine (suite_g01–g12, p6_combat_harness, p6_combat_nan_inf, p6_m07b_turn, p6_m07b2_coast, p6_m07b2_edges, p6_m07b2_q2r4, p6_m07b3_q3, p6_m07b4_q4, parity_suite) istnieją jako [[test]] w Cargo.toml (sprawdzone skryptem, wszystkie OK). Workflow .github/workflows/rust-engine.yml używa parity_suite i --all-targets (bez zmian). Nazwy w skryptach renderer/ dotyczą innego crate'a i nie są w zakresie.

R2-6: lista wywołań `--test` w rust-port/engine:
- p6_harness_mutacje.sh → p6_combat_harness
- p6_combat_nan_inf_mutacje.sh → p6_combat_nan_inf
- p6_m07b2_vectors/mutate_m07b2_q2.py → p6_m07b2_coast, p6_m07b2_edges, p6_m07b2_q2r4
- p6_m07b_vectors/mutate_m07b_turn.py → p6_m07b_turn
- p6_m07b3_vectors/mutate_m07b3_q3.py → p6_m07b3_q3 (naprawiono: samodzielny cel)
- p6_m07b4_vectors/mutate_m07b4_q4.py → p6_m07b4_q4 (naprawiono: samodzielny cel)
Każda nazwa istnieje jako cel w Cargo.toml i jako binarka w buildzie PO (47 binarek).

## BLOKADY

1. K9 (push, CI rust-engine na gałęzi, porównanie z 38/53 min): NIE WYKONANO. Operator nie pushuje.
2. Windows: testy nie były uruchamiane natywnie. Sprawdzone: w rust-port/engine i tools/ zero dowiązań symbolicznych (git ls-tree) i zero kolizji ścieżek różniących się tylko wielkością liter (1819 plików).
3. Parser statusów zostawił 6 wierszy na stronę (patrz R2-3). Wynik objęty liczbami z podsumowania cargo.

## RUNDY

2/5. Ostatni werdykt: runda 1 DECISION_REQUIRED (K7, wariant A rozstrzygnięty dopiskiem 14:45 UTC). Limit 5 nie został zużyty.

## NASTĘPNY KROK

Evaluator r2 (ten sam ID, ta sama gałąź) na 5f6a2b974 i e928b6da4, potem Final Control. Integracja wyłącznie przez orkiestratora po Final Control. Push i K9 dopiero po osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
