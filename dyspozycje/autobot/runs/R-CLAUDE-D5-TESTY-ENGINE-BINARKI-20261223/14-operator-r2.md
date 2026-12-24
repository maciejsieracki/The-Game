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
- Porównanie statusów per test: sparsowano wyniki z obu logów po binarce i nazwie. Na wspólnych testach 0 różnic statusu (ok/ignored). Parser odczytał 4833 z 4839 wierszy PRZED i 4840 z 4846 PO (po 6 wierszy na stronę nie sparsowano; przyczyna: to 6 testów `should_panic`, których wiersz w logu ma postać `nazwa - should panic ... ok` i nie daje się sparsować jako zwykły wynik; wynik tych wierszy objęty jest liczbami z podsumowania cargo).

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

## DOPISEK RUNDY 3 (korekty po FAIL Final Control r2, 17-final-control-r2.md)

Dopisek nie zmienia wyników rundy 2 (listy K2, biegi, liczby z sekcji TESTY pozostają). Uzupełnia to, czego w raporcie brakowało, wg ustaleń 1–5 Final Control. Zmiany w tej rundzie: tylko dokumentacja (generate.py → README) i ten raport. Bez zmian w kodzie testów, Cargo.toml i src/.

### Ustalenie 1 — filtr stemu `combat` (R2-5 poprawione)

Filtr `combat::` jest podciągiem nazwy testu, więc łapie też `data_units_combat::`. Bez wyłączenia wybiera 13 testów (6 z `data_units_combat::`). Poprawna komenda dla stemu `combat`:

```
cargo test --locked --test suite_g01 combat:: -- --skip data_units_combat::
```

Wynik w rundzie 3 (wykonano na worktree, commit tej rundy): z `--skip` 7 passed, 0 failed, 0 ignored; bez `--skip` 13 passed, 0 failed (`--list`: 13 tests). README (`rust-port/engine/tests/suites/README.md`) jest generowany przez `render_readme` w `generate.py`; wyjątek dopisano w generatorze, nie ręcznie. `python3 tests/suites/generate.py --check`: rc 0.

Blok R2-5 do DZIALY.md (poprawiony pierwszy krok):

```
Jeden dawny plik testowy silnika (katalog rust-port/engine):
  cargo test --locked --test suite_gNN <stem>::
  gdzie suite_gNN to grupa pliku (mapa: tests/suites/README.md, sekcja „Grupy”).
  Wyjątek stemu combat (suite_g01):
  cargo test --locked --test suite_g01 combat:: -- --skip data_units_combat::
  Samodzielny cel: cargo test --locked --test <stem>
```

Reszta bloku R2-5 (dodawanie nowego pliku, kroki 1–5) bez zmian.

### Ustalenie 2 — run CI 51350733561 i commit ecfcb2ee7 (K7)

Pomiar K7 „All engine targets” (PO Linux 919 s, Windows 1486 s) pochodzi z runu 51350733561 na commicie ecfcb2ee7. Ten run zakończył się failure na OBU jobach (Linux exit 101, Windows exit 1) tym samym testem: `edge_tax_for_work_amount_bitexact` (`tests/p6_repin_d_work_tax_edge.rs`, panic linia 40). Commit ecfcb2ee7 nie zawiera poprawki 9f0fa1973 (`src/domain/work_tax.rs`), która jest w 3e55584ee (run PRZED) i w bazie wip (sprawdzone `git merge-base --is-ancestor`: 9f0fa1973 w 3e55584ee i w 794246a09, nie w ecfcb2ee7). Porównanie czasów PRZED/PO przecina więc commity różniące się źródłem. Na bieżącym commicie (fc79a9dfd) ten test przechodzi (pełny bieg rundy 2: 0 failed). Poprzedni zapis „wynik Windows nie odczytano szczegółowo” był niedokładny; job Windows miał ten sam czerwony test.

Ten fakt dopisano do `render_readme` (README, sekcja „Koszt przebudowy”).

### Ustalenie 3 — K4: stan współdzielony i jego izolacja (uzupełnienie)

Przegląd `static`, `thread_local`, `Atomic*`, `set_var` i liczby wątków w `src/` i `tests/`. Każdy wpis: gdzie, jak jest izolowany, dlaczego wynik nie zależy od kolejności testów w binarce.

- `NEXT_SESSION_GENERATION` (`rust-port/engine/src/bridge.rs:30`, `AtomicU64`, pobierany w :33). Licznik monotoniczny. Asercje w `tests/bridge_contract.rs:1079–1146` porównują `session_generation` tylko z wartością z tego samego biegu (`assert_eq!(*session_generation, Some(first_generation))`). Brak asercji na wartość bezwzględną; wspólna binarka nie zmienia wyniku.
- `NEXT_LIVE_KEY` (`src/domain/siege_battle_apply.rs:675`, `fetch_add` w :626). Licznik monotoniczny, unikalny w procesie. W `tests/` brak odniesień do `live_key`. Wynik nie zależy od wartości.
- `OVERRIDE` (`src/domain/war_all_in_capital.rs:43`, `AtomicI8`, ustawiany przez `set_war_all_in_capital_override`). Jedyny zapis w `tests/`: `tests/p6_repin_wojna_d_nav.rs:80` i :82 (`Some(false)`, potem `None`). Plik jest samodzielnym targetem (STANDALONE), więc nie przecieka do innych testów.
- `RIVER_PROFILE` (`src/domain/mapgen/rivers_a/profile.rs:36`, `Mutex<Option<RiverProfileStats>>`). Zapis tylko przy `CIV_RIVER_PROFILE=1`. Zmienna środowiskowa ustawiana wyłącznie w `tests/p6_m07a_grow.rs` (`set_var`, linie 399 i 406; grep po `tests/` i `src/` daje jeden plik). Plik jest samodzielnym targetem.
- `thread_local` (wszystkie kluczowane lub zakresowe):
  - `LIVE_SESSION` (`src/domain/siege_battle_apply.rs:672`): cache sesji wątku z kluczem `(live_key, ops.len())`; `clear_live_session_cache` (linia 678) wołany w `tests/p4_1i6_dlugi.rs:810,825` i `tests/p4_407_fq_speed_bridge.rs:199,209` (oba w suite_g02). Klucz unikalny w procesie, więc stary wpis nie pasuje do innego testu.
  - `LAKE_CACHE` (`src/domain/freshwater.rs:163`): klucz to odcisk układu wody mapy (liczba heksów i zmieszane (q,r,woda)).
  - `CENTROID_MEMO` (`src/domain/mapgen/rivers_a/walk.rs:418`): włączany tylko na zakres (`scope`), zwalniany przy `drop`; zagnieżdżone zakresy zachowują zewnętrzny memo.
- `tests/p6_8i_pick.rs` (suite_g04): liczba wątków z `std::thread::available_parallelism` (linia 383), ograniczona do liczby scenariuszy. Wyniki zbierane i sortowane po indeksie scenariusza (linia 407, `outcomes.sort_by_key(|o| o.0)`), więc wynik nie zależy od liczby wątków.

Wnioski K4: liczniki globalne są monotoniczne i porównywane względnie; stan z ustawianą zmienną środowiskową i globalnym nadpisaniem jest w samodzielnych targetach; cache thread-local są kluczowane lub zakresowe. Trzy kolejne zielone biegi z rundy 2 (pełny + 2× grupy) pozostają aktualne, bo kod testowany nie zmienił się w tej rundzie.

### Ustalenie 4 — zakres allowlisty jako delty

Zakres mierzony na deltach tematu (`git diff --name-only`, `git show --name-only`):

- `794246a09..fc79a9dfd` = 24 pliki, wszystkie w allowliście (Cargo.toml: tylko autotests i [[test]]; tests/suites/**; tests/suite_guard.rs; tools/clean-test-binaries.sh; katalog runs/ tematu).
- commit `ecfcb2ee7` (runda 1) = 19 plików.
- commit `fc79a9dfd` (obrona rundy 2) = 2 pliki.
- pełny `git diff --name-only 3c1077c HEAD` = 404 plików: merge wip i inne tematy, poza zakresem tego tematu.

### Ustalenie 5 — R2-3: nieparsowane wiersze (opcjonalne, dopisane)

Parser statusów zostawił po 6 wierszy na stronę: PRZED 4839 wierszy, sparsowano 4833; PO 4846, sparsowano 4840. Przyczyna (ustalona po rundzie 3): tych 6 wierszy to testy `should_panic` w formie `nazwa - should panic ... ok`. W całym crate (src/ i tests/) są dokładnie 6 atrybutów `#[should_panic]`, a kanoniczna lista PO (k2-r2-lista-PO-kanon.tsv.gz, 4846 wierszy) zawiera wszystkie 6: `civ_engine domain::siege_tactics_loop::march_incremental_tests::drugi_marsz_w_slocie_to_blad_kontraktu`, `p4_1h_move_q6 movement_points_from_f64_odrzuca_nieskonczonosc_w_debug`, `p4_1h_move_q6 movement_points_new_odrzuca_nan_w_debug`, `p6_m03_jsmath sin_beyond_reconstructed_domain_panics_in_debug_builds`, `p6_k5loop_close_r4 ucieczka_kontrakt_stanu_miedzy_start_a_complete`, `p6_siege_transfer_effects niespojny_pop_loss_jest_wykrywany`. Zgodność liczb: PO 4846 − 6 = 4840 sparsowanych; PRZED 4839 − 6 = 4833. Mechanizm (parser nie obsłużył sufiksu `- should panic`) wnioskowany z formatu wiersza i zgodności liczb; regex parsera nie jest zapisany w artefaktach. Nie wpływa na wynik: sumy z podsumowania cargo dają PRZED 4837 passed / 0 failed / 2 ignored, a PO 4844 passed / 0 failed / 2 ignored, z czego 7 to testy strażnika (4844 − 7 = 4837). Wszystkie testy w obu biegach mają status ok lub ignored; nieparsowane wiersze są objęte tymi sumami.
