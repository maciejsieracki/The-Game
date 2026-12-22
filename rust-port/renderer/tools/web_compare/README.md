# Web ↔ Rust offscreen screenshot comparison (R-CLAUDE-R3D-OFFSCREEN-B)

Same deterministic scene in both renderers:
- map: the session map fixture generator (`tests/fixtures/session_map`) at
  24 × 16, seed 20261221, all hexes visible, no overlays/units/cities;
- frame 640 × 400, default world-map camera (`CameraController::for_world_map`
  in Rust, the camera created by the web `buildScene`).

Pipeline (`run.sh <work-dir>`):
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

Thresholds (masked; from the measurement with a margin): MAE ≤ 8,
BAD% ≤ 12, SSIM ≥ 0.90.

## Known causes of the differences (not fixed here)

1. Sky clouds (`addRobloxSkyDecor`, `render/robloxCity.ts`) are drawn by the
   web and not by the Rust session map — the whole FULL-frame gap; their
   shaded sides are darker than the mask catches (red rims in `diff.png`).
2. Cloud shadows on the map (web shadow map includes clouds).
3. Edge anti-aliasing and rasterisation (SwiftShader MSAA vs llvmpipe) —
   one-pixel speckles along every hex edge.
4. A small offset of the frame/bar line at the bottom edge (camera aspect /
   backdrop bar placement), a few pixel rows.
