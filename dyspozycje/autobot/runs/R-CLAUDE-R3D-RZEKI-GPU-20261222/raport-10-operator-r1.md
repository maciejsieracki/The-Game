STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-RZEKI-GPU-20261222
GOAL: rzeki i delty rysowane przez GPU renderer jak web (pin 07d2fbd72, scene.ts:2005-2029 materiały, :2860-2995 budowa, :3431-3508 mgła)
ZMIANY/COMMIT: e506c0f0be237ac21a3dcac47d009be670ff0b2d (worktree op-rz-wt, gałąź claude-wip/r3d-rzeki, baza b24039c43); 13 plików, +775/−12, wszystkie w allowliście:
  - src/gpu/rivers.rs (NOWY): river_batches + RiverFog — jeden MeshBatch na wpis rzeki (flushRiverBucket), materiały riverWaterMat/coastDeltaMat z rivers::river_material, emissive × emissiveIntensity 0.65, polygonOffset 2/2, DoubleSide; mgła wojny jak applyZoomLodDecor (pointHex → buildRiverRibbonFogIndex, segPointHex → buildMergedRiverFogIndex, ujścia/delty → mergedRiverVisibleInFog, riverRevealKeys, landReveal, wpis bez quadów nie jest rysowany).
  - src/gpu/effects.rs: NO_FOG_LABELS += "river:" (fog:false, scene.ts:2016/:2028); WEB_SHADOW_FLAGS += river: cast/receive false (riverLod.ts:111-112).
  - src/session_map/rivers.rs (NOWY): river_ribbons_of_view / session_river_ribbons — DTO (rivers + riverRenderPaths) → build_river_ribbons (delty river_delta_hexes, etap 2 domyślny, isRiverRenderFast/isSceneBuildFastPath).
  - src/session_map/objects.rs: SessionObjects.rivers (budowane raz w new), hexes(), błąd Rivers(RiverRibbonError).
  - src/gpu/session_map.rs: session_object_batches rysuje rzeki (pod mgłą) przed lasami/obiektami → okno gry (render_session_world_*) dostaje rzeki bez zmiany sygnatur.
  - testy: tests/session_rivers_cpu.rs (4), tests/gpu_rivers.rs (3, w tym offscreen), gpu_shadow_flags (wiersz river:), gpu_web_compare (WEB_COMPARE_SCENE=rivers, WEB_COMPARE_NO_RIVERS=1), fixture session_map: render_paths (landRiverRenderPath dla prostych rzek) + river_map (2 rzeki main do morza).
  - tools/web_compare/README.md: pomiary przed/po.
  Rozpoznanie: geometria rzek (src/rivers/*, decor/river_lod.rs) już istniała z P4-1-R3 — nie dublowano; RZEKI-MGLA-A/B zrobiło mgłę terenu/wybrzeża, nie rzeki. DTO render_session NIESIE rzeki (CompactSessionMap.rivers + river_render_paths; engine map_view.rs:242 liczy riverRenderPaths 1:1).
TESTY:
  - web_compare scena bazowa (24×16): PRZED FULL MAE 0.96 RMSE 7.10 BAD 0.81% SSIM 0.9517 / MASKED 0.85 6.54 0.72% 0.9573; PO FULL 0.96 7.10 0.81% 0.9518 / MASKED 0.85 6.53 0.72% 0.9573 (4 batche rzek; PASS progów).
  - web_compare scena rivers (24×16, 8 batchy rzek): PRZED (Rust bez rzek) FULL 0.98 7.24 0.95% 0.9435 / MASKED 0.89 6.77 0.87% 0.9475; PO FULL 0.96 7.11 0.92% 0.9437 / MASKED 0.87 6.63 0.85% 0.9477 (PASS). Wizualnie (zrzuty w scratchpad/rz/wc-rivers-after, crop-web/crop-rust.png): web i Rust pokazują przy tym zoomie wyraźnie tylko ujścia; wstęgi lądowe ~1 px w obu.
  - gpu_rivers offscreen (llvmpipe): 81 px zmienionych, 81 niebieskich, deterministyczne.
  - cargo test (bez gpu): 791 passed, 0 failed; cargo test --features gpu --no-fail-fast: 876 passed, 0 failed, 1 ignored, 0 SKIPPED.
  - cargo clippy --all-targets -D warnings: z gpu i bez — czysto; cargo fmt --check OK; git diff --check OK.
  - Liczby testów przed zmianą: NIE_ZMIERZONO osobno (nowe: 7 testów).
BLOKADY: brak. Uwagi/zależności:
  1. Czy sesja gry faktycznie wypełnia map.rivers/riverRenderPaths z generatora — zależność od MAPGEN-D2 (Q53, pending); renderer jest gotowy, NIE_ZMIERZONO na żywej sesji.
  2. Zoom LOD (zoomFlags.rivers, ukrycie od poziomu 3) nie jest stosowany w session_object_batches (brak poziomu LOD w tej ścieżce; styled_decor też go nie niesie) — do tematu okna/LOD.
  3. riverRevealKeys sesji nie są przekazywane do session_object_batches (None) — RiverFog::from_sets je przyjmuje; wpięcie po stronie okna.
  4. Pozostała różnica sceny rivers to głównie dekor łąk web (kwiaty/krzaki) — poza tematem.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (OPUS low) — weryfikacja parytetu materiałów/mgły z scene.ts:2005-2029, :3431-3508 i pomiarów web_compare.
DEPLOY/PUSH: NIE WYKONANO
