# 16 OBRONA r2 — R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A)
GOAL: odpowiedzieć na zarzuty 1–3 Evaluatora r2 (`15-evaluator-r2.md`) na tym samym ID i gałęzi `claude-wip/d6-marsz-bitwa`; baza f28546add.
ZMIANY/COMMIT:
- `b71f82d8f` — test K1 w `rust-port/engine/tests/p6_marsz_bitwa.rs` (+36 linii): stała `SPOTTER` (linia 33) i nowy test `k1_segment_ends_two_hexes_from_visible_target_keeps_plan_without_battle` (fn w linii 214). Allowlista: tylko `tests/**` (test K1). Brak zmian w `src/`, `gra/`, render, mapgen, `WERSJE.md`.
- Commit tego raportu (`16-obrona-r2.md`) — SHA w polu `commit` odpowiedzi.
- Kod produkcyjny nie zmieniony. Warunek `attack_pending` (`rust-port/engine/src/domain/playable_movement.rs:754-763`) zostaje jak był; luką był test, nie kod.
- Pliki `11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md` są nieśledzone w worktree; nie dodawane do commita (nie są wytworem tej obrony).

ODPOWIEDZI NA ZARZUTY EVALUATORA r2:

1. PRZYJMUJĘ — poprawka: nowy test `k1_segment_ends_two_hexes_from_visible_target_keeps_plan_without_battle` (`p6_marsz_bitwa.rs:214-241`). Jednostka z ruchem 1 na x=0 wykonuje segment do x=1, cel stoi na x=3 (dystans 2 po dojściu). Cel jest widoczny przy zamówieniu tylko dzięki zwiadowcy `SPOTTER` na x=5 (zasięg 2 sięga x=3); jednostka na x=0 go nie widzi (`units.json`, Wojownik, „Widok pola”: 2; cel na odległości 3). Oczekiwane i sprawdzone: brak bitwy (`field_battle().is_none()`), jednostka przesunięta na x=1 z ruchem 0, plan z celem (`planned_marches.len() == 1`, `march_attack_targets[MOVER] == TARGET`) zostaje.
   - Wynik: `cargo +1.100.1 test --locked --test suite_g08 p6_marsz_bitwa` → 27 passed, 0 failed (przed: 26).
   - Mutacja: w `playable_movement.rs:763` `hex_distance(last.0, last.1, tq, tr) <= 1` zamienione na `true`. Wynik: 26 passed, 1 failed; padł dokładnie nowy test, panika `tests/p6_marsz_bitwa.rs:220:5` (asercja „distance 2 after the segment: no battle”). Plik przywrócony z kopii; `git diff` na `playable_movement.rs` pusty.
   - Przypadek „cel niewidoczny przy dojściu” NIE ZBUDOWANY, bo w tym modelu jest nieosiągalny dla dystansu ≤1. Dowody: (a) widoczność to dysk o promieniu zasięgu wokół jednostek gracza bez blokady terenu (`state.rs:922-935` `add_disc` sprawdza tylko `map.contains`); (b) zasięg Wojownika to 2 (`data/units.json`, „Widok pola”: 2); (c) po dojściu pozycja jednostki jest aktualizowana (`playable_movement.rs:744` `unit.position = to;`) przed obliczeniem widoczności (`:750` `let visible = {`). Cel na dystansie ≤1 od dojechanej jednostki zawsze leży w jej dysku, więc gałąź „niewidoczny” przy dystansie ≤1 nie występuje. Dla dystansu >1 wynik to „brak bitwy”, co pokrywa test wyżej.

2. PRZYJMUJĘ — czerwień zachowania na bazie 59b222ed pokazana harnessem, który się kompiluje na API tej bazy. Harness: kopia `rust-port/` z `git archive 59b222ed` w `/tmp/claude-0/s/681008379446/scratchpad/d6-base/rust-port/engine/tests/k1_red_base.rs` (+ wpis `[[test]]` w `Cargo.toml` kopii, bo baza ma `autotests = false`). Poza repo, nie commitowany (czerwony test w suite byłby wadą). Test używa wyłącznie API bazy (`move_unit_with_attack`, `planned_marches`, `march_attack_targets`).
   - Wynik na bazie: `cargo +1.100.1 test --test k1_red_base` → **FAILED** na asercji, nie na kompilacji: `panicked at tests/k1_red_base.rs:81:5: K1: plan with force cleared on attack arrival`. Baza po dojściu na dystans 1 zostawia plan marszu (ustawia tylko `attack_pending`).
   - Zakres pokrycia (uczciwie): kryterium K1 ma dwie połowy — „plan z force skasowany” i „otwiera się oczekująca bitwa w polu”. Na bazie druga połowa nie ma obserwowalnego odpowiednika (brak modułu `field_battle`), więc czerwień pokazuje tylko pierwszą. Odpowiednik na gałęzi tematu, `k1_target_in_reach_after_march_opens_battle_and_clears_plan`, przechodzi (27/27 p6).

3. PRZYJMUJĘ — uruchomione bramki (wszystkie EXIT 0, logi w `/tmp/claude-0/s/681008379446/scratchpad/gates-r2/`):
   - silnik, toolchain 1.100.1: `cargo fmt --all -- --check`; `cargo clippy --locked --all-targets -- -D warnings`; `cargo test --locked --all-targets --no-fail-fast` → passed 5755, failed 0, ignored 8.
   - silnik, toolchain 1.97.0: `cargo test --locked --all-targets --no-fail-fast` → passed 5755, failed 0, ignored 8.
   - `python3 tests/suites/generate.py --check` → OK (grupy, Cargo.toml i wektory K3 zgodne z generatorem).
   - src-tauri (civ-desktop), 1.100.1: `cargo fmt --check`; `cargo clippy --locked --all-targets -- -D warnings`; `cargo clippy --locked --all-targets --features gpu3d -- -D warnings` → EXIT 0 każda.
   - src-tauri (civ-desktop), MSRV 1.88.0: `cargo +1.88.0 check --locked` → EXIT 0.
   - client, 1.100.1: `cargo fmt --check`; `cargo clippy --locked --all-targets -- -D warnings` → EXIT 0.
   - frontend-v2: `node --test` na 79 plikach `*.test.mjs` → 737 testów, 736 pass, 0 fail, 1 skipped; `npm run typecheck` (tsc --noEmit) → EXIT 0.
   - `node tests/bridge_contract.cjs` → „tauri shell behavioral probe: PASS”, „bridge contract tests: PASS”.
   - Preflight szybki `node tools/bramki-przed-push.mjs --base FETCH_HEAD` na `b71f82d8f` → EXIT 0; zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy.
   - CI-pending (nie uruchomione lokalnie, z powodem): toolchain 1.97.0 dla src-tauri i client (uruchomiony tylko dla silnika w tej rundzie); MSRV 1.88.0 dla view-model, i18n i client (wykonane przez Evaluatora r2, EXIT 0; nie powtarzane); renderer-clippy, renderer-testy, view-model-clippy, i18n-clippy, i18n-testy (poza listą dispatchu, uruchamia CI); harnessy Playwright/Chromium (`harness:mapa-duza`, `harness:newgame`, poza listą dispatchu); tauri-gpu3d, tauri-windows, tauri-windows-check, parity natywna Windows (wymagają GPU lub runnera Windows).
   - Usuwanie katalogu target: po każdej grupie bramek (engine 1.100.1, engine 1.97.0, src-tauri, client) oraz po preflight; stan końcowy: brak `.target` w worktree.

BLOKADY: brak blokad kodowych. Pozycje CI-pending wymienione przy zarzucie 3.

RUNDY: 2/5 (obrona r2; zarzuty 1–3 wykonane na tym samym ID).

NASTĘPNY KROK: Final Control r2 (ten sam ID, gałąź `claude-wip/d6-marsz-bitwa`, commit raportu obrony).

DEPLOY/PUSH: NIE WYKONANO

UWAGI (nie blokują, bez zmian w tej rundzie):
- Komunikat statusu po angielsku w `playable_movement.rs` (ok. linii 766, „Unit {unit_id} reached the attack target.”) i w `field_battle.rs` zostaje, zgodnie z regułą kodu po angielsku z dispatchu; sąsiednie statusy silnika są po polsku. Decyzja dla Final Control albo właściciela (nie jest numerowanym zarzutem).
- Przypadek „cel niewidoczny przy dojściu” nieosiągalny w modelu (dowód przy zarzucie 1); nie jest luką testową.
