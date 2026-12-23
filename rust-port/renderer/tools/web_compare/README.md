# Web ↔ Rust offscreen screenshot comparison (R-CLAUDE-R3D-OFFSCREEN-B)

Same deterministic scene in both renderers:
- map: the session map fixture generator (`tests/fixtures/session_map`) at
  24 × 16, seed 20261221, all hexes visible, no overlays/units/cities;
- frame 640 × 400, default world-map camera (`CameraController::for_world_map`
  in Rust, the camera created by the web `buildScene`).

Since R-CLAUDE-R3D-CHMURY-20261222 the Rust frame includes the web sky
clouds (`addRobloxSkyDecor`, `gpu::sky`, `gpu::session_sky_batches`).

Pipeline (`run.sh <work-dir>`; with `RUN_DIR=<dir>` the PNGs,
`metrics.json` and `scene.json` of each scene are also copied into
`<dir>/<scene>`, e.g. `dyspozycje/autobot/runs/<ID>/web_compare`; the scenes
run are `WEB_COMPARE_SCENES`, default `terrain`, see "Scenes" below):
1. `cargo test --features gpu --test gpu_web_compare` (with
   `WEB_COMPARE_SCENE`) → `rust.png` (llvmpipe), `map.json` (the same map as
   a web `GameMap`) and `scene.json` (fog sets / cities / units, `{}` for a
   map-only scene) in `$CARGO_TARGET_DIR/web_compare/`, copied to
   `$CARGO_TARGET_DIR/web_compare/<scene>/`;
2. `build-web.sh` → `git archive` of pin `07d2fbd72` (`gra/src`, `gra/data`)
   into the work dir OUTSIDE the repo, `npm install`, esbuild of `entry.ts`
   (calls the web `buildScene(map, canvas)` and renders one frame);
3. `render-web.mjs` (`WEB_COMPARE_SCENE_JSON=<scene.json>`) → headless
   Chromium (SwiftShader WebGL) → `web.png`; `entry.ts` applies `setFog`,
   `CityRenderer.sync` and `UnitRenderer.sync` from `scene.json`;
4. `compare.mjs` → metrics, `diff.png` (grey = |Δ|, red = |Δ| > 96, blue =
   masked cloud), `metrics.json`; `run.sh` runs every scene and exits 1 when
   any scene breaks a threshold.

Metrics: MAE, RMSE, BAD% (max-channel |Δ| > 48), mean 8×8 luminance SSIM —
for the full frame and with the web sky clouds masked (web pixel light grey,
Rust pixel not, inside a light web blob — see "Cloud mask and SSIM windows").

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

Scenes are combined with the quality mode: `WEB_COMPARE_QUALITY` /
`WEB_COMPARE_MSAA` apply to every scene of `WEB_COMPARE_SCENES`. Scene `units`
at `high` (masked): Rust without MSAA MAE 1.81, BAD% 0.93, SSIM 0.9493; Rust
MSAA 4× MAE 1.28, BAD% 0.37, SSIM 0.9718. The sub-pixel unit plate bars
(finding 1 below) are covered by some of the 4 samples with MSAA and show as
faint blended strips instead of all-or-nothing rows; they are still not as
solid as in the web frame (not closed here).

## Scenes (R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222)

`WEB_COMPARE_SCENES` (space separated):

| scene | input (same on both sides) |
|---|---|
| `terrain` | base 24 × 16 fixture, fog off (the scene above) |
| `rivers` | `fixture::river_map` 24 × 16 |
| `fog` | base map under the fixture fog: `q < 8` visible, else `r < 8` explored, else unexplored (web `setFog(visible, explored ⊇ visible)`; Rust `apply_fog_of_war` + `fog_of_war_batches`, `RiverFog::from_sets`, backdrop hidden → clear `FOG_HIDDEN_COLOR`, no scene fog) |
| `cities` | base map + 3 cities (owner 0 player outline, owner 1 war outline, owner 2 none; population 4 / 6 / 2) with their stat badges (default `CityRenderOptions` of the web: `civIconId 'grecy'`, `ownerColor(ownerId)`, era 1, no production / growth, not a capital) |
| `units` | base map + 4 `Wojownik` (`maczuga`) tokens with stat plates: owner 0 ruch 2/2, owner 0 ruch 1/2, owner 1 ruch 2/2, owner 2 ruch 0/2, HP full |
| `large` | 168 × 120 session fixture, start frame of the world-map camera, fog off |

`cities` and `units` use a close-up camera (R-CLAUDE-R3D-TABLICZKI-JEDNOSTEK
r2): the initial `buildScene` pose with `camDist × 0.3`, aimed at the
centroid of the object hexes; `scene.json` carries it as
`camera: { target: [x, z], dist }` and `entry.ts` applies it before the
objects are synced. At the start zoom the unit plate bars are ~0.55 px tall
and their ROI measured the rasteriser, not the plates.

Measurement 2026-12-22 (llvmpipe Mesa 25.2.8 vs Chromium SwiftShader,
640 × 400, masked metrics):

| scene | MAE | BAD% | SSIM | result |
|---|---|---|---|---|
| terrain | 0.85 | 0.72 | 0.9573 | PASS |
| rivers | 0.87 | 0.85 | 0.9477 | PASS |
| fog | 0.85 | 0.52 | 0.9698 | PASS |
| cities | 0.87 | 0.73 | 0.9571 | PASS |
| units | 0.86 | 0.73 | 0.9563 | PASS |
| large | 1.94 | 2.50 | 0.9640 | PASS |

The objects cover < 0.3 % of the frame, so the whole-frame metrics of
`cities` / `units` are close to `terrain`; on the crop around the objects
(bounding box of every pixel that changed against `terrain`, + 8 px) the
same `compare.mjs` gives cities 110 × 86 px: MAE 1.00, BAD% 1.15,
SSIM 0.9691; units 107 × 87 px: MAE 1.09, BAD% 1.28, SSIM 0.9476 (PASS).

Findings (within the thresholds, not fixed here):
1. Unit plate fills: the movement / HP bars are `PLATE_BAR_H = 0.056·HEX_R`
   tall (`unitStatPlate.ts:94`, pin `07d2fbd72`), under one pixel at the
   start zoom. The web renders with MSAA (`antialias: preset.antialias`,
   `render/scene.ts:1625`) and always covers a pixel row; the Rust offscreen
   target has `sample_count: 1` (`src/gpu/draw.rs:552`), so a fill quad that
   misses every pixel centre is not rasterised (3 of the 4 tokens: only the
   dark plate background is visible). Same cause as known difference 3; to be
   closed by the anti-aliasing topic (R3D-ANTYALIASING).
2. City badge civ icon: the web badge shows the civ icon image, the Rust
   badge texture is the first paint without image assets
   (`city_badge_sprites`, `src/gpu/sprites.rs:360-367`: "no image assets: the
   first paint, as before any `Image` loads"); a few pixels per badge.
3. Badge / plate text: Chromium font rasterisation vs the Rust canvas port —
   sub-pixel differences of the glyphs.

## Scenes 2 (R-CLAUDE-R3D-WEB-COMPARE-SCENY-2-20261223)

Six more scenes, all ROI scenes (`run.sh --list-roi-scenes`, `--require-roi`).
The scene list is now the one-line `const SCENES` of
`tests/gpu_web_compare.rs` (`#[rustfmt::skip]`), read by `run.sh
--list-scenes` and the CI job.

| scene | input (same on both sides) | ROI | negative test (`WEB_COMPARE_DROP_OBJECT=1`, Rust frame only) |
|---|---|---|---|
| `improvements` | `hex.ulepszenia` farma / kamieniolom / droga / kopalnia_miedzi on 4 flat hexes (`map.json` + `hexState`) | one per hex | first improvement left out |
| `resources` | `hex.nakladka` zloze_konia / zloze_rudy / zloze_gliny on 3 flat hexes | one per hex | horse deposit left out (the clay pit alone stays under the thresholds: ROI SSIM 0.905) |
| `villages` | `wioska.istnieje` / `village_present` on 3 flat hexes | one per hex | first village left out |
| `coast` | the base map, close-up on 3 land hexes next to water | hex prism box × 1.25 | first coast hex flooded (deep sea) |
| `clouds` | the base map, start camera (`addRobloxSkyDecor`, medium) | one per cloud puff in the frame | first puff left out |
| `selection` | `setSelectionHex` + `setHighlight` (hex + 6 neighbours) + `setPathRoute` (3 steps, no turn labels) | ring / highlight / route | ring left out |

Web side (`entry.ts`, `scene.json` `mapObjects: true`): the `main.ts`
functions `rebuildResourceOverlays` (`:3233-3264`, `compactDepositAtEdge`
`:3058-3094`), `spawnImprovementMesh` (`:17043-17102`, flat land: no
terraces / decor hide) and `syncVillageMeshes` (`:3360-3399`) re-implemented
1:1 over the pin modules they call (`main.ts` itself is not bundled);
`showResourceDepositOverlay = true`, `overlayDepositEra = 1`, lama visible
(as the Rust `ExternalInputs` of the test). `scene.json` `selection` →
`UnitRenderer.setSelectionHex / setHighlight / setPathRoute` in the
`syncPlayerUnitSelectionOnMap` order (`main.ts:7119-7132`).

## Scenes 3 (R-CLAUDE-R3D-SCENY-3-20261223)

Four more ROI scenes (`run.sh --list-roi-scenes`, `--require-roi`); the map
objects go through the same `main.ts` re-implementation of `entry.ts` and
the same `MapObjectsLayer` sync of the test. The test plays the producer of
the `ExternalInputs` gaps G1 / G6 (`zloze_hidden` from `visibleZloze(hex,
depositEra)`, `preserves_hill_relief` from `preservesHillRelief(layers)`),
with the pin tables (`gra/data/map-gen-params.json:116-121`,
`game/relief-preserving-improvements.ts`).

| scene | input (same on both sides) | ROI | negative test (`WEB_COMPARE_DROP_OBJECT=1`, Rust frame only) |
|---|---|---|---|
| `metals` | `HexExt.zloze` zloto / miedz / cyna / zelazo on 4 flat hexes, `scene.json` `depositEra: 2` (`map.json` `zloze`) | one per shown deposit; hidden iron (min era 3): hex prism box `hidden_metal@q,r` | gold left out (widest margin; copper alone is not caught: ROI SSIM 0.924 / 0.936) |
| `animals` | `hex.nakladka` zloze_bydla / zloze_owiec / zloze_lamy on 3 flat hexes (`bydlo` / `owce` meshes, suppressed overlays, llama overlay) | one per hex | cattle left out |
| `camps` | `scene.json` `camps` (2 flat hexes) → `buildObozBarbarzyncow()` as `syncCampMeshes` (`main.ts:3401-3427`) | one per camp | first camp left out |
| `hills` | `hex.ulepszenia` kopalnia_miedzi / kamieniolom / owce / farma on 4 `Wzgorza` hexes without terraces (relief kept for the first three) | one per hex | copper mine left out |

Camps: the renderer has no DTO path for barbarian camps
(`improvements::sync` module docs, NIE_ZMIERZONO), so the test builds the
pin groups from the ported model (`models::misc::build_oboz_barbarzyncow`);
the scene measures the model and its placement, not a runtime sync path.

Measurement (llvmpipe vs Chromium SwiftShader, thresholds unchanged):

| scene | quality | MASKED MAE / BAD% / SSIM | worst ROI (MAE / BAD% / SSIM) | result | negative (failing ROI) |
|---|---|---|---|---|---|
| `metals` | medium | 0.10 / 0.12 / 0.9937 | metal@12,5 0.11 / 0.13 / 0.9871 | PASS | metal@10,8 SSIM 0.8234 → FAIL (rc 1) |
| `metals` | high | 0.72 / 0.03 / 0.9810 | metal@12,5 0.95 / 0.06 / 0.9721 | PASS | metal@10,8 SSIM 0.8293 → FAIL (rc 1) |
| `animals` | medium | 0.12 / 0.16 / 0.9913 | animal@10,8 0.17 / 0.00 / 0.9992 | PASS | animal@10,8 SSIM 0.3812 → FAIL (rc 1) |
| `animals` | high | 0.71 / 0.04 / 0.9810 | animal@10,8 1.09 / 0.26 / **0.8597** | **FAIL** | animal@10,8 SSIM 0.4396 → FAIL (rc 1) |
| `camps` | medium | 0.09 / 0.10 / 0.9934 | camp@12,5 0.15 / 0.14 / 0.9949 | PASS | camp@10,8 MAE 10.05, SSIM 0.4452 → FAIL (rc 1) |
| `camps` | high | 0.75 / 0.03 / 0.9808 | camp@12,5 2.21 / 0.05 / 0.9682 | PASS | camp@10,8 MAE 10.71, SSIM 0.4857 → FAIL (rc 1) |
| `hills` | medium | 0.16 / 0.12 / 0.9929 | hill@15,8 0.52 / 0.45 / 0.9720 | PASS | hill@15,8 SSIM 0.7316 → FAIL (rc 1) |
| `hills` | high | 0.80 / 0.04 / 0.9823 | hill@17,8 2.30 / 0.00 / 0.9717 | PASS | hill@15,8 SSIM 0.7693 → FAIL (rc 1) |

`animals` in high: the cattle pair is 7 × 6 px on screen in a ROI of
20 × 19 px (4 SSIM windows), so single MSAA samples decide the SSIM (0.8597).
The cause is the reference rasteriser, see "Small objects in high" below; the
scene is in the medium CI step (`all`) and left out of the high CI step's
explicit list. The
livestock / sheep models are this small in the web frame too (same
`buildImprovementSectored` layer), so the ROIs of `animals` and `hills`
are small (17-31 px).

### Small objects in high (R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223)

`animals` / high, ROI animal@10,8 (cattle), checked against pin `07d2fbd72`:

- geometry and colours: all vertices of the 444 + 384 + 144 triangles of the
  three objects, web merged mesh vs Rust batch, same order: max |Δ| 6.8e-7 world
  units, 2.3e-5 px on screen, vertex colours exactly equal; in medium (no
  MSAA) every pixel of the models is equal;
- MSAA / resolve: a CPU model (these triangles, 4 standard sample positions,
  1/256 px vertex snapping, nearest depth, Lambert, box resolve in sRGB)
  predicts all 15 covered pixels of the Rust frame (MAE 0.45, none off by
  more than 8); the same model misses 10 of 15 on the web frame;
- SwiftShader under ANGLE snaps vertices to 1/16 px; llvmpipe in fact snaps to
  1/256 px (8 bits), although both report `SUBPIXEL_BITS` = 4 in GL. The WebGL
  framebuffer is bottom-up, so in the image the 4-sample pattern is mirrored
  vertically. Put into the Rust frame (experiment), against web SwiftShader
  on the cattle (SSIM; MAE): 1/16 px alone 0.9466; 0.97, both together
  0.9020; 0.73 (unchanged frame 0.8597; 1.09). The SSIM of this ROI (4
  windows) swings with single samples, so its order says little; the MAE is
  lowest with both, and the deciding evidence is web SwiftShader vs web
  llvmpipe below, without Rust. With both, one sample in a few pixels still
  differs; the rest of SwiftShader is not modelled.

The same web page rendered by Mesa llvmpipe (`WEB_COMPARE_ANGLE=gl-egl` of
`render-web.mjs`) separates the rasteriser from the port (ROI SSIM; MAE):

| pair (high) | animal@10,8 | animal@12,5 | animal@13,10 |
|---|---|---|---|
| web SwiftShader vs Rust (the gate) | **0.8597**; 1.09 | 0.9848; 1.33 | 0.9682; 0.96 |
| web SwiftShader vs web llvmpipe (no Rust at all) | **0.8980**; 0.84 | 0.9956; 0.43 | 0.9883; 0.57 |
| web llvmpipe vs Rust | 0.9522; 0.66 | 0.9881; 1.10 | 0.9652; 1.15 |
| web llvmpipe vs Rust drawn bottom-up (experiment) | 0.9998; 0.15 | 1.0000; 0.00 | 0.9966; 0.07 |

The reference breaks 0.90 against itself on another rasteriser, and with the
same rasteriser and sample orientation the port matches it. So this is not a
port defect; nothing was changed in the renderer (drawing bottom-up or
snapping to 1/16 px would copy a reference quirk into the game, as rejected
in R-CLAUDE-R3D-PASKI-HIGH), the thresholds are unchanged and `animals`
stays out of the high list.

## CI (R-CLAUDE-R3D-WEB-COMPARE-CI-20261222)

Job `web-compare` of `.github/workflows/rust-renderer.yml` runs the same
pipeline on `ubuntu-latest`: Rust 1.97.0, Mesa lavapipe
(`mesa-vulkan-drivers`) as the wgpu adapter, `build-web.sh`, Chromium
installed by the pin's own `playwright-core` (`CHROMIUM_PATH` from
`chromium.executablePath()`), then `run.sh` with the unchanged thresholds of
`compare.mjs` for every scene within the thresholds
(`WEB_COMPARE_SCENES: terrain rivers fog cities units large`). A `SKIPPED [web_compare]` line (no adapter) fails the job.
`web.png`, `rust.png`, `diff.png`, `metrics.json`, `scene.json` of each scene (`<scene>/`) and the log are uploaded as
the artifact `web-compare-<run id>` also when the step fails.

Since R-CLAUDE-R3D-CI-SCENY-HIGH-20261222: the job paths under `RUNNER_TEMP`
are set via `GITHUB_ENV` (the `runner` context in job-level `env` made GitHub
reject the whole workflow file, 0 jobs, from 2c84eb604 on). The medium step
runs `WEB_COMPARE_SCENES=all` — the scene list `run.sh --list-scenes` reads
from `tests/gpu_web_compare.rs`, so a new scene there runs in CI without a
yml edit; `--require-roi` applies to `run.sh --list-roi-scenes` and to any
scene whose `scene.json` has `roi`. A second step runs `cities units` at
`WEB_COMPARE_QUALITY=high` (Rust MSAA 4×, the step fails without
`msaa samples=4`) with the same thresholds. `WEB_COMPARE_OUT=medium|high`
keeps the two result sets apart (`web_compare/<out>/<scene>/`).

## ROI gate (R-CLAUDE-R3D-WEB-COMPARE-ROI-20261222)

In `cities` / `units` the objects cover < 1% of the frame, so the frame
metrics barely see them. `tests/gpu_web_compare.rs` therefore writes `roi`
into `scene.json`: one rectangle per object, the screen bounding box of that
object's batches (every vertex of every instance projected with the scene
camera, `gpu::project_to_pixel`; instance boxes go to the nearest projected
object hex), padded by 6 px, at least 16 px wide, clamped to the frame.
`compare.mjs --roi scene.json` measures each ROI with the same masked
metrics and the same thresholds; one ROI over them → exit 1 (also when the
frame passes). `metrics.json` holds `framePass`, `roi[]` and `roiPass`.
`run.sh` adds `--require-roi` for the object scenes (`cities`, `units`): a
`scene.json` there without `roi` rectangles is a FAIL (`roiMissing: true`),
never a frame-only PASS.

`run.sh` deletes `rust.png` / `map.json` / `scene.json` before each scene and
exits 1 when the GPU test did not write them (skipped test: no adapter), so a
scene never reuses the frame of the previous one.

Negative test: `WEB_COMPARE_DROP_OBJECT=1` leaves the first city / unit out of
the Rust frame only. Measured 2026-12-22: `cities` frame PASS (MAE 0.92, SSIM
0.9554) but ROI `city@10,8` FAIL (MAE 13.41, BAD% 17.96, SSIM 0.5839).

Measurement without the drop: all 3 city ROIs PASS (SSIM 0.92–0.98); unit
ROIs `unit@10,8` (SSIM 0.8588) and `unit@15,7` (SSIM 0.7280) FAIL — the unit
stat plates differ from the web (web: blue / yellow movement bar, Rust: dark
plate), a real difference the frame metrics hid (frame SSIM 0.9563). Fix in
the renderer (`src/gpu/plates.rs`), not by loosening the thresholds.

## Badge medallion images (R-CLAUDE-R3D-MEDALION-OBRAZY-20261222)

Both sides now paint the city badges with the medallion images of the pin
(`main.ts:10361-10362`): civ sigil `civIconSvg(id, 40)` and leader portrait
`leaderPortraitUrl(civId, era)`. Rust: `BundledBadgeAssets`
(`src/cities/overlay/badge_assets.rs`, files in `assets/badge/`) passed to
`city_badge_sprites`. Web: `entry.ts` injects the same two functions
(re-implemented 1:1, because esbuild does not bundle `import.meta.glob`)
over the pin files of the scene civ (`grecy`) and waits 1.5 s for the
asynchronous `Image.onload` repaints before the frame.

`cities` scene (2026-12-22, llvmpipe vs SwiftShader), before → after:

| | MAE | RMSE | BAD% | SSIM |
|---|---|---|---|---|
| FULL | 0.42 → 0.39 | 5.10 → 4.78 | 0.63 → 0.61 | 0.9799 → 0.9804 |
| ROI city@10,8 | 0.88 → 0.67 | 5.98 → 4.44 | 0.46 → 0.25 | 0.9882 → 0.9916 |
| ROI city@12,5 | 0.95 → 0.66 | 7.40 → 4.43 | 0.53 → 0.27 | 0.9849 → 0.9910 |
| ROI city@13,10 | 1.43 → 0.80 | 9.26 → 3.16 | 0.63 → 0.06 | 0.9849 → 0.9937 |

## Fonts (R-CLAUDE-R3D-FONTY-PARYTET-20261222)

Web (pin `07d2fbd72`) ships no font: no `@font-face`, the badge / plate canvases
use system stacks (`cityMapStatChip.ts:94,802-803,577,684,707`,
`unitStatPlate.ts:609`, `unitOwnerEmblem.ts:284`, `units.ts:6394,6482,6700`):
`700 22px Georgia, "Times New Roman", serif` (city name), `700 16px Arial…`
(population), `700 13px` / `600 11px` / `bold 11px Arial…`, `"Segoe UI"` stacks
(sigil `◆`, power digits `900`, emblem fallback). No `letterSpacing`, no
`strokeText` on these labels; `textAlign` / `textBaseline` as in the Rust port.

What the reference Chromium draws (`measureText` of a 22-character string in the
web_compare Chromium, container 2026-12-23):

| web stack | width | equal to |
|---|---|---|
| `700 22px Georgia, "Times New Roman", serif` | 241.39 | `"Liberation Serif"` (241.39); `"DejaVu Serif"` = 307.40 |
| `700 16px Arial, Helvetica, sans-serif` | 189.40 | `"Liberation Sans"` (189.40) |
| `bold 20px "Segoe UI Symbol", "Segoe UI", Arial, sans-serif` | 245.00 | `Inter` (245.00) |
| `900 30px "Segoe UI", Arial, sans-serif` | 377.17 | not Liberation Sans (355.12) |

So Georgia / Arial already resolve to the bundled Liberation faces
(`raster::text::map_family`) exactly like the reference. `Segoe UI` resolves to
Inter only because of this container's fontconfig alias (`Segoe UI` → Inter,
package `fonts-inter`); the bundled mapping (owner decision D-TXT-1 = A,
"browser without Windows fonts") sends it to Arial → Liberation Sans, and the
Chromium fixtures of `tests/fixtures/text`, `overlay_web_parity`,
`cityoverlay_web_parity`, `textmix_chromium`, … were recorded that way. A trial
with Inter bundled for `Segoe UI` (Regular/Bold/Black, OFL 1.1) left every
cities / units ROI metric bit-identical (no `Segoe UI` glyph in those scenes)
and broke 20+ Chromium fixture tests, so it was not kept; changing it needs a
new owner decision (and re-recorded fixtures).

ROI before = after (no renderer change; crops web | Rust | |Δ|×4 in
`dyspozycje/autobot/runs/R-CLAUDE-R3D-FONTY-PARYTET-20261222/wycinki/`):

| ROI | MAE | BAD% | SSIM |
|---|---|---|---|
| city@10,8 | 0.67 | 0.25 | 0.9916 |
| city@12,5 | 0.66 | 0.27 | 0.9910 |
| city@13,10 | 0.80 | 0.06 | 0.9937 |
| unit@10,8 | 0.30 | 0.22 | 0.9872 |
| unit@12,5 | 0.19 | 0.20 | 0.9951 |
| unit@13,10 | 0.81 | 0.81 | 0.9713 |
| unit@15,7 | 0.78 | 0.53 | 0.9673 |

The text residual in the crops is anti-aliasing only (|Δ| ≤ ~20 on glyph edges);
the largest unit ROI residual is the health bar (R3D-PASKI-HIGH), not text.

### Health bars of the unit plates (R-CLAUDE-R3D-PASKI-HIGH-20261223)

The residual of the `units` ROIs is the gold divider between the movement and
HP bars, not a parity error of the port. Checked against pin `07d2fbd72`
(`unitStatPlate.ts`):

- geometry: the plate, fills and divider project to the same pixels on both
  sides (three `getWorldPosition().project(camera)` in Chromium vs
  `project_to_pixel` in Rust: every node centre within 0.001 px);
- constants, colours, render order 11/12/13, `depthTest: false`, mipmapped
  sRGB background canvas (512 × 168, `LinearMipmapLinear`): identical;
- the divider is `PLATE_DIVIDER_H = 0.020·HEX_R` ≈ 0.66 px tall in this
  close-up. On two tokens its lower edge lands just above a pixel centre
  (290.499 and 153.472 vs centres 290.5 / 153.5): llvmpipe (8 subpixel
  bits) leaves the row out, SwiftShader under ANGLE still covers it, so the
  web shows a gold row where Rust shows the trough. That is the rasteriser of
  the reference, not the renderer; with MSAA (high) the same row is a partial
  coverage difference.

Emulating SwiftShader (1/16 px vertex snapping with the flipped tie rule) was
tried and rejected: it moves other edges the other way (unit@12,5 medium MAE
0.19 → 0.82) and would put a reference-specific rasteriser quirk into the
game renderer. Thresholds are unchanged.

## Cloud mask and SSIM windows (R-CLAUDE-R3D-ROI-SSIM-OKNA-20261223)

The mask exists for the web sky puffs (`addRobloxSkyDecor`) the Rust frame
did not draw before R-CLAUDE-R3D-CHMURY-20261222 — large light-grey blobs.
The old per-pixel rule (web min channel ≥ 170, max−min ≤ 30, Rust not) also
caught one-pixel light lines on object edges where the Rust value sits just
under 170 (e.g. web 188,187,170 vs Rust 188,187,169 on the sand rim of a
border band). In `borders` / high the ROI `border1@12,6>11,7` (16×17) had
such a pixel in each of its four 8×8 windows, every window was skipped and
SSIM was `NaN` with `windows=0` (MAE 2.45, BAD% 0) — a FAIL of the method,
not of the port. Method now (no threshold changed):

- a pixel is masked only when, in addition, at least 6 of its 8 neighbours
  are light grey in the web frame (`CLOUD_MIN_NEIGHBOURS`): blobs stay
  masked, one-pixel edge / anti-aliasing lines stay measured;
- an 8×8 SSIM window with at most 16 masked pixels (`SSIM_MAX_MASKED`,
  25 %) is measured on its unmasked pixels; with more it is skipped
  (`partial=` counts the partly masked windows);
- a frame or ROI with 0 SSIM windows prints `no SSIM window` and is a FAIL
  (as before, `windows > 0` is part of the pass rule) — never a silent
  PASS; the fix is in the method or the ROI size, not in the thresholds.

Measured on the same frames (llvmpipe vs Chromium SwiftShader, 13 scenes ×
medium/high, plus the `WEB_COMPARE_DROP_OBJECT=1` negatives): every verdict
unchanged except `borders` / high FAIL → PASS (that ROI: MAE 2.66, BAD% 0,
SSIM 0.9723, 4 windows; medium 0.21 / 0.37 / 0.9942). Cloud mask share
0.01–0.22 % → 0.00–0.03 %; frame metrics move by ≤ 0.06 MAE / ≤ 0.007 SSIM
(`large` high SSIM 0.9653 → 0.9587). Negatives still fail on the dropped
object in every ROI scene; the dropped cloud of `clouds` stays masked
(0.26 %), its ROI still fails. One collateral ROI of a negative changed:
`selection` / high negative, ROI `route` (not the dropped ring) 0.8837 →
0.9018 (54 → 69 windows), i.e. the old FAIL there came from skipped windows
on the light route edge, not from the drop.

## Wonder scenes (R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223)

Inventory, pin `07d2fbd72`: `gra/data/wonders.json` `cuda` = 19 active
wonders; every id has a model in `buildWonderModel`
(`gra/src/render/wonderModels.ts:449-470`, `WONDER_MODEL_IDS` `:487-492`),
placed by `WonderRenderer.sync` (`wonderRenderer.ts:71-112`) from
`syncWonderRender` (`main.ts:4315-4318`, `placedWonderSnapshot` `:4205-4210`
with `ruin` from `wonderIsRuin`). The `default` arm (cylinder + cone) is only
reached by the 5 inactive `parkowane_epoka4plus` ids, which are never placed.
Rust: `models::wonders` (`build_wonder_model`, `WonderRenderer`, 19 shapes +
`Default`, bit-exact object graphs in `tests/wonders_web_parity.rs`) →
`gpu::wonder_batches`. Missing / different before this topic: none found
(measurement below; no renderer change).

Four ROI scenes, 5 wonders each on flat hexes 2 apart (`wonder_hexes`), the
object camera at `WONDER_ZOOM` 0.7 of its distance; `scene.json` `wonders`
(`{wonderId, q, r, ownerId, ruin}`) → web `new WonderRenderer(scene,
map).sync(sc.wonders)` (default `OWNER_COLORS`; the game passes
`civColorFn`, same banner geometry). Order: `wonders` piramidy / wielka_stela
/ wiszace_ogrody / wyrocznia / roquepertuse; `wonders_b` stupa_sanchi / petra
/ hamonga / kolos / osada_aschaffenburg; `wonders_c` ziggurat / mundo_perdido
/ terakotowa_armia / koloseum / dur_sharrukin; `wonders_d` brama_narodow /
palac_weiyang / yerkapi / posag_peruna / koloseum (ruin), on hexes
10,8 / 12,10 / 12,5 / 15,7 / 10,10. One ROI per wonder; negative test
(`WEB_COMPARE_DROP_OBJECT=1`): the first wonder left out of the Rust frame.

| scene | quality | MASKED MAE / BAD% / SSIM | worst ROI (MAE / BAD% / SSIM) | result | negative (failing ROI) |
|---|---|---|---|---|---|
| `wonders` | medium | 0.11 / 0.15 / 0.9913 | wonder@10,10 0.26 / 0.51 / 0.9841 | PASS | wonder@10,8 SSIM 0.5849 → FAIL (rc 1) |
| `wonders` | high | 0.65 / 0.04 / 0.9828 | wonder@10,10 3.64 / 0.22 / 0.9348 | PASS | — |
| `wonders_b` | medium | 0.12 / 0.16 / 0.9913 | wonder@10,10 0.37 / 0.72 / 0.9759 | PASS | wonder@10,8 SSIM 0.4178 → FAIL (rc 1) |
| `wonders_b` | high | 0.61 / 0.04 / 0.9836 | wonder@10,10 1.88 / 0.28 / 0.9658 | PASS | — |
| `wonders_c` | medium | 0.12 / 0.15 / 0.9910 | wonder@12,10 0.41 / 0.08 / 0.9775 | PASS | wonder@10,8 SSIM 0.6348 → FAIL (rc 1) |
| `wonders_c` | high | 0.57 / 0.03 / 0.9837 | wonder@15,7 2.77 / 0.00 / 0.9506 | PASS | — |
| `wonders_d` | medium | 0.11 / 0.15 / 0.9912 | wonder@12,5 0.13 / 0.22 / 0.9684 | PASS | wonder@10,8 SSIM 0.6444 → FAIL (rc 1) |
| `wonders_d` | high | 0.58 / 0.04 / 0.9834 | wonder@10,10 2.18 / 0.00 / 0.9466 | PASS | — |

## Unit era scenes (R-CLAUDE-R3D-JEDNOSTKI-ERA-20261223)

The web map token is `buildUnitModel(cat, ownerColor, typeId)`
(`render/units.ts:6139,6157` at pin `07d2fbd72`): the model follows the unit
type name, never the epoch (`units.ts:1101-1106`), the culture overlay comes
from the name (`cultureFromName`, `units.ts:1016-1036`), the owner only tints.
Rust routes by type id (`model_for_or_category`, `UNIT_MODEL_TABLE`); the
table per era is checked by `tests/unit_era_variant.rs`. One scene per
`units.json` era, four units each (`typeId` + web `categoryOf` category in
`scene.json` `units`, owners 0 / 1 / 2 / 0), on hexes 10,8 / 12,5 / 13,10 /
15,7, same close-up camera as `units`:
`units_era` (Kamień) Wojownik / Łucznik egipski / Oszczepnik Zulu (Izijula) /
Taran; `units_era_b` (Brąz) Włócznik / Rydwan egipski / Hu Ben Wei (Gwardia
Tygrysa) / Wojownik mykeński; `units_era_c` (Żelazo) Falanga / Hastati /
Katapulta / Evocati. One ROI per unit; negative test
(`WEB_COMPARE_DROP_OBJECT=1`): the first unit left out of the Rust frame.

| scene | quality | MASKED MAE / BAD% / SSIM | worst ROI (MAE / BAD% / SSIM) | result | negative (failing ROI) |
|---|---|---|---|---|---|
| `units_era` | medium | 0.14 / 0.15 / 0.9926 | unit@15,7 0.89 / 0.75 / 0.9637 | PASS | unit@10,8 SSIM 0.6785 → FAIL (rc 1) |
| `units_era` | high | 0.77 / 0.05 / 0.9804 | unit@15,7 1.63 / 0.00 / 0.9610 | PASS | — |
| `units_era_b` | medium | 0.14 / 0.15 / 0.9927 | unit@15,7 0.80 / 0.54 / 0.9697 | PASS | unit@10,8 SSIM 0.6761 → FAIL (rc 1) |
| `units_era_b` | high | 0.76 / 0.04 / 0.9806 | unit@15,7 1.54 / 0.00 / 0.9641 | PASS | — |
| `units_era_c` | medium | 0.14 / 0.15 / 0.9928 | unit@15,7 0.80 / 0.59 / 0.9714 | PASS | unit@10,8 SSIM 0.6681 → FAIL (rc 1) |
| `units_era_c` | high | 0.76 / 0.04 / 0.9806 | unit@15,7 1.61 / 0.05 / 0.9616 | PASS | — |

The units are small at this zoom (~15 px): the ROI catches a missing unit,
not reliably a swapped variant of similar size; the variant itself is
pinned by the K1 table test.

## Fog edge scene (R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223)

Web (pin `07d2fbd72`): the fog-of-war edge is a hard per-hex step, no
feathering, no transparency, no edge mesh. `setFog` (`render/scene.ts:3576-3601`)
colours every prism by its own state only: visible → `baseColor`, explored →
`baseColor × FOG_EXPLORED_BRIGHTNESS` (0.175, `game/visibility.ts:31`),
unknown → `FOG_HIDDEN_COLOR` (`0x0b0d12`, `scene.ts:165`) + `ZERO_MATRIX`;
solids / coast / forests by `fogBrightnessForHex` (`render/fogDim.ts:16-26`,
`scene.ts:3283-3305`); the unknown side is `scene.background = FOG_HIDDEN_COLOR`
(`scene.ts:3647-3651`). The Rust port (`TerrainScene::set_fog`,
`gpu::fog_of_war`) already matched this; the topic adds the measurement and
the K1 test `tests/fog_edge_params.rs` (no code change of the fog itself).

`fog_edge`: the `fog` sets under the close-up camera (`OBJECT_ZOOM`) on the
corner `(8, 8)` where visible (`q < 8`), explored (`r < 8`) and unknown meet;
three ROI, each the union of the prism boxes of two hexes across one edge
(`edge_visible_explored` 7,6 | 8,6; `edge_explored_unknown` 9,7 | 9,8;
`edge_visible_unknown` 7,9 | 8,9). Negative test (`WEB_COMPARE_DROP_OBJECT=1`):
the Rust frame draws the explored hexes undimmed (visible = explored).

| quality | MASKED MAE / BAD% / SSIM | ROI vis\|expl | ROI expl\|unk | ROI vis\|unk | result |
|---|---|---|---|---|---|
| medium | 0.30 / 0.44 / 0.9917 | 0.35 / 0.39 / 0.9753 | 0.02 / 0.01 / 0.9985 | 0.02 / 0.01 / 0.9994 | PASS |
| high | 0.62 / 0.42 / 0.9843 | 0.73 / 0.39 / 0.9742 | 0.27 / 0.00 / 0.9918 | 0.09 / 0.00 / 0.9972 | PASS |
| medium, negative | 20.97 / 30.05 / 0.8560 | 44.09 / 46.35 / 0.7771 FAIL | 32.87 / 42.33 / 0.7749 FAIL | 0.02 / 0.01 / 0.9994 | FAIL (rc 1) |
| high, negative | 21.03 / 29.99 / 0.8516 | 43.83 / 46.63 / 0.7712 FAIL | 32.52 / 42.54 / 0.7742 FAIL | 0.09 / 0.00 / 0.9972 | FAIL (rc 1) |

The visible | unknown band does not involve the dim, so it stays green in
the negative test by design (it guards the hidden side: clear colour and
zero matrix).

## Shore scene (R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223)

`shore`: the base map, close-up on 3 `PlytkieMorze` hexes with both a `Morze`
and a dry-land neighbour (the outer shallow ring of the fixture), ROI = hex
prism box × 1.25 of each shallow hex. Covers the web shore of
`collectRobloxCoastWaterInst` / `collectRobloxLandCoastSandInst` /
`getCoastSharedGeometries` (`mapRenderStyle.ts:1490-1654`, flush
`scene.ts:2749-2790`): water pool, sea-edge strips and land sand strip. The
pin has no animated foam band on the coast (only the galley bow foam,
`galera-model.ts:42`). Negative (`WEB_COMPARE_DROP_OBJECT=1`): the shallow
pool / edge strips in the deep-sea colour, Rust frame only.

| quality | ROI MAE (min–max) | ROI SSIM (min) | negative ROI SSIM (max) |
|---|---|---|---|
| medium | 0.12–0.21 | 0.9890 | 0.8638 (FAIL, MAE 25.5–26.2) |
| high | 1.07–1.13 | 0.9826 | 0.8550 (FAIL, MAE 25.8–26.7) |
