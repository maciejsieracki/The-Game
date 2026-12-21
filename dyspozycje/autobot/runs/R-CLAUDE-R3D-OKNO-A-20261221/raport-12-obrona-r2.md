STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OKNO-A-20261221
GOAL: okno 3D wgpu; runda 2: brak busy-loopa po nieudanym renderze
ZMIANY/COMMIT: pacing.rs (flaga render_failed, zerowana przez Resize na inny rozmiar i SessionChanged; plan() nie zwraca Redraw gdy flaga), runtime.rs (Err renderu -> state.render_failed()); 2 nowe testy pacing
TESTY: cargo test --features gpu3d --lib gpu3d: 17 passed, 0 failed
BLOKADY: brak
RUNDY: 2/5
NASTEPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
