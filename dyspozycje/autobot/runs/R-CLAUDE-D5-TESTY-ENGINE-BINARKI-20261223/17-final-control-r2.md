# 17-final-control-r2 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: Pełny zestaw testów silnika buduje się i biegnie w kilku–kilkunastu binarkach, z tą samą listą testów i asercji, wyraźnie szybciej niż przed zmianą.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: fc79a9dfd86759294c2b163ead68a38d9ce4a1ea (gałąź claude-wip/d5-testy-engine-binarki). Zakres = allowlista, mierzona na deltach tematu: 794246a09..fc79a9dfd = 24 pliki, wszystkie w allowliście (rust-port/engine/Cargo.toml tylko autotests i [[test]]; rust-port/engine/tests/suites/**; rust-port/engine/tests/suite_guard.rs; tools/clean-test-binaries.sh; katalog runs/ tematu). Bez zmian: src/**, .github/**, gra/, WERSJE.md, istniejące pliki testów. Pełny git diff --name-only 3c1077c HEAD = 404 plików (merge wip i inne tematy, poza zakresem tematu). Merge-base z 3c1077c = 3c1077c; z wip 794246a09 = 794246a09. git diff --check 794246a09 HEAD: czysto.

Werdykt w jednym zdaniu: kod i układ testów są zielone i zgodne z K2–K8; FAIL wynika wyłącznie z dwóch tez w odpowiedziach obrony, które opisują zmiany w raporcie 14-operator-r2.md nieobecne w repo, oraz z jednej nieprawdziwej instrukcji w README (filtr `combat::`). Poprawki są dokumentacyjne.

## 1. Pomiary K1 na fc79a9dfd (kryteria z dispatchu i dopisku 14:45 UTC)

Dowody surowe: /tmp/claude-0/s/978716030049/scratchpad/fc-engine-r2-run/ (test.log, groups.log, list-merged.txt, k2/, clippy.log, cleanbuild.log).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K2: lista testów PO = PRZED po mapowaniu na dawne binarki, 0 różnic | `cargo test --locked --all-targets -- --list` (47 binarek) → mapowanie prefiks modułu → dawna binarka (benches/engine_modules włącznie) → 4846 wierszy; diff z zapisaną k2-r2-lista-PO-kanon: rc 0. Bez strażnika sha256 8c5c98b40c9a864bdd04c6486da8bf22001fdf5f95cc707acfdfcf23ca6d4f9a (zgodny z deklaracją operatora). Zapisana PRZED (k2-r2-lista-PRZED-wip-kanon) vs PO bez strażnika: diff rc 0. | spełnione (lista PRZED z artefaktu operatora, nie przebudowana przeze mnie) |
| K2: te same ignored | `#[ignore]` w tests/: HEAD 2, 794246a09 2, tests/suites 0. Wynik PO: 2 ignored; PRZED: 2 ignored (dane operatora). | spełnione |
| K2: zero usuniętych, dodanych, osłabionych testów; treść testów bez zmian | `git diff --name-status 794246a09 HEAD -- rust-port/engine/tests rust-port/engine/src`: wyłącznie status A (suite_guard.rs, tests/suites/*). Zero M, zero D. | spełnione |
| K3: wynik PO = PRZED | Pełny bieg fc79 (`cargo test --locked --all-targets --no-fail-fast`): TEST_RC=0, 47 binarek, suma passed 4844, failed 0, ignored 2. PRZED (operator, ta sama maszyna): 4837/0/2. Różnica 7 = testy strażnika. | spełnione |
| K3: znany czerwony edge_tax_for_work_amount_bitexact | Przechodzi na fc79 (pełny bieg, 0 failed). Poprawka 9f0fa1973 jest w 794246a09 i w fc79. Wyjątek nie jest potrzebny. | spełnione |
| K4: stan współdzielony zidentyfikowany i zostawiony w osobnych binarkach | Grep statics/atomics/thread_local/set_var/available_parallelism w src i tests. Wynik: patrz ustalenia 4 i 3 w sekcji 2–3. Standalone: p6_repin_wojna_d_nav (OVERRIDE), p6_m07a_grow (env CIV_RIVER_PROFILE), p4_417a (liczba wątków). | spełnione co do izolacji; opis w raporcie niekompletny (ustalenie 3) |
| K4: 3 kolejne zielone biegi pełnego zestawu lub grup | Mój pełny bieg (0 failed); mój bieg 12 grup (`--test suite_g01..g12 --no-fail-fast`): rc 0 ×12, suma 4306/0/2. Operator: pełny + 2 biegi grup na tym samym kodzie Rust (diff 5f6a2b974..fc79a9dfd dotyczy tylko README i generate.py). | spełnione (2 moje + 2 operatora) |
| K5: parity_suite pozostaje osobnym targetem o tej samej nazwie | Cargo.toml [[test]] name = "parity_suite"; .github/workflows/rust-engine.yml:74 i :184 `cargo test --locked --test parity_suite`. | spełnione |
| K5: inne nazwy targetów w workflow, skryptach i dokumentach sprawdzone | Skan `--test X` poza dyspozycje/ i rust-port/renderer/: 25 nazw, każda to istniejący cel (0 niedopasowań). Skrypty mutacji (p6_m07b2/b3/b4/b_*, p6_harness_mutacje.sh, p6_combat_nan_inf_mutacje.sh) wołają wyłącznie cele STANDALONE. Dokumenty dyspozycje/rust-port: 62 pliki, 206 linii z `--test `, historyczne, nieedytowane. | spełnione |
| K5: README/komentarz: jak uruchomić testy jednego dawnego pliku | README:8 `cargo test --locked --test suite_g01 <stem>::`. Dla stemu `combat` filtr jest nieprawdziwy: `-- combat::` daje 13 testów, w tym 6 z data_units_combat::. Z `-- combat:: --skip data_units_combat::` daje 7 (wszystkie combat::). Inne stemy: brak kolizji w obrębie grupy (sprawdzone dla 12 grup). | niespełnione dla stemu combat (ustalenie 1) |
| K6: strażnik czerwieni nowy niezarejestrowany plik z komunikatem i poleceniem naprawy | Sonda: tymczasowy tests/zz_probe_unregistered.rs → test real_tree_is_fully_registered FAILED z komunikatem „tests/zz_probe_unregistered.rs nie ma rejestracji (…) naprawa: python3 tests/suites/generate.py (z katalogu rust-port/engine)”. Plik usunięty; po usunięciu 7/7 ok. | spełnione |
| K6: test strażnika w obie strony | 7 testów: guard_accepts_consistent_layout, 5× guard_rejects_*, real_tree_is_fully_registered. Wynik 7/7. | spełnione |
| K7 (DECYZJA-1 z dopisku): krok testów w CI co najmniej 1,5× krótszy niż 1779 s (Linux) i 3345 s (Windows) | GitHub API: run 51319405355 (3e55584ee, success): „All engine targets” 1779 s / 3345 s. Run 51350733561 (ecfcb2ee7, failure): 919 s / 1486 s. Stosunek 1,94× / 2,25×. Pomiar dotyczy ecfcb2ee7, nie fc79a9dfd (patrz sekcja 4). | spełnione na commicie ecfcb2ee7; na fc79a9dfd nie da się zmierzyć bez push |
| K7: target mniejszy | Target po pełnym buildzie fc79: 1,5 GB (du). PRZED 3,7 GB (dane operatora, nie powtórzone). | spełnione |
| K7: koszt przebudowy po edycji jednego pliku zmierzony i opisany | `touch tests/p6_m03_centers.rs` + `cargo test --locked --test suite_g06 --no-run`: 11,3 s real, 22,8 s user (druga próba, obciążenie ok. 3,4). Pierwsza próba 4 min 03 s (przebudowa lib pod obciążeniem). README podaje 22 s (pomiar R1 pod obciążeniem), czyli wartość konserwatywna. PRZED 2,7 s nie powtórzone. | spełnione (README opisuje koszt) |
| K7: build od zera w tych samych warunkach | Lokalnie fc79, `cargo test --locked --all-targets --no-run`, prywatny target, CARGO_INCREMENTAL=0: real 472,5 s, user 1204,7 s, rc 0 (obciążenie 3,5–6,5, równolegle cudze tematy). Operator: PO 16m03s, PRZED 18m28s przy innym obciążeniu. Nie porównywalne bezpośrednio, dlatego brak wyniku „3×” (cel 3× został zastąpiony przez DECYZJA-1). | nie da się porównać w tych samych warunkach; brak dowodu „3×”, ale DECYZJA-1 tego nie wymaga |
| K7: bieg nie wolniejszy | CI: krok testów PO krótszy (919/1486 s vs 1779/3345 s). Lokalnie: pełny bieg fc79 real 897 s (obciążenie zmienne); PRZED 2657 s (operator, inne obciążenie). Porównanie lokalne nie jest czystym pomiarem. | spełnione wg CI; lokalnie nierozstrzygalne |
| K8: cargo fmt --check | `cargo fmt --all -- --check`: rc 0. | spełnione |
| K8: clippy --all-targets -D warnings | `cargo clippy --locked --all-targets -- -D warnings`: rc 0, 0 ostrzeżeń. | spełnione |
| K8: MSRV, jeśli zadeklarowany | Brak rust-version w Cargo.toml i brak rust-toolchain. | nie dotyczy (MSRV to osobny temat D5-37) |
| K8: ścieżki działają na Windows (bez dowiązań, bez różnic wielkości liter) | git ls-files rust-port/engine tools (1836 plików): dowiązań 0, duplikatów wielkości liter 0, nazw non-ASCII 0, CR w tests/suites 0. Natywny Windows na układzie r2 nie uruchomiony. | częściowo: statycznie spełnione; natywny bieg wymaga CI po push |
| K9: CI rust-engine na gałęzi (Linux i Windows, czas względem 38/53 min) | Wymaga push. Brak autoryzacji. | nie da się zmierzyć w tej rundzie |
| R2-1: pliki testów z wip zarejestrowane; strażnik zielony; wyjątki z powodem | `python3 tests/suites/generate.py --check`: rc 0 („OK”). 602 pliki top-level = 33 standalone (z powodami w README) + 569 w 12 grupach (11×48 + 41). Strażnik 7/7. | spełnione |
| R2-2: K2 od nowa względem wip 794246a09 | Jak K2 powyżej. | spełnione |
| R2-3: pełny bieg na finalnym układzie: 0 failed | Pełny bieg fc79: 0 failed. | spełnione |
| R2-4: komentarz tools/clean-test-binaries.sh i test skryptu zielony | e928b6da4 zmienia komentarz o wyjątku flock (linie 26–27; „czeka na decyzję” → zaakceptowany wyjątek). Test: `bash tools/clean-test-binaries.test.sh` → 85 ok, 0 FAIL. Skrypt nie zawiera opisu liczby binarek (zob. sekcja 5). | spełnione |
| R2-5: instrukcja uruchamiania jednego pliku i dodawania nowego w raporcie | 14-operator-r2.md, blok „Dodanie nowego pliku testu” (kroki 1–5). Instrukcja dla stemu combat wymaga wyjątku (ustalenie 1). | spełnione z uwagą |
| R2-6: skrypty i workflow wołające `--test <nazwa>`: lista i dowód istnienia | Lista w 14-operator-r2.md; moja weryfikacja: każda nazwa jest celem w Cargo.toml (sekcja K5 powyżej). | spełnione |
| Bramka: tools/cargo-locked-check.mjs | `node tools/cargo-locked-check.mjs`: rc 0. | spełnione |
| Bramka: tools/rust-lint-coverage.mjs | `node tools/rust-lint-coverage.mjs`: rc 0 (pokryte=6, wyjątki=1 rust-port/spike-gpu-embed, brak=0). | spełnione |
| Bramka: testy node tools/*.test.mjs | `node --test tools/cargo-locked-check.test.mjs tools/rust-lint-coverage.test.mjs`: 31/31. | spełnione |
| Bramka: git diff --check | `git diff --check 794246a09 HEAD`: rc 0, czysto. | spełnione |
| Zakres = allowlista | `git diff --name-only 794246a09 HEAD` poza allowlistą: 0 plików. Cargo.toml: diff zawiera wyłącznie linie autotests i [[test]] (+ komentarze). | spełnione |

Nie da się zmierzyć w tej rundzie (z powodem): K9 (push), K7 na commicie fc79a9dfd (pomiar CI na ecfcb2ee7, a powtórzenie wymaga push), natywny Windows na układzie r2 (CI po push), PRZED ponownie (build wip i pełny bieg wymagałyby około 18 min budowy i około 45 min biegu pod obciążeniem; wartości PRZED pochodzą z artefaktów operatora). MSRV: nie zadeklarowano, więc nie dotyczy.

## 2. Orzeczenia per zarzut

1. [important] README: sekcja „Koszt przebudowy” — NAPRAW (wykonane w fc79a9dfd). Sekcja jest (README:14–21), liczby zgodne z odpowiedzią, generate.py --check rc 0, koszt przebudowy opisany. Zastrzeżenie: liczb PRZED nie powtórzyłem.

2. [nit] Commit pomiaru K7 — PRZYJMUJĘ identyfikację, ale odpowiedź jest niepełna: NAPRAW. Zweryfikowano przez API: 51319405355 = 3e55584ee (success), 51350733561 = ecfcb2ee7, czasy kroku zgodne. Pominięto: run 51350733561 zakończył się failure na OBU jobach (Linux exit 101, Windows exit 1) tym samym testem edge_tax_for_work_amount_bitexact (panic p6_repin_d_work_tax_edge.rs:40). Commit ecfcb2ee7 nie zawiera 9f0fa1973 (src/domain/work_tax.rs), obecnego w 3e55584ee i w bazie wip. Porównanie czasów przecina więc commity różniące się źródłem. Do README:20 i raportu trzeba to dopisać.

3. [nit] Stare nazwy `--test <stem>` — PRZYJMUJĘ, zdanie w README:12 jest i liczby się zgadzają (62 pliki, 206 linii). NAPRAW (częściowo): mapowanie „`--test <stem>` → `--test suite_gNN <stem>::`” jest nieprawdziwe dla stemu `combat` w suite_g01 (ustalenie 1 poniżej). Dla pozostałych stemów nie ma kolizji podciągu w obrębie grupy.

4. [nit] K4 — liczniki globalne — PRZYJMUJĘ identyfikację (zweryfikowano: src/bridge.rs:30 static NEXT_SESSION_GENERATION; src/domain/siege_battle_apply.rs:675 static NEXT_LIVE_KEY, fetch_add w :626; tests/bridge_contract.rs:1079–1146 porównuje wyłącznie wartości z tego samego biegu; brak odniesień do live_key w tests/). Odpowiedź twierdzi „K4 uzupełnione w raporcie”, ale 14-operator-r2.md nie zawiera NEXT_SESSION_GENERATION ani NEXT_LIVE_KEY (0 trafień). To fałszywa teza wobec artefaktu: NAPRAW (dopisać do raportu). Brakujące pozycje K4 (ustalenie 3).

5. [nit] Zakres allowlisty — PRZYJMUJĘ liczby (zweryfikowane: 794246a09..ee9298a8d = 24; ecfcb2ee7 = 19; fc79a9dfd = 2; pełny 3c1077c..HEAD = 404; Evaluator podał 374). Teza, że raport opisuje zakres jako delty, jest fałszywa: 14-operator-r2.md nie zawiera „794246a09..” ani „404”. NAPRAW (dopisać, ustalenie 4).

## 3. Ustalenia do naprawy (Operator, runda 3/5; tylko dokumentacja, bez zmian w kodzie testów, Cargo.toml i src)

1. README (rust-port/engine/tests/suites/README.md:8 i :12) oraz blok R2-5 w 14-operator-r2.md: dopisać wyjątek dla stemu `combat`: `cargo test --locked --test suite_g01 combat:: -- --skip data_units_combat::` (zweryfikowane: 7 testów; bez --skip: 13). README jest generowany przez funkcję render_readme w rust-port/engine/tests/suites/generate.py: zmianę wprowadzić w generatorze, potem `python3 tests/suites/generate.py`, a następnie `--check` ma dać rc 0. Ręczna edycja samego README zaczerwieni --check.

2. README:20 (render_readme) i 14-operator-r2.md: dopisać, że run 51350733561 zakończył się failure na obu jobach, jedynym czerwonym testem jest edge_tax_for_work_amount_bitexact (zielony na fc79, bo poprawka 9f0fa1973 jest w historii HEAD), commit ecfcb2ee7 nie zawiera 9f0fa1973 (src/domain/work_tax.rs), więc porównanie czasów dotyczy commitów różniących się źródłem.

3. 14-operator-r2.md, sekcja K4: wymienić z uzasadnieniem: NEXT_SESSION_GENERATION (src/bridge.rs:30; monotoniczny, asercje względne); NEXT_LIVE_KEY (src/domain/siege_battle_apply.rs:675, fetch_add :626; monotoniczny, brak asercji w tests/); OVERRIDE (src/domain/war_all_in_capital.rs:43, setter :46; jedyny zapis w tests/p6_repin_wojna_d_nav.rs:80 i :82, standalone); RIVER_PROFILE (src/domain/mapgen/rivers_a/profile.rs:36; zapis tylko przy CIV_RIVER_PROFILE=1; env ustawiany tylko w standalone tests/p6_m07a_grow.rs); thread_local (LIVE_SESSION src/domain/siege_battle_apply.rs:671, czyszczony w testach p4_1i6_dlugi i p4_407_fq_speed_bridge z g02, cache z kluczem live_key; LAKE_CACHE src/domain/freshwater.rs:163, klucz fingerprint; CENTROID_MEMO src/domain/mapgen/rivers_a/walk.rs:418, zakres scope); tests/p6_8i_pick.rs w g04 (available_parallelism, wyniki sortowane po indeksie, więc niezależne od liczby wątków). Thread-locale przy --test-threads=1 mogłyby przeciekać między testami tej samej binarki; cache są kluczowane, więc wynik się nie zmienia. Należy to napisać.

4. 14-operator-r2.md: dopisać zakres: „zakres allowlisty = delty tematu: 794246a09..fc79a9dfd = 24 pliki, wszystkie w allowliście; ecfcb2ee7 = 19; fc79a9dfd = 2; pełny git diff --name-only 3c1077c HEAD = 404 (merge wip i inne tematy, poza zakresem)”.

5. Opcjonalnie (bez wymogu biegu): w R2-3 dopisać, że 6 nieparsowanych wierszy na stronę nie wpływa na wynik, bo wszystkie testy w obu biegach dają ok lub ignored (PRZED 4837/0/2, PO 4844 minus 7 strażnika/0/2); równość statusów wynika z sum.

## 4. Uwagi do dispatchu (orkiestrator, nie artefakt)

- Dopisek 14:45 UTC mówi: „Wyniku Windows nie odczytano szczegółowo”. Nieprawda: job Windows (158645400604) zakończył się błędem na tym samym teście edge_tax (exit 1).
- R2-4 mówi o „opisie liczby binarek” w tools/clean-test-binaries.sh:26. W skrypcie nie ma takiego opisu. Zmiana e928b6da4 dotyczy komentarza o wyjątku flock. Sama zmiana jest poprawna i zgodna z 17-final-control-r2 tematu HARNESS-DYSK, ale opis w dispatchu jest niedokładny.

## 5. Sprzątanie

Target fc (1,5 GB) i worktree fc--ENGINE-BINARKI-20261223-r2 usunięte. Worktree operatora wt-testy-engine-binarki: dodany tylko ten plik raportu (nieskomitowany). Żadnych pushy, PR, merge, zmian w gra/.

RUNDY: 2/5. Werdykt FAIL. Następna runda: 3/5 (ten sam ID, ta sama gałąź). Limit 5 nie został zużyty.

NASTĘPNY KROK: Operator, runda 3/5: wykonać ustalenia 1–4 (dokumentacja; README przez generate.py; raport 14-operator-r2 lub nowy plik rundy 3). Ustalenie 5 opcjonalne. Po poprawkach: `python3 tests/suites/generate.py --check` rc 0, `cargo test --locked --test suite_guard`, `cargo fmt --all -- --check`, `git diff --check`. Następnie Evaluator r3 i Final Control r3.

DEPLOY/PUSH: NIE WYKONANO
