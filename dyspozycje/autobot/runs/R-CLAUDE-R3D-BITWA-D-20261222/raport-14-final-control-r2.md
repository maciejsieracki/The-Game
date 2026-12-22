STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-D-20261222
GOAL: domknięcie sceny bitwy 3D wg uwag FC BITWA-C: BattleCamera jak web, playback walki (kolejność/czasy jak web), cienie wg jakości, komentarz decor.rs:32; emisja RenderLayersDto.battle tylko w render DTO (inaczej E).
ZMIANY/COMMIT: 520316ac5fb5e1a679ab5e585015659143388853 (claude-wip/r3d-bitwa-d); baza e84ec2d56 jest przodkiem (merge-base OK). 15 plików, +920/-63, wszystkie w allowliście (rust-port/renderer/src/**, rust-port/renderer/tests/**, src-tauri/src/gpu3d/**). Brak zmian w gra/ i engine.
TESTY (świeży worktree fc-...-r2 na 520316ac5, prywatny CARGO_TARGET_DIR, usunięty):
 - renderer bez gpu: 787 passed / 0 failed
 - renderer --features gpu: 860 / 0
 - clippy renderer --all-targets --features gpu -D warnings: czysto (błąd clone-on-Copy z r1 usunięty)
 - cargo fmt --check renderer i src-tauri: OK (r1 błąd kolejności importów usunięty)
 - src-tauri --features gpu3d --lib: 65 / 0 (w tym frames_advance_the_playback_clock)
 - git diff --check e84ec2d56..HEAD: OK
 Weryfikacja tez: F1 naprawione — BattleOverlay::tick (src-tauri/src/gpu3d/battle.rs:141-150) zwiększa BattleClock i woła play_until na tej samej scenie, runtime.rs woła tick co klatkę. Stałe zegara zgodne z web (pin 07d2fbd72 battleScene.ts:2551-2553: SPEED_STEPS, 16 ms, 100 ms). Liczby testów Evaluatora potwierdzone 1:1.
UWAGI (nie blokują): E — akcje/klatki walki z silnika nie płyną jeszcze do okna (sesja/playable poza allowlistą; wejście push_actions/push_frame gotowe). N1 — oświetlenie bitwy web_roblox zamiast zestawu z battleScene.ts:3439-3466 + brak ACES (osobny temat). N2 — clippy src-tauri: istniejący błąd MSRV engine/src/bridge.rs:34, poza tematem.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
