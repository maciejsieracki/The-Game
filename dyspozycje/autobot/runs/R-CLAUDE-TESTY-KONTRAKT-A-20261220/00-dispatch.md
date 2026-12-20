# Dispatch — R-CLAUDE-TESTY-KONTRAKT-A-20261220 (część A z 2) · runda 1/5
Źródło: bramka cargo test przed FF parity-v2 (`dyspozycje/autobot/runs/R-CLAUDE-NATIVE-HARNESS-B-20261220/RAPORT.md`, logi cargo-test-*.log). Modele: SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = <SHA commitu tego dispatchu> (parity-v2 = 3c9696e87).
GOAL: dwa testy czerwone już na parity-v2 przechodzą, bez osłabiania tego, co sprawdzają, i bez zmiany kodu produktu (testy nie nadążyły za CIV3: dodanie `render_session` i wymaganego `sessionGeneration`):
1. `rust-port/engine/tests/bridge_contract.rs:1330` `tauri_shell_wires_the_same_command_and_event_contract` — oczekuje `generate_handler![engine_command]`, a `src-tauri/src/lib.rs:245` ma `generate_handler![engine_command, render_session]`. Zaktualizuj asercję do faktycznego kontraktu (oba polecenia; sprawdź też, czy test powinien pilnować `render_session` jako `#[tauri::command]` nie-`pub`, analogicznie do engine_command).
2. `rust-port/client/tests/advance_turn_cpu_snapshot.rs:16` — `get_render_map: sessionGeneration is required`. Przekaż poprawne `sessionGeneration` z utworzonej sesji (wzorzec z innych testów/klienta), zachowując porównanie snapshotu z wejściami CPU.
Ustal (git log -S) w raporcie, którymi commitami testy się rozjechały.
ALLOWLISTA: te dwa pliki testów. Zakaz: kod produktu (src-tauri/src, rust-port/*/src), gra/, golden.
Kryteria końca: `cargo test` w rust-port/engine (bez --locked; nie commituj wygenerowanego Cargo.lock) i `cargo test --locked` w rust-port/client — 0 failed; mutacja (usunięcie render_session z generate_handler w kopii roboczej, potem przywrócenie) daje czerwony test 1 — pokaż; `git diff --check`. Env: `CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
Część B: Cargo.lock dla engine/view-model (żeby `--locked` działało) — osobna decyzja.
