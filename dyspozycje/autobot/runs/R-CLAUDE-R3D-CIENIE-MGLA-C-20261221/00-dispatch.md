# DISPATCH R-CLAUDE-R3D-CIENIE-MGLA-C-20261221 (3D: OPUS low wszystkie etapy)
GOAL: wpiąć ShadowMapCache (CIENIE-MGLA-B, b8166721f) w render mapy sesji, żeby pass cieni nie liczył się co klatkę dla mapy 168x120; zmierzyć koszt shadow_scene_key dla 168x120.
ZAKRES: rust-port/renderer/src/gpu/session_map*.rs (użycie render_batches_cached), re-eksport w rust-port/renderer/src/gpu.rs, opcjonalnie flagi city:/improvement: rozdzielone jak web (dachy tylko cast: bronzeCity.ts:63, improvements.ts:54-56 pin 07d2fbd72) jeśli batchy na to pozwalają. Test: kolejne klatki bez zmian => 1 pass cieni; zmiana mgły/obiektów => nowy pass. Pomiar czasu klatki i hasha (llvmpipe) PRZED/PO.
ALLOWLISTA: rust-port/renderer/src/gpu/**, rust-port/renderer/src/gpu.rs, rust-port/renderer/tests/**, runs/<ID>/. NIE src-tauri (trwa temat SURFACE).
ZROBIONE (nie powtarzać): flagi cieni + ShadowMapCache (CIENIE-B), mgła wojny A/B, MAPA-SESJI-A.
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku.
BRAMKI: cargo test renderer z --features gpu i bez, clippy -D warnings, fmt, diff --check.
