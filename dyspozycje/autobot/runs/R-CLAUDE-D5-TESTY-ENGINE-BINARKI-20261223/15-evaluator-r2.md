# 15-evaluator-r2 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: Pełny zestaw testów silnika buduje się i biegnie w kilku–kilkunastu binarkach, z tą samą listą testów i asercji, wyraźnie szybciej niż przed zmianą.
RUNDA: 2/5 (oceniany commit ee9298a8d709c48d74b8f390061b4f5ae614810d, gałąź claude-wip/d5-testy-engine-binarki)

## ZMIANY/COMMIT

Ewaluator nie zmienia kodu i nie commituje. Worktree oceny (detach na ee9298a8) usunięty wraz z katalogiem .target. Zakres sprawdzony:
- runda 2 (delta 794246a09..ee9298a8d): 24 pliki, wszystkie w allowliście. Cargo.toml zmieniony wyłącznie w autotests = false, komentarzach i bloku [[test]] między znacznikami BEGIN/END GENERATED. Zero zmian treści tests/*.rs poza tests/suites/ i suite_guard.rs. tools/clean-test-binaries.sh: tylko komentarz.
- commit tematu ecfcb2ee7 (runda 1): 19 plików, wszystkie w allowliście.
- Uwaga o bazie z dispatchu (3c1077c): pełny diff względem 3c1077c ma 374 pliki spoza tematu (src/, .github/, inne tematy wniesione przez merge wip w 524ab18c6). To nie są zmiany tego tematu; kontrola allowlisty ma dotyczyć delt tematu (patrz finding 5).

## TESTY

Wykonane przez Ewaluatora na własnym worktree (detach ee9298a8), CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach:

- K2 (lista testów PO): `cargo test --locked --all-targets` zbudowany, 47 binarek wykonywalnych. Lista z binarek (nazwa testu przez prefiks modułu grupy na dawną nazwę binarki): 4846 wierszy, posortowana, identyczna (cmp) z artefaktem operatora k2-r2-lista-PO-kanon.tsv.gz.
- K2 (PRZED): artefakt operatora k2-r2-lista-PRZED-wip-kanon.tsv.gz (4839 wierszy) NIE został wygenerowany ponownie (wymagałby kolejnego pełnego buildu wip). Kontrola strukturalna: 602 unikalne binarki PRZED = 601 plików testowych wip + civ_engine, zgodnie z `git ls-tree` tests/ na 794246a09 (601 plików .rs bez suites). Porównanie PRZED vs PO po kluczu (binarka, nazwa): różnica wyłącznie 7 testów suite_guard (guard_accepts_consistent_layout, guard_rejects_unregistered_new_file, guard_rejects_stale_standalone_registration, guard_rejects_stale_group_member, guard_rejects_group_without_cargo_target, guard_rejects_double_registration, real_tree_is_fully_registered). Zero utraconych, zero dodanych poza nimi.
- K3 (wynik): `cargo test --locked --all-targets --no-fail-fast` EXIT 0; łącznie passed 4844, failed 0, ignored 2 (te same dwa co PRZED: p6_order_lane::e2e::dump_tick1_econ_for_web_generator, playable_map_generation::pomiar_czasu_createsession_i_rozmiaru_odpowiedzi). Liczba wierszy `... ok` w logu = 4844. edge_tax_for_work_amount_bitexact: ok (błąd znany z CI ecfcb2ee7 jest usunięty przez 9f0fa1973, który jest w gałęzi, ale nie był w commicie CI). Real 17m57s, user 33m24s, przy obciążeniu maszyny (load 4–22, inne tematy). Porównanie PRZED jako czasu nie jest pomiarem K7.
- K4: cztery kolejne zielone biegi na finalnym układzie: trzy z operatora (pełny + 2×grupy) i mój pełny bieg na ee9298a8. Brak zmian kodu między nimi.
- K5: `parity_suite` istnieje jako samodzielny [[test]] (rust-port/engine/Cargo.toml) i jest użyty w .github/workflows/rust-engine.yml (kroki 74 i 184). Wszystkie `--test <nazwa>` z rust-port/engine (skrypty mutacji, tests/suites/README.md, generate.py) mają cel [[test]]. Ścieżka jednego dawnego pliku (`cargo test --locked --test suite_gNN <stem>::`) i README są w tests/suites/README.md.
- K6: suite_guard: 7 testów (6 scenariuszy negatywnych i pozytywnych na sztucznych układach + real_tree_is_fully_registered) zielone w pełnym biegu. generate.py --check: OK (exit 0).
- K7 (czas, CI, weryfikacja z API GitHub, znaczniki czasu kroku „All engine targets”):
  - PRZED, run 51319405355 (head 3e55584ee): Linux 1779 s, Windows 3345 s.
  - PO, run 51350733561 (head ecfcb2ee7, layout rundy 1, NIE ee9298a8): Linux 919 s (1,94×), Windows 1486 s (2,25×).
  - Dopisek w 00-dispatch.md wymaga 1,5× i wszystkie krótsze, więc wynik spełnia próg. Run był czerwony (edge_tax, patrz K3); liczony jest czas kroku.
  - Target: 1,5 GB PO vs 3,7 GB PRZED (pomiar lokalny operatora, runda 1; nie powtarzany).
  - Koszt przebudowy po edycji jednego pliku testu: 2,7 s PRZED vs 22 s PO (pomiar operatora, 10-operator-r1.md:49). NIE jest opisany w tests/suites/README.md (patrz finding 1).
- K8: `cargo fmt --all -- --check` rc 0. `cargo clippy --locked --all-targets -- -D warnings` EXIT 0, 0 ostrzeżeń. Engine nie deklaruje rust-version, więc MSRV nie dotyczy. Windows: wspólny układ grup przeszedł kompilację i bieg na Windows w CI ecfcb2ee7 (336 passed w binarce grupy; jedyny czerwony to edge_tax). Brak dowiązań symbolicznych w rust-port/engine (git ls-tree).
- Bramki pomocnicze: `git diff --check` rc 0; `node tools/cargo-locked-check.mjs` rc 0 (naruszeń=0), `node --test tools/cargo-locked-check.test.mjs` 18/18; `node tools/rust-lint-coverage.mjs --root .` rc 0 (pokryte=6, brak=0), `node --test tools/rust-lint-coverage.test.mjs` 13/13; `bash tools/clean-test-binaries.test.sh` 85 ok, 0 FAIL.
- Referencje nazw (R2-6): wszystkie `--test` z skryptów i workflow w rust-port/engine i .github mają cel. Odniesienia do nazw zgrupowanych znajdują się wyłącznie w historycznych logach dyspozycje/rust-port/** (finding 3) i w crate'ie renderer (inny crate, poza zakresem).

## BLOKADY

1. Finding 1 (README bez opisu kosztu przebudowy) — wymagany dopiskiem K7; do naprawy przez Operatora.
2. K9 (push, CI na gałęzi, porównanie z 38/53 min): NIE WYKONANO. Ewaluator nie pushuje; wymaga osobnej autoryzacji.
3. Windows: test natywny tylko przez CI ecfcb2ee7 (nie ee9298a8).

## RUNDY

2/5. Werdykt rundy 1: DECISION_REQUIRED (K7, rozstrzygnięty dopiskiem 14:45 UTC w 00-dispatch.md). Werdykt rundy 2: FAIL (finding 1). Limit 5 nie został zużyty.

## NASTĘPNY KROK

Operator, runda 3 (ten sam ID, ta sama gałąź): naprawić finding 1 (sekcja kosztu w tests/suites/README.md), pozostałe findings 2–5 opisać w raporcie. Potem Evaluator r3 i Final Control. Integracja wyłącznie przez orkiestratora po Final Control.

DEPLOY/PUSH: NIE WYKONANO

## FINDINGS

1. [important, defenseNeeded] rust-port/engine/tests/suites/README.md (brak sekcji): dopisek 2026-12-23 14:45 UTC w 00-dispatch.md wymaga, by koszt przebudowy po zmianie jednego pliku testu był „zmierzony i opisany w README (22 s zamiast 2,7 s przyjęte)”. README nie zawiera tych liczb. Poprawka: dodać sekcję „Koszt przebudowy” z wynikami PRZED 2,7 s (1 binarka) i PO 22 s (przebudowa grupy ~50 modułów + link), rozmiarem targetu 1,5 GB vs 3,7 GB, uzasadnieniem 12 grup i czasami CI (919 s / 1486 s vs 1779 s / 3345 s, z podaniem commitów i run ID).
2. [nit] Dowód K7 dotyczy commitu ecfcb2ee7 (run 51350733561), nie ee9298a8. Różnica to runda 2 (przesunięcie modułów między g04–g12 i p6_d4_start_hex). Liczby zweryfikowane z API GitHub. Poprawka: w raporcie wskazać commit pomiaru; ponowny pomiar na finalnym commicie dopiero po osobnej autoryzacji push (K9).
3. [nit] K5 dotyczy dokumentów: w dyspozycje/rust-port/** (ok. 60 plików, np. dyspozycje/rust-port/p6/P6-M02-PARAMETRY-NOWEJ-GRY.md:240 `--test p6_m00_skeleton`, dyspozycje/rust-port/p4/P4-27-SCENE-UNIFY.md) nadal są stare nazwy `--test <stem>`. Raport operatora sprawdził tylko rust-port/engine, .github i tools. Poprawka: w raporcie wprost stwierdzić, że są to historyczne logi (bez edycji), i dodać jedno zdanie w tests/suites/README.md, że stare nazwy plików w logach odpowiadają sekcji „Grupy”.
4. [nit] K4 nie wymienia współdzielonych liczników procesowych, które po zgrupowaniu są wspólne dla plików w jednej binarce: src/bridge.rs:30 (NEXT_SESSION_GENERATION) i src/domain/siege_battle_apply.rs:675 (NEXT_LIVE_KEY). Ewaluator nie znalazł testu asertującego bezwzględne wartości tych liczników (grep po tests/), a cztery zielone biegi potwierdzają brak zależności. Poprawka: dopisać je do sekcji K4 w raporcie z tym uzasadnieniem.
5. [nit] Raport powinien jednoznacznie podać, że kontrola allowlisty dotyczy delt tematu (794246a09..ee9298a8d i ecfcb2ee7), a nie pełnego diffu względem bazy 3c1077c, który zawiera 374 pliki wniesione przez merge wip (524ab18c6 i inne tematy). Bez tego Final Control może zgłosić fałszywy FAIL zakresu.
