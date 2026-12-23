STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-NAPRAWA-KOMPILACJI-20261223
GOAL: minimalna poprawka kompilacji renderera z --features gpu (MeshBatch::sort_center w territory.rs) zgodna z regułą TRASA-MAE.
ZMIANY/COMMIT: rust-port/renderer/src/gpu/territory.rs — `sort_center: geometry_bounds_center(&g.positions)` (+ import). Uzasadnienie web: pasy granic to MeshBasicMaterial { transparent: true } (gra/src/render/rangeOverlay.ts:783-785 @07d2fbd72), więc three r169 projectObject sortuje je po geometry.boundingSphere.center (= środek AABB) — ta sama reguła co objects.rs:167. Przeszukanie wip: jedyne miejsce bez sort_center (grep `MeshBatch {` w renderer i src-tauri: plates, objects, draw, terrain, sprites, rivers mają pole); src-tauri gpu3d kompiluje się bez zmian.
TESTY: PRZED: cargo build --features gpu --all-targets rc=101 (E0063 territory.rs:51, lib i lib test). PO: fmt --check 0; clippy -D warnings z gpu i bez — czysto; cargo test --features gpu: 912 passed, 0 failed; cargo test (bez gpu): 94 wyniki "ok", 0 failed; src-tauri cargo test --features gpu3d --lib: 89 passed, 0 failed, 1 ignored; run.sh all medium rc=0 i high rc=0 — 13 scen (terrain rivers fog cities units large improvements resources villages coast clouds selection borders) PASS; git diff --check czysto.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
