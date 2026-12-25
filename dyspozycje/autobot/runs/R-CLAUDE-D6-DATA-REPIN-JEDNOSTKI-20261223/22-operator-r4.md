# R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223 — Operator, runda 4/5

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
GOAL: dane jednostek silnika zgodne z pinem web 07d2fbd72 (units.json, dane pochodne, wektory z generatorów uruchomionych na pinie), kryteria K1–K6 z dispatchu. Runda 4: naprawa ustaleń 1 i 2 Final Control; zarzut 3 zostaje dla decyzji człowieka.

ZMIANY/COMMIT:
- Commit kodu: 5226ed5a7 (gałąź claude-wip/d6-repin-jednostki, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-repin). Pliki (allowlista tematu, rust-port/engine/tests/**):
  - rust-port/engine/tests/p6_repin_jednostki.rs
  - rust-port/engine/tests/data_compliance.rs
- Commit tego raportu: osobny, po commicie kodu (SHA podany w wyniku Operatora).
- Nie zmieniano: rust-port/engine/data/units.json (identyczny z HEAD, sprawdzone `cmp` po teście na danych bazy), gra/, Cargo.toml (`python3 tests/suites/generate.py --check`: OK, bez regeneracji), rust-port/engine/data/derived/storage-caps.json, wektory q3/q5/q6/empirefood.
- Plik untracked `dyspozycje/autobot/runs/R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223/19-evaluator-r3.md` pozostawiony poza commitami (nie jest częścią tej rundy).

USTALENIA FINAL CONTROL (runda 3):
1. K5, test GetFieldPower — NAPRAWIONE. Dodano test `pin_get_field_power_command_matches_pin_values`. Wywołuje `EngineCommand::GetFieldPower { unit_ids: [1] }` przez `EngineBridge` (`CivEngineAdapter::from_game`). Jednostka gracza (id 1) ustawiona na Falangę albo Procarza przez `replace_unit_with_defs` z tabelą `production_replace_defs_for_civ("rzymianie", "niski", Difficulty::Normal)`, tak jak w `tests/p6_unit_replace_defs.rs`. Asercja, że `battles_survived` jest None (brak weterana). Oczekiwane `fieldPower.total`: Falanga 58.5, Procarz 16.0. Most włączony przez `#[path = "../src/bridge.rs"]`, tak jak w `tests/bridge_contract.rs` i `tests/p4_407_fq_speed_bridge.rs`. Docstring pliku zaktualizowany (zdanie „sama komenda GetFieldPower NIE jest wołana” usunięte). Zawężenie docstringu nie zostało użyte jako naprawa.
2. K6, `tests/data_compliance.rs:838` — NAPRAWIONE. Komentarz zmieniony z „N2 = 120” na „N2 = 122”. Sprawdzone na tabeli: 29 wierszy `RT_PINNED_NORMALIZATIONS`, suma N1 = 1202, N2 = 122.
3. Zarzut 3 (pin q5/q6/empirefood, dodatkowo q3) — NIE ZMIENIANE, DO DECYZJI CZŁOWIEKA zgodnie z ustaleniem FC. Operator nie rozstrzyga i nie regeneruje wektorów. Fakty z FC nie były ponownie badane w tej rundzie.
4. Ustalenie poza tematem (storage-caps.json) — NIE ZMIENIANE. Plik nietknięty, poza zakresem.

TESTY:
- Narzędzia: CARGO_TARGET_DIR w worktree (`.target`, usunięty po bramkach), CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_BUILD_JOBS=2. Toolchain domyślny 1.97.0, dodatkowo 1.100.1 (CI).
- Nowy test nie ma własnego targetu (`autotests = false`; plik należy do grupy `suite_g09` wg generatora). Uruchomienie: `cargo test --locked --test suite_g09 p6_repin_jednostki::`. Wynik 1.97.0: 41 passed, 0 failed. Filtr łapie też 35 testów wewnętrznych `src/bridge.rs`, które `#[path]` wciąga do modułu (to samo zjawisko w `p4_407_fq_speed_bridge.rs`). Pięć testów `pin_*` zielonych.
- Ten sam zestaw na 1.100.1 (`cargo +1.100.1 test --locked --test suite_g09 p6_repin_jednostki::pin_`): 5 passed, 0 failed.
- Czerwony na danych bazy: `units.json` z 97671f26c podmieniony tymczasowo, potem przywrócony (`cmp` z HEAD: identyczny). Wszystkie 5 testów `pin_*` FAILED. Nowy test: `GetFieldPower Falanga` — left 52.5, right 58.5. Asercja Falangi przerywa pętlę, więc Procarz nie był sprawdzany na danych bazy.
- Pełny `cargo test --locked --no-fail-fast` w rust-port/engine (1.97.0): exit 0; 52 binarki z `test result: ok`, 0 FAILED.
- `cargo clippy --locked --all-targets -- -D warnings`: exit 0.
- `cargo fmt --check` na dwóch zmienionych plikach: exit 0.
- `git diff --check`: zmiany tematu czyste (oba pliki i cały diff przed commitem).
- `python3 tests/suites/generate.py --check`: OK.
- `node tools/bramki-przed-push.mjs --base 97671f26c7706f0eb3f77bb3266debd499d751a7` (bez `--pelne`): kod 1, WYNIK CZERWONA.
  - ZIELONE (10): bramki-testy, i18n-kod-en, cargo-locked, apt-install-test, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine (423 s), frontend-v2-typecheck, engine-inputs-clippy.
  - CZERWONA (1): git-diff-check (kod 2). Trailing whitespace w `dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223/10-operator-r1.md` (linie 124, 135, 146, 149 i dalsze). Plik wprowadzony commitem `04feac2dc` (temat R3D-D1), który wchodzi do zakresu bazy przez dołączony wip. To nie jest skutek tej rundy ani tego tematu, a plik jest poza allowlistą. Nie naprawiano. Diff tego tematu jest czysty.
  - NIE SPRAWDZONO (1): actionlint, brak narzędzia w środowisku.
  - NIE URUCHOMIONO (długie, bez `--pelne`): bridge-contract-cjs, engine-clippy, engine-testy, view-model-clippy, client-clippy, i18n-clippy, i18n-testy, renderer-clippy, renderer-testy, src-tauri-clippy. Tylko CI: bridge-contract.yml, frontend-v2.yml, rust-engine.yml, rust-renderer.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Pełny test i clippy engine wykonano ręcznie powyżej.
  - Uwaga skryptu: crate rust-port/spike-gpu-embed bez bramki kodowej (poza workflow).

BLOKADY:
- DO DECYZJI CZŁOWIEKA: zarzut 3 (pin q5/q6/empirefood, q3), patrz ustalenie 3.
- Czerwona bramka git-diff-check odziedziczona z zakresu wip (commit 04feac2dc, temat R3D-D1). Wymaga decyzji właściciela: naprawa w temacie R3D-D1 albo akceptacja. Operator nie zmienia tego pliku w tym temacie.
- actionlint nieuruchomiony (brak narzędzia).

RUNDY: 4/5 (zużyte 4; ostatni werdykt: Final Control r3 — dwa ustalenia do naprawy, zarzut 3 do decyzji; w tej rundzie naprawiono ustalenia 1 i 2).

NASTĘPNY KROK: Evaluator (runda 4) na commit kodu 5226ed5a7 i na commit tego raportu, potem Final Control. Przed READY_FOR_DEPLOY wymagane decyzje człowieka: (a) zarzut 3 (wektory q3/q5/q6/empirefood), (b) odziedziczona czerwona bramka git-diff-check.

DEPLOY/PUSH: NIE WYKONANO.
