STATUS: PASS-WITH-NOTES (dwa wskazane testy zielone; kryterium "0 failed" dla calych suit NIE spelnione - to samo zrodlo bledu w innych testach poza allowlista)
DOMAIN: GAME
TEMAT: R-CLAUDE-TESTY-KONTRAKT-A-20261220
GOAL: 2 testy czerwone na parity-v2 zielone bez oslabiania i bez zmiany kodu produktu
ZMIANY/COMMIT: rust-port/engine/tests/bridge_contract.rs, rust-port/client/tests/advance_turn_cpu_snapshot.rs (commit w worktree op-k-wt, galaz claude-wip/testy-kontrakt-a). Cargo.lock (untracked, wygenerowany) NIE dodany.
Rozjazd (git log -S): render_session w generate_handler oraz "sessionGeneration is required" weszly w ebaae9e22 (CIV3-08); testy ostatnio zmieniane w 04e786472 (bridge_contract) i d310cdda0 (advance_turn_cpu_snapshot) - przed CIV3.
Test 1: asercja generate_handler![engine_command, render_session]; render_session = #[tauri::command] + fn nie-pub; dokladnie 2x #[tauri::command].
Test 2: CreateSession przez most -> sessionGeneration; potem *adapter_mut() = from_game(gra z reveal_all_land) (reveal nie da sie ustawic komenda: CreateSession/LoadGame go zeruja); GetRenderMap/GetRenderFrame z with_session_generation.
TESTY:
 - PRZED: bridge_contract::tauri_shell... FAILED (bridge_contract.rs:1330); client advance_turn_snapshot... FAILED; client `cargo test --locked --no-fail-fast`: 72 FAILED (log client-before.log).
 - PO: oba testy ok. bridge_contract 26/26 ok. client --locked --no-fail-fast: 70 FAILED (roznica = tylko ten test; pozostale 69-70 to engine_bridge_renderer, save_load_client, siege_battle_client - ta sama przyczyna "get_render_map: sessionGeneration is required", poza allowlista). Log client-after.log.
 - Engine `cargo test --no-fail-fast` calosc: NIE ukonczono (943 pliki testow, ciezkie testy mutacyjne p6_k5loop_wiring_a_pin >10 min; przerwano po ~246 binarkach). Do tego momentu 26 FAILED w p4_364_render_frame, p4_371_reselect, p4_save_load_bridge (ta sama przyczyna sessionGeneration, poza allowlista). Zielone: bridge_contract, p4_364_bridge_layers, p4_1i6_dlugi, p4_407_fq_speed_bridge, p6_k5loop_wiring_b, p6_zdobycie_miasta_a/b_bridge. Log engine-after-full.log.
 - Mutacja: usuniecie render_session z generate_handler w src-tauri/src/lib.rs -> tauri_shell... FAILED (bridge_contract.rs:1334, mutacja.log); po `git checkout` -> ok. lib.rs przywrocony.
 - git diff --check: czysto.
BLOKADY: Zalozenie dispatchu "tylko 2 testy czerwone" jest bledne: ~70 testow client + >=3 pliki testow engine (p4_364_render_frame, p4_371_reselect, p4_save_load_bridge, moze wiecej) czerwone z tej samej przyczyny sessionGeneration. Naprawa wymaga rozszerzenia allowlisty (decyzja orkiestratora; sugestia: wspolny helper tworzacy sesje/generation w testach). Cargo test engine w calosci nieukonczony w limicie czasu.
RUNDY: 1/5
NASTEPNY KROK: Evaluator; decyzja o rozszerzeniu zakresu (czesc A2: pozostale testy sessionGeneration) i o sposobie uruchamiania pelnego engine test (per-plik / pomijanie p6_k5loop_wiring_a_pin).
DEPLOY/PUSH: NIE WYKONANO
