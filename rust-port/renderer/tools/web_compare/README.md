# Web ↔ Rust offscreen screenshot comparison (R-CLAUDE-R3D-OFFSCREEN-B)

Same deterministic scene in both renderers:
- map: the session map fixture generator (`tests/fixtures/session_map`) at
  24 × 16, seed 20261221, all hexes visible, no overlays/units/cities;
- frame 640 × 400, default world-map camera (`CameraController::for_world_map`
  in Rust, the camera created by the web `buildScene`).

Since R-CLAUDE-R3D-CHMURY-20261222 the Rust frame includes the web sky
clouds (`addRobloxSkyDecor`, `gpu::sky`, `gpu::session_sky_batches`).

Pipeline (`run.sh <work-dir>`; with `RUN_DIR=<dir>` the PNGs and
`metrics.json` are also copied into `<dir>`, e.g. `dyspozycje/autobot/runs/<ID>/web_compare`):
1. `cargo test --features gpu --test gpu_web_compare` → `rust.png` (llvmpipe)
   and `map.json` (the same map as a web `GameMap`) in
   `$CARGO_TARGET_DIR/web_compare/`;
2. `build-web.sh` → `git archive` of pin `07d2fbd72` (`gra/src`, `gra/data`)
   into the work dir OUTSIDE the repo, `npm install`, esbuild of `entry.ts`
   (calls the web `buildScene(map, canvas)` and renders one frame);
3. `render-web.mjs` → headless Chromium (SwiftShader WebGL) → `web.png`;
4. `compare.mjs` → metrics, `diff.png` (grey = |Δ|, red = |Δ| > 96, blue =
   masked cloud), `metrics.json`, exit 1 when a threshold is broken.

Metrics: MAE, RMSE, BAD% (max-channel |Δ| > 48), mean 8×8 luminance SSIM —
for the full frame and with the web sky clouds masked (web pixel light grey,
Rust pixel not).

## Measurement (2026-12-22, llvmpipe Mesa 25.2.8 vs Chromium SwiftShader)

| | MAE | RMSE | BAD% | SSIM |
|---|---|---|---|---|
| FULL | 32.32 | 60.08 | 33.38 | 0.7153 |
| MASKED (cloud mask 26.70 %) | 5.71 | 20.03 | 9.16 | 0.9243 |
| web → web (two runs) | 0.00 | 0.00 | 0.00 | 1.0000 |

After R-CLAUDE-R3D-CHMURY-20261222 (sky clouds drawn by Rust too):

| | MAE | RMSE | BAD% | SSIM |
|---|---|---|---|---|
| FULL | 0.98 | 7.11 | 0.81 | 0.9517 |
| MASKED (cloud mask 0.27 %) | 0.87 | 6.54 | 0.72 | 0.9572 |

After R-CLAUDE-R3D-MGLA-SCENY-20261222 (Rust frame with the web roblox scene
fog of `scene.ts:3072-3074`, ocean plane and frame bars `fog: false`):

| | MAE | RMSE | BAD% | SSIM |
|---|---|---|---|---|
| FULL | 0.96 | 7.10 | 0.81 | 0.9517 |
| MASKED (cloud mask 0.27 %) | 0.85 | 6.54 | 0.72 | 0.9573 |

After R-CLAUDE-R3D-RZEKI-GPU-20261222 (river ribbons, mouths and estuary
funnels drawn by Rust, `gpu::river_batches`; the base fixture river gives 4
river batches):

| | MAE | RMSE | BAD% | SSIM |
|---|---|---|---|---|
| FULL | 0.96 | 7.10 | 0.81 | 0.9518 |
| MASKED (cloud mask 0.27 %) | 0.85 | 6.53 | 0.72 | 0.9573 |

River scene (`WEB_COMPARE_SCENE=rivers`: `fixture::river_map`, two main
rivers into the sea), Rust without rivers (`WEB_COMPARE_NO_RIVERS=1`) → with:

| | MAE | RMSE | BAD% | SSIM |
|---|---|---|---|---|
| FULL before | 0.98 | 7.24 | 0.95 | 0.9435 |
| MASKED before (cloud mask 0.25 %) | 0.89 | 6.77 | 0.87 | 0.9475 |
| FULL after | 0.96 | 7.11 | 0.92 | 0.9437 |
| MASKED after (cloud mask 0.25 %) | 0.87 | 6.63 | 0.85 | 0.9477 |

Thresholds (masked; from the measurement with a margin): MAE ≤ 8,
BAD% ≤ 12, SSIM ≥ 0.90.

## Known causes of the differences

1. Fixed by R-CLAUDE-R3D-CHMURY-20261222: sky clouds were drawn by the web
   only (the whole FULL-frame gap before that topic).
2. Cloud shadows: none in the pin (puffs keep `castShadow = false`, the
   material is transparent; the compared scene has shadows off anyway —
   `renderQuality: 'medium'`).
3. Edge anti-aliasing and rasterisation (SwiftShader MSAA vs llvmpipe) —
   one-pixel speckles along every hex edge.
4. A small offset of the frame/bar line at the bottom edge (camera aspect /
   backdrop bar placement), a few pixel rows.

## Antialiasing (R-CLAUDE-R3D-ANTYALIASING-20261222)

The web map renderer uses `WebGLRenderer({ antialias: preset.antialias })`
(`scene.ts:1625`): `antialias` is `true` only at `renderQuality: 'high'`
(`mapRenderStyle.ts:139-146`), `false` at the default `medium`. Rust: MSAA 4×
of the mesh pass (`GpuContext::set_antialias`, resolve into the colour
target). `WEB_COMPARE_QUALITY=high` renders both sides at `high` (shadows +
antialias; Rust `QualityTier::High` + MSAA 4×), `WEB_COMPARE_MSAA=0` keeps the
Rust frame single-sampled.

| | MAE | RMSE | BAD% | SSIM |
|---|---|---|---|---|
| medium (no AA on both sides, unchanged) FULL | 0.96 | 7.10 | 0.81 | 0.9518 |
| high, Rust without MSAA, FULL | 1.84 | 7.31 | 0.91 | 0.9477 |
| high, Rust MSAA 4×, FULL | 1.31 | 5.33 | 0.38 | 0.9709 |
| high, Rust without MSAA, MASKED | 1.78 | 7.16 | 0.89 | 0.9507 |
| high, Rust MSAA 4×, MASKED | 1.27 | 5.23 | 0.37 | 0.9722 |
