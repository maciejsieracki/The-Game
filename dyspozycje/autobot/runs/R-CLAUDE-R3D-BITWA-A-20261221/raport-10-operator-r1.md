STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-A-20261221
GOAL: animacje jednostek na mapie 3D jak web (ruch między heksami; atak jeśli web go ma), czysta logika czasu w rust-port/renderer.
ZMIANY/COMMIT: 43cf7bf8e6a846f2b1daa8814da204335fe0b46e (gałąź claude-wip/r3d-bitwa-a)
- rust-port/renderer/src/map_units/move_anim.rs (nowy): ANIM_SEG_DUR=0.14, MAX_FRAME_DT=0.1, frame_dt, MoveAnimation (new/from_path/advance/position/apply/advance_and_apply), MoveAnimStep, trait TokenPositionSink (impl dla MapUnitRenderer -> set_token_world_position).
- rust-port/renderer/src/map_units/mod.rs: `pub mod move_anim;`
- rust-port/renderer/tests/map_units_move_anim.rs (nowy, 5 testów).
MAPA WEB -> RUST (pin 07d2fbd72):
- main.ts:31001 ANIM_SEG_DUR=0.14 -> move_anim::ANIM_SEG_DUR
- main.ts:31373-31420 startAnimatedMove (punkty = getTokenPlacement start + ścieżka, movingStackIds) -> MoveAnimation::from_path (MapUnitRenderer::token_placement)
- main.ts:44060 dt=min(now-prev,0.1) -> frame_dt
- main.ts:44073-44104 t+=dt/SEG, pomijanie segmentów, koniec gdy seg>=len-2 && t>=1 -> advance -> Finished
- main.ts:44205-44224 lerp liniowy p0+(p1-p0)*clamp(t,0,1), cały stos -> position/apply
- Animacja ataku: web jej NIE MA na mapie strategicznej (atak -> preBattle/battleScene = część B / crate::battle). Ruchy AI w webie bez animacji (snap przez sync). Nic nie wymyślono.
TESTY:
- PRZED: cargo test (renderer, bez gpu) 777 passed / 0 failed.
- PO: bez gpu 782/0; --features gpu 848/0; clippy --all-targets -D warnings (z gpu i bez) czysto; cargo fmt --check OK; git diff --check OK.
- Wektory web: pętla main.ts:44073-44224 uruchomiona w Node (scratchpad/bitwa/webvec.mjs), 5 klatek + Finished porównane bit w bit (assert_eq na f64).
- CARGO_TARGET_DIR (worktree/.target) usunięty po bramkach.
BLOKADY: brak. Uwaga: wpięcie w pętlę okna (src-tauri) i podpięcie końca animacji do stanu gry = część B.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
