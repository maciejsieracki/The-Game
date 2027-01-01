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
   Chromium (SwiftShader in medium, Mesa llvmpipe in high, see "Reference
   rasteriser") → `web.png` and `web-gl.json`; `entry.ts` applies `setFog`,
   `CityRenderer.sync` and `UnitRenderer.sync` from `scene.json`;
4. `compare.mjs` → metrics, `diff.png` (grey = |Δ|, red = |Δ| > 96, blue =
   masked cloud), `metrics.json`; `run.sh` runs every scene and exits 1 when
   any scene breaks a threshold or was drawn by another reference rasteriser.

Metrics: MAE, RMSE, BAD% (max-channel |Δ| > 48), mean 8×8 luminance SSIM —
for the full frame and with the web sky clouds masked (web pixel light grey,
Rust pixel not, inside a light web blob — see "Cloud mask and SSIM windows").

## Reference rasteriser (R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223)

| quality | web frame | samples |
|---|---|---|
| medium, low | Chromium on SwiftShader (ANGLE `swiftshader`) | 0 |
| high | Chromium on Mesa llvmpipe (ANGLE `gl-egl`) | 4 |
| high, scene with its own lower quality (`clouds_low`, `clouds_medium`) | Chromium on Mesa llvmpipe (ANGLE `gl-egl`) | 0 |

The run quality picks the rasteriser, the quality the scene is drawn at picks
the sample count: the web page multisamples only at `renderQuality: 'high'`,
and these two scenes set `low` / `medium` in `scene.json` (`opts`). They are
listed by name in `reference.mjs` (`SCENE_QUALITY`). A scene drawn at another
`renderQuality` than the list says, or with another sample count, is a FAIL in
both directions; another scene cannot leave MSAA through its `scene.json`.
Measured in high 2026-12-24, masked MAE / BAD% / SSIM: `clouds_low` 0.05 /
0.04 / 0.9991, `clouds_medium` 0.07 / 0.01 / 0.9993, worst ROI SSIM 0.9963 and
0.9975 (cloud@2#0); both negatives of each scene fail.

One definition: `reference.mjs`. After the frame, `entry.ts` reads the WebGL
renderer string and `SAMPLES` of the very context that drew it;
`render-web.mjs` writes them to `web-gl.json` and `compare.mjs` stores them in
`metrics.json` (`reference`). Another rasteriser, another sample count or a
missing read-back is a FAIL. Without Mesa's EGL driver (package `libegl1`,
which brings `libegl-mesa0` and `mesa-libgallium`) the high frame is an error;
there is no fallback to SwiftShader. `check-reference.sh <work> <scene dir>`
tests this by hiding the driver, `node --test reference.test.mjs` the rule.
`WEB_COMPARE_ANGLE=swiftshader` still draws a high frame on SwiftShader for
diagnosis: the metrics are printed, the scene FAILs.

Why: SwiftShader breaks 0.90 against llvmpipe on a small object without any
Rust (see "Small objects in high"). In high no frame metric of the 24
scenes of that measurement is worse on llvmpipe. 53 of their 191 ROIs have at least one worse
metric (unrounded values), all within the thresholds: 29 in `clouds` (SSIM
only, by at most 0.0022) and 24 in the other scenes, two of them by less than
0.00004 SSIM (`borders` border0@9,8>8,9, `hills` hill@14,12), five in the
wonder / unit era scenes (by at most 0.0002 SSIM or 0.04 BAD%). Largest: SSIM
0.9409 → 0.9309 in `borders` border1@13,5>13,6, MAE +0.22 in `borders`
border0@11,8>12,7, BAD% +0.20 in `hills` hill@17,8.

Most of what is left is the orientation of the sample pattern: the WebGL
framebuffer is bottom-up, so the pattern is mirrored vertically in the image.
An experiment (the web page drawn upside down on llvmpipe, then flipped back;
Rust unchanged) lowers the masked MAE from 0.46–0.78 to 0.05–0.14 in the 18
scenes tried: `terrain`, `cities`, `units`, `improvements`, `resources`,
`clouds`, `selection`, `borders`, `animals`, `camps`, `hills`, the four
`wonders*` and the three `units_era*` (`terrain` and `clouds` are the same
frame). A larger ROI residual after it (MAE > 1) is left in `camps` camp@10,8
(1.08, cause not measured). (Four wonders were above 1 too, before their shadow
flags were fixed; not repeated since, see "Wonder scenes".)

**What this does not prove.** Rust renders on lavapipe, the Vulkan front end of
the same Mesa rasteriser, so a defect of that rasteriser is common to both
frames and invisible here. Agreement in high is not evidence of agreement on a
physical GPU. A missing object is still seen (negatives below), with the
exceptions listed there.

## Measurement (2026-12-24, Mesa 25.2.8, Chromium 159, 640 × 400)

Every value is MAE / BAD% / SSIM; all rows were measured again in one run per
quality with the 47 scenes then in the list; the worst ROI is the one with the
lowest SSIM. The high rows were measured again on 2026-12-24 with the 51 scenes then in the list,
after the fix of "Shadows on merged decor"; it left every medium frame unchanged. The rows of the
scenes changed by "Terraces and stat plates" were measured again the same day. Older tables
of this file (2026-12-22) described earlier renderer states and were removed;
they are in the git history. Two web runs of the same page give identical
PNGs in both qualities.

Medium (Rust lavapipe vs Chromium SwiftShader):

| scene | FULL | MASKED | worst ROI | result |
|---|---|---|---|---|
| terrain | 0.21 / 0.08 / 0.9954 | 0.21 / 0.08 / 0.9955 | — | PASS |
| rivers | 0.13 / 0.16 / 0.9898 | 0.13 / 0.16 / 0.9898 | river@16,5 0.38 / 0.55 / 0.9778 | PASS |
| fog | 0.18 / 0.05 / 0.9966 | 0.18 / 0.05 / 0.9966 | — | PASS |
| cities | 0.17 / 0.17 / 0.9913 | 0.17 / 0.17 / 0.9913 | city@12,5 0.67 / 0.27 / 0.9910 | PASS |
| units | 0.13 / 0.15 / 0.9927 | 0.13 / 0.15 / 0.9927 | unit@15,7 0.69 / 0.53 / 0.9674 | PASS |
| large | 0.42 / 0.46 / 0.9914 | 0.42 / 0.46 / 0.9914 | — | PASS |
| improvements | 0.10 / 0.12 / 0.9937 | 0.10 / 0.12 / 0.9937 | improvement@10,8 0.31 / 0.41 / 0.9829 | PASS |
| resources | 0.12 / 0.16 / 0.9913 | 0.12 / 0.16 / 0.9913 | resource@10,8 0.09 / 0.13 / 0.9928 | PASS |
| villages | 0.13 / 0.16 / 0.9912 | 0.13 / 0.16 / 0.9912 | village@12,5 0.24 / 0.37 / 0.9870 | PASS |
| coast | 0.11 / 0.13 / 0.9933 | 0.11 / 0.13 / 0.9933 | waterPool@22,4 0.45 / 0.74 / 0.9815 | PASS |
| clouds | 0.21 / 0.08 / 0.9954 | 0.21 / 0.08 / 0.9955 | cloud@2#0 0.43 / 0.14 / 0.9786 | PASS |
| selection | 0.12 / 0.12 / 0.9928 | 0.12 / 0.12 / 0.9928 | route 0.31 / 0.18 / 0.9908 | PASS |
| borders | 0.11 / 0.10 / 0.9937 | 0.11 / 0.10 / 0.9937 | border0@11,8>11,9 0.97 / 0.31 / 0.9028 | PASS |
| metals | 0.10 / 0.12 / 0.9937 | 0.10 / 0.12 / 0.9937 | metal@12,5 0.11 / 0.13 / 0.9871 | PASS |
| animals | 0.12 / 0.16 / 0.9913 | 0.12 / 0.16 / 0.9913 | animal@10,8 0.17 / 0.00 / 0.9992 | PASS |
| camps | 0.09 / 0.10 / 0.9934 | 0.09 / 0.10 / 0.9934 | camp@12,5 0.15 / 0.14 / 0.9949 | PASS |
| hills | 0.16 / 0.12 / 0.9930 | 0.16 / 0.12 / 0.9930 | hill@15,8 0.52 / 0.45 / 0.9720 | PASS |
| wonders | 0.11 / 0.15 / 0.9913 | 0.11 / 0.15 / 0.9913 | wonder@10,10 0.26 / 0.51 / 0.9841 | PASS |
| wonders_b | 0.12 / 0.16 / 0.9913 | 0.12 / 0.16 / 0.9913 | wonder@10,10 0.37 / 0.72 / 0.9759 | PASS |
| wonders_c | 0.12 / 0.15 / 0.9910 | 0.12 / 0.15 / 0.9910 | wonder@12,10 0.41 / 0.08 / 0.9775 | PASS |
| wonders_d | 0.11 / 0.15 / 0.9912 | 0.11 / 0.15 / 0.9912 | wonder@12,5 0.13 / 0.22 / 0.9684 | PASS |
| cities-size | 0.22 / 0.11 / 0.9934 | 0.22 / 0.11 / 0.9934 | city@12,5 0.46 / 0.48 / 0.9758 | PASS |
| units_era | 0.13 / 0.15 / 0.9926 | 0.13 / 0.15 / 0.9926 | unit@15,7 0.81 / 0.75 / 0.9638 | PASS |
| units_era_b | 0.13 / 0.15 / 0.9927 | 0.13 / 0.15 / 0.9927 | unit@15,7 0.71 / 0.54 / 0.9699 | PASS |
| units_era_c | 0.13 / 0.15 / 0.9929 | 0.13 / 0.15 / 0.9929 | unit@15,7 0.71 / 0.59 / 0.9715 | PASS |
| fog_edge | 0.07 / 0.07 / 0.9961 | 0.07 / 0.07 / 0.9961 | edge_visible_explored 0.35 / 0.39 / 0.9753 | PASS |
| clouds_low | 0.13 / 0.10 / 0.9966 | 0.13 / 0.10 / 0.9966 | cloud@2#0 0.44 / 0.15 / 0.9783 | PASS |
| clouds_medium | 0.21 / 0.08 / 0.9954 | 0.21 / 0.08 / 0.9955 | cloud@2#0 0.43 / 0.14 / 0.9786 | PASS |
| shore | 0.11 / 0.08 / 0.9961 | 0.10 / 0.08 / 0.9960 | shore@12,14 0.21 / 0.29 / 0.9890 | PASS |
| fog_objects | 0.11 / 0.10 / 0.9935 | 0.11 / 0.10 / 0.9935 | fog_object@7,4 0.48 / 0.60 / 0.9796 | PASS |
| borders_multi | 0.16 / 0.13 / 0.9923 | 0.16 / 0.13 / 0.9923 | contact1-2@11,8>12,8 0.26 / 0.11 / 0.9733 | PASS |
| unit_moved | 0.25 / 0.21 / 0.9928 | 0.25 / 0.21 / 0.9930 | unit_figure 1.45 / 2.36 / 0.9625 | PASS |
| unit_march | 0.14 / 0.16 / 0.9906 | 0.14 / 0.16 / 0.9906 | left_hex@10,12 0.22 / 0.26 / 0.9772 | PASS |
| small_objects | 0.18 / 0.29 / 0.9871 | 0.18 / 0.29 / 0.9871 | miedz@9,10#3 0.05 / 0.00 / 0.9932 | PASS |

High (Rust lavapipe MSAA 4× vs Chromium llvmpipe MSAA 4×):

| scene | FULL | MASKED | worst ROI | result |
|---|---|---|---|---|
| terrain | 0.71 / 0.01 / 0.9876 | 0.71 / 0.01 / 0.9876 | — | PASS |
| rivers | 0.45 / 0.04 / 0.9908 | 0.45 / 0.04 / 0.9908 | river@16,5 1.12 / 0.06 / 0.9802 | PASS |
| fog | 0.57 / 0.01 / 0.9911 | 0.57 / 0.01 / 0.9911 | — | PASS |
| cities | 0.64 / 0.03 / 0.9880 | 0.64 / 0.03 / 0.9880 | city@10,8 1.41 / 0.02 / 0.9821 | PASS |
| units | 0.62 / 0.02 / 0.9872 | 0.62 / 0.02 / 0.9872 | unit@12,5 1.48 / 0.00 / 0.9704 | PASS |
| large | 1.93 / 0.25 / 0.9740 | 1.93 / 0.25 / 0.9740 | — | PASS |
| improvements | 0.58 / 0.02 / 0.9879 | 0.58 / 0.02 / 0.9879 | improvement@10,8 1.66 / 0.14 / 0.9523 | PASS |
| resources | 0.57 / 0.02 / 0.9882 | 0.57 / 0.02 / 0.9882 | resource@12,5 0.39 / 0.00 / 0.9676 | PASS |
| villages | 0.59 / 0.02 / 0.9878 | 0.59 / 0.02 / 0.9878 | village@13,10 0.91 / 0.00 / 0.9748 | PASS |
| coast | 0.64 / 0.02 / 0.9885 | 0.64 / 0.02 / 0.9885 | waterPool@22,2 0.96 / 0.00 / 0.9640 | PASS |
| clouds | 0.71 / 0.01 / 0.9876 | 0.71 / 0.01 / 0.9876 | cloud@174#0 0.81 / 0.00 / 0.9800 | PASS |
| selection | 0.61 / 0.03 / 0.9882 | 0.61 / 0.03 / 0.9882 | route 1.07 / 0.02 / 0.9821 | PASS |
| borders | 0.58 / 0.03 / 0.9881 | 0.58 / 0.03 / 0.9881 | border1@13,5>13,6 2.28 / 0.35 / 0.9309 | PASS |
| metals | 0.58 / 0.02 / 0.9879 | 0.58 / 0.02 / 0.9879 | metal@12,5 0.70 / 0.00 / 0.9796 | PASS |
| animals | 0.57 / 0.02 / 0.9883 | 0.57 / 0.02 / 0.9883 | animal@10,8 0.66 / 0.00 / 0.9523 | PASS |
| camps | 0.57 / 0.02 / 0.9882 | 0.57 / 0.02 / 0.9882 | camp@12,5 1.35 / 0.05 / 0.9772 | PASS |
| hills | 0.67 / 0.02 / 0.9883 | 0.67 / 0.02 / 0.9883 | hill@17,8 1.70 / 0.20 / 0.9697 | PASS |
| wonders | 0.45 / 0.02 / 0.9898 | 0.45 / 0.02 / 0.9898 | wonder@15,7 1.26 / 0.00 / 0.9845 | PASS |
| wonders_b | 0.46 / 0.02 / 0.9898 | 0.46 / 0.02 / 0.9898 | wonder@15,7 1.12 / 0.05 / 0.9814 | PASS |
| wonders_c | 0.46 / 0.02 / 0.9897 | 0.46 / 0.02 / 0.9897 | wonder@15,7 2.50 / 0.00 / 0.9576 | PASS |
| wonders_d | 0.46 / 0.02 / 0.9895 | 0.46 / 0.02 / 0.9895 | wonder@10,10 1.16 / 0.04 / 0.9554 | PASS |
| cities-size | 0.71 / 0.02 / 0.9882 | 0.71 / 0.02 / 0.9882 | city@15,7 2.10 / 0.15 / 0.9577 | PASS |
| units_era | 0.62 / 0.03 / 0.9872 | 0.62 / 0.03 / 0.9872 | unit@15,7 1.34 / 0.00 / 0.9702 | PASS |
| units_era_b | 0.62 / 0.02 / 0.9874 | 0.62 / 0.02 / 0.9874 | unit@15,7 1.29 / 0.00 / 0.9722 | PASS |
| units_era_c | 0.62 / 0.02 / 0.9874 | 0.62 / 0.02 / 0.9874 | unit@15,7 1.33 / 0.03 / 0.9705 | PASS |
| fog_edge | 0.31 / 0.03 / 0.9929 | 0.31 / 0.03 / 0.9929 | edge_visible_explored 0.49 / 0.22 / 0.9932 | PASS |
| clouds_low | 0.05 / 0.04 / 0.9991 | 0.05 / 0.04 / 0.9991 | cloud@2#0 0.21 / 0.10 / 0.9963 | PASS |
| clouds_medium | 0.07 / 0.01 / 0.9993 | 0.07 / 0.01 / 0.9993 | cloud@2#0 0.15 / 0.00 / 0.9975 | PASS |
| shore | 0.50 / 0.01 / 0.9914 | 0.50 / 0.01 / 0.9914 | shore@15,14 0.96 / 0.00 / 0.9857 | PASS |
| fog_objects | 0.32 / 0.04 / 0.9921 | 0.32 / 0.04 / 0.9921 | fog_object@7,4 1.39 / 0.12 / 0.9567 | PASS |
| borders_multi | 0.77 / 0.03 / 0.9864 | 0.77 / 0.03 / 0.9864 | contact0-1@12,6>12,7 1.19 / 0.00 / 0.9695 | PASS |
| unit_moved | 0.57 / 0.05 / 0.9887 | 0.57 / 0.05 / 0.9887 | unit_figure 2.62 / 0.41 / 0.9438 | PASS |
| unit_march | 0.67 / 0.07 / 0.9871 | 0.67 / 0.07 / 0.9871 | unit_figure 2.93 / 2.21 / 0.9395 | PASS |
| small_objects | 0.30 / 0.16 / 0.9890 | 0.30 / 0.16 / 0.9890 | owce@10,10#0 0.68 / 0.00 / 0.9781 | PASS |

All 121 scenes of `run.sh --list-scenes` are on the high list of CI.
`clouds_low` and `clouds_medium` are drawn there without MSAA on both sides
(see "Reference rasteriser"). The scenes without a row above have their results
in their own sections: `labels_*`, `culture_religion_range`, `city_okolica`,
`worker_fields`, `token_signs`, `general_ring*`, `move_range`, `relief_objects`, `galley`,
`herd_oasis`, `roads`, `trade_routes`,
`siege`, `build_highlight`, `terraces`, `unit_plates`, `owner_colors`, `battle_*`,
`map_flat`, `map_flattened`, `map_hills`, `map_mountains`, `map_forest`,
`fog_sight`, `stack_moved`, `unit_embarked`, `city_entered`, `unit_set_*`,
`reveal_land`, `reveal_rivers`.

The `shadow:*` ROIs of the city and unit scenes are not in this table, see
"Shadow ROIs".

Negatives (`WEB_COMPARE_DROP_OBJECT=1`, first object missing in Rust only);
every one is a FAIL (rc 1) by the ROI, while the whole frame still passes.
Margin = 0.90 − SSIM of the failing ROI:

| scene | failing ROI | high | high without the drop (SSIM) | margin | medium | margin |
|---|---|---|---|---|---|---|
| cities | city@10,8 | 22.80 / 30.14 / 0.4756 | 0.9821 | 0.4244 | 22.59 / 29.68 / 0.4767 | 0.4233 |
| units | unit@10,8 | 4.45 / 7.41 / 0.7011 | 0.9752 | 0.1989 | 4.91 / 9.52 / 0.6785 | 0.2215 |
| improvements | improvement@10,8 | 6.32 / 10.62 / 0.7366 | 0.9523 | 0.1634 | 5.88 / 10.48 / 0.7141 | 0.1859 |
| resources | resource@10,8 | 4.16 / 8.30 / 0.7551 | 0.9759 | 0.1449 | 3.14 / 8.83 / 0.7651 | 0.1349 |
| villages | village@10,8 | 12.45 / 21.00 / 0.5102 | 0.9773 | 0.3898 | 11.23 / 21.53 / 0.4971 | 0.4029 |
| coast | coast@15,8 | 10.05 / 15.67 / 0.8071 | 0.9803 | 0.0929 | 9.28 / 16.64 / 0.8091 | 0.0909 |
| clouds | cloud@0#0 | 11.18 / 10.42 / 0.7554 | 0.9877 | 0.1446 | 10.96 / 9.97 / 0.7489 | 0.1511 |
| selection | selection | 9.06 / 10.88 / 0.6477 | 0.9852 | 0.2523 | 9.00 / 9.79 / 0.6496 | 0.2504 |
| borders | border0@11,8>12,8 | 26.43 / 53.12 / 0.7721 | 0.9946 | 0.1279 | 25.21 / 51.88 / 0.7941 | 0.1059 |
| metals | metal@10,8 | 2.96 / 3.90 / 0.8291 | 0.9817 | 0.0709 | 2.38 / 4.24 / 0.8234 | 0.0766 |
| animals | animal@10,8 | 2.18 / 2.11 / 0.3407 | 0.9523 | 0.5593 | 2.18 / 1.84 / 0.3812 | 0.5188 |
| camps | camp@10,8 | 10.99 / 20.90 / 0.4828 | 0.9785 | 0.4172 | 10.05 / 23.31 / 0.4452 | 0.4548 |
| hills | hill@15,8 | 6.02 / 6.35 / 0.7700 | 0.9893 | 0.1300 | 4.89 / 7.26 / 0.7316 | 0.1684 |
| wonders | wonder@10,8 | 17.76 / 28.73 / 0.5908 | 0.9951 | 0.3092 | 17.32 / 28.88 / 0.5849 | 0.3151 |
| wonders_b | wonder@10,8 | 19.86 / 27.07 / 0.4403 | 0.9817 | 0.4597 | 18.70 / 25.90 / 0.4178 | 0.4822 |
| wonders_c | wonder@10,8 | 13.64 / 21.81 / 0.6712 | 0.9918 | 0.2288 | 13.03 / 31.33 / 0.6348 | 0.2652 |
| wonders_d | wonder@10,8 | 12.79 / 21.16 / 0.6463 | 0.9945 | 0.2537 | 11.62 / 27.67 / 0.6444 | 0.2556 |
| units_era | unit@10,8 | 4.45 / 7.41 / 0.7011 | 0.9752 | 0.1989 | 4.91 / 9.52 / 0.6785 | 0.2215 |
| units_era_b | unit@10,8 | 4.56 / 7.24 / 0.7005 | 0.9748 | 0.1995 | 4.97 / 9.45 / 0.6761 | 0.2239 |
| units_era_c | unit@10,8 | 4.83 / 7.80 / 0.6918 | 0.9777 | 0.2082 | 5.26 / 9.70 / 0.6681 | 0.2319 |

(`clouds` fails in 2 ROIs, `borders` in 24; the first is shown.) `terrain`,
`fog` and `large` have no object to drop. Leaving out the rivers
(`WEB_COMPARE_NO_RIVERS=1`) in `rivers` is caught by the river ROIs, see
"River ROIs"; the frame thresholds alone still do not catch it.

Not every single object is caught by these scenes either (each map object left
out alone, experiment 2026-12-23; clay, copper, sheep and ore are caught by
`small_objects` since R-CLAUDE-R3D-D1-CLAY-ROI-20261223, see "Small objects
scene"; the sheep and the farm on a hill since "Deposits and improvements": the
farm of `hills` in `hills` itself, the sheep in `map_hills`). In high these passed: `resources` ore (SSIM 0.9386) and clay (0.9195),
`metals` copper (0.9006), `animals` sheep (0.9881, the same
value as with the sheep), `hills` sheep (0.9656) and farm (0.9400). The same
six pass against SwiftShader in high (0.9214, 0.9206, 0.9014, 0.9848, 0.9615,
0.9342), so the reference did not change the sensitivity. In medium ore
(0.7513) and copper (0.8611) are caught, the other four are not. In `units`,
`units_era*` and `wonders*` every one of the 36 objects left out alone is
caught in both qualities; the narrowest is `units_era_b` unit@12,5 (Rydwan
egipski), SSIM 0.8885 high / 0.8819 medium.

Thresholds (masked; from the measurement with a margin): MAE ≤ 8,
BAD% ≤ 12, SSIM ≥ 0.90.

## Known causes of the differences

1. Fixed by R-CLAUDE-R3D-CHMURY-20261222: sky clouds were drawn by the web
   only (the whole FULL-frame gap before that topic).
2. Cloud shadows: none in the pin (puffs keep `castShadow = false`, the
   material is transparent; the compared scene has shadows off anyway —
   `renderQuality: 'medium'`).
3. Edge rasterisation — one-pixel speckles along hex edges: SwiftShader vs
   llvmpipe in medium, the mirrored MSAA sample pattern in high.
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

High, MAE / BAD% / SSIM (2026-12-23, llvmpipe reference):

| | FULL | MASKED |
|---|---|---|
| `terrain`, Rust without MSAA | 1.52 / 0.68 / 0.9611 | 1.51 / 0.68 / 0.9614 |
| `terrain`, Rust MSAA 4× | 0.71 / 0.01 / 0.9876 | 0.71 / 0.01 / 0.9876 |
| `units`, Rust without MSAA | 1.22 / 0.42 / 0.9676 | 1.22 / 0.42 / 0.9676 |
| `units`, Rust MSAA 4× | 0.62 / 0.02 / 0.9872 | 0.62 / 0.02 / 0.9872 |

Scenes are combined with the quality mode: `WEB_COMPARE_QUALITY` /
`WEB_COMPARE_MSAA` apply to every scene of `WEB_COMPARE_SCENES`. The sub-pixel
unit plate bars (finding 1 below) are covered by some of the 4 samples with
MSAA and show as blended strips instead of all-or-nothing rows.

## Scenes (R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222)

`WEB_COMPARE_SCENES` (space separated):

| scene | input (same on both sides) |
|---|---|
| `terrain` | base 24 × 16 fixture, fog off (the scene above) |
| `rivers` | `fixture::river_map` 24 × 16, close-up (`camDist × 0.3`) on the lower course and mouth of the first river, river ROIs (see "River ROIs") |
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

Results: see "Measurement" above. The objects cover < 0.3 % of the frame, so
the whole-frame metrics barely see them; the ROI gate below measures them.

Findings (within the thresholds, not fixed here):
1. Unit plate fills: the movement / HP bars are `PLATE_BAR_H = 0.056·HEX_R`
   tall (`unitStatPlate.ts:94`, pin `07d2fbd72`), under one pixel at the
   start zoom; without MSAA (medium) a fill quad that misses every pixel
   centre is not rasterised. Same cause as known difference 3; the scene
   therefore uses the close-up camera above.
2. City badge civ icon: closed by R-CLAUDE-R3D-MEDALION-OBRAZY-20261222, see
   "Badge medallion images".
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
| `resources` | `hex.nakladka` zloze_konia / zloze_rudy / zloze_gliny on 3 flat hexes | one per hex | horse deposit left out (the clay pit alone is not caught here: ROI SSIM 0.9018 medium / 0.9195 high; `small_objects` catches it) |
| `villages` | `wioska.istnieje` / `village_present` on 3 flat hexes | one per hex | first village left out |
| `coast` | the base map, close-up on 3 land hexes next to water | hex prism box × 1.25; one per `waterPool` instance in the frame (see "Coast layers") | first coast hex flooded (deep sea); `WEB_COMPARE_DROP_COAST=<layer>` |
| `clouds` | the base map, start camera (`addRobloxSkyDecor`, medium) | one per cloud puff in the frame | first puff left out |
| `clouds_low` | as `clouds`, `renderQuality`/`mapDetailQuality` low (`scene.json` `opts`; `robloxLite` → 14 clouds) | one per cloud puff in the frame | first puff left out; `WEB_COMPARE_WRONG_CLOUDS=1`: clouds of the other `robloxLite` (ROIs over both sets) |
| `clouds_medium` | as `clouds`, both qualities medium (small map: not lite, 36 clouds) | one per cloud puff in the frame | as `clouds_low` |
| `selection` | `setSelectionHex` + `setHighlight` (hex + 6 neighbours) + `setPathRoute` (3 steps, no turn labels) | ring / highlight / route | ring left out |

Web side (`entry.ts`, `scene.json` `mapObjects: true`): the `main.ts`
functions `rebuildResourceOverlays` (`:3233-3264`, `compactDepositAtEdge`
`:3058-3094`), `spawnImprovementMesh` (`:17043-17102`; terraces with
their hill and `hideDecorAtHex`, no other decor hide) and `syncVillageMeshes` (`:3360-3399`) re-implemented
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
| `metals` | `HexExt.zloze` zloto / miedz / cyna / zelazo on 4 flat hexes, `scene.json` `depositEra: 2` (`map.json` `zloze`) | one per shown deposit; hidden iron (min era 3): hex prism box `hidden_metal@q,r` | gold left out (copper alone is caught in medium, ROI SSIM 0.8611, not in high, 0.9006; `small_objects` catches it in both) |
| `animals` | `hex.nakladka` zloze_bydla / zloze_owiec / zloze_lamy on 3 flat hexes (`bydlo` / `owce` meshes, suppressed overlays, llama overlay) | one per hex | cattle left out |
| `camps` | `scene.json` `camps` (2 flat hexes) → `buildObozBarbarzyncow()` as `syncCampMeshes` (`main.ts:3401-3427`) | one per camp | first camp left out |
| `hills` | `hex.ulepszenia` kopalnia_miedzi / kamieniolom / owce / farma on 4 `Wzgorza` hexes without terraces (relief kept for the first three, the solid under the farm hidden) | one per hex | copper mine left out |

Camps: the renderer has no DTO path for barbarian camps
(`improvements::sync` module docs, NIE_ZMIERZONO), so the test builds the
pin groups from the ported model (`models::misc::build_oboz_barbarzyncow`);
the scene measures the model and its placement, not a runtime sync path.

Results and negatives: see "Measurement" above (thresholds unchanged).

`animals` in high: the cattle pair is 7 × 6 px on screen in a ROI of
20 × 19 px (4 SSIM windows), so single MSAA samples decide the SSIM: 0.8597
against SwiftShader (FAIL), 0.9523 against llvmpipe (PASS, in the high CI step
since R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223). See "Small objects
in high" below. The livestock / sheep models are this small in the web frame
too (same `buildImprovementSectored` layer), so the ROIs of `animals` and
`hills` are small (17-31 px).

### Small objects in high (R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223)

`animals` / high, ROI animal@10,8 (cattle), checked against pin `07d2fbd72`
while the high reference was still SwiftShader:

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

The same web page rendered by Mesa llvmpipe (now the high reference) separates the rasteriser from the port (ROI SSIM; MAE):

| pair (high) | animal@10,8 | animal@12,5 | animal@13,10 |
|---|---|---|---|
| web SwiftShader vs Rust (the gate until 2026-12-23) | **0.8597**; 1.09 | 0.9848; 1.33 | 0.9682; 0.96 |
| web SwiftShader vs web llvmpipe (no Rust at all) | **0.8980**; 0.84 | 0.9956; 0.43 | 0.9883; 0.57 |
| web llvmpipe vs Rust (the gate now) | 0.9523; 0.66 | 0.9881; 1.10 | 0.9652; 1.15 |
| web llvmpipe vs Rust drawn bottom-up (experiment) | 0.9998; 0.15 | 1.0000; 0.00 | 0.9966; 0.07 |

The reference breaks 0.90 against itself on another rasteriser, and with the
same rasteriser and sample orientation the port matches it. So this is not a
port defect; nothing was changed in the renderer (drawing bottom-up or
snapping to 1/16 px would copy a reference quirk into the game, as rejected
in R-CLAUDE-R3D-PASKI-HIGH) and the thresholds are unchanged. The high
reference moved to llvmpipe instead, and `animals` is in the high list.

## CI (R-CLAUDE-R3D-WEB-COMPARE-CI-20261222)

Job `web-compare` of `.github/workflows/rust-renderer.yml` runs the same
pipeline on `ubuntu-latest`: stable Rust, Mesa lavapipe
(`mesa-vulkan-drivers`) as the wgpu adapter, Mesa EGL (`libegl1`) for the
llvmpipe reference of the high step, `build-web.sh`, Chromium
installed by the pin's own `playwright-core` (`CHROMIUM_PATH` from
`chromium.executablePath()`), then `run.sh` with the unchanged thresholds of
`compare.mjs`. A `SKIPPED [web_compare]` line (no adapter) fails the job.
`web.png`, `rust.png`, `diff.png`, `metrics.json`, `scene.json` of each scene (`<scene>/`) and the log are uploaded as
the artifact `web-compare-<run id>` also when the step fails.

Since R-CLAUDE-R3D-CI-SCENY-HIGH-20261222: the job paths under `RUNNER_TEMP`
are set via `GITHUB_ENV` (the `runner` context in job-level `env` made GitHub
reject the whole workflow file, 0 jobs, from 2c84eb604 on). The medium step
runs `WEB_COMPARE_SCENES=all` — the scene list `run.sh --list-scenes` reads
from `tests/gpu_web_compare.rs`, so a new scene there runs in CI without a
yml edit; `--require-roi` applies to `run.sh --list-roi-scenes` and to any
scene whose `scene.json` has `roi`. A second step runs an explicit list (today
all 121 scenes) at `WEB_COMPARE_QUALITY=high` (Rust MSAA 4×, the step fails without
`msaa samples=4`) with the same thresholds. `WEB_COMPARE_OUT=medium|high`
keeps the two result sets apart (`web_compare/<out>/<scene>/`). A third step
runs `check-reference.sh`.

The llvmpipe part was checked locally only, with Chromium 159 in a clean Ubuntu
24.04 root holding the packages of the job (with `libegl1`: llvmpipe, samples 4;
without: error). The job itself installs Chromium 149 of the pin's
playwright-core and has not run on GitHub with this change yet.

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
the Rust frame only; results in "Measurement" above.

## Badge medallion images (R-CLAUDE-R3D-MEDALION-OBRAZY-20261222)

Both sides now paint the city badges with the medallion images of the pin
(`main.ts:10361-10362`): civ sigil `civIconSvg(id, 40)` and leader portrait
`leaderPortraitUrl(civId, era)`. Rust: `BundledBadgeAssets`
(`src/cities/overlay/badge_assets.rs`, files in `assets/badge/`) passed to
`city_badge_sprites`. Web: `entry.ts` injects the same two functions
(re-implemented 1:1, because esbuild does not bundle `import.meta.glob`)
over the pin files of the scene civ (`grecy`) and waits 1.5 s for the
asynchronous `Image.onload` repaints before the frame.

Object ROIs, 2026-12-23 (MAE / BAD% / SSIM):

| ROI | medium | high |
|---|---|---|
| city@10,8 | 0.67 / 0.25 / 0.9917 | 1.41 / 0.02 / 0.9821 |
| city@12,5 | 0.67 / 0.27 / 0.9910 | 1.80 / 0.20 / 0.9858 |
| city@13,10 | 0.81 / 0.06 / 0.9936 | 1.20 / 0.02 / 0.9925 |
| unit@10,8 | 0.25 / 0.22 / 0.9873 | 1.04 / 0.00 / 0.9758 |
| unit@12,5 | 0.16 / 0.23 / 0.9945 | 1.48 / 0.00 / 0.9704 |
| unit@13,10 | 0.72 / 0.78 / 0.9720 | 0.95 / 0.28 / 0.9867 |
| unit@15,7 | 0.69 / 0.53 / 0.9674 | 1.18 / 0.02 / 0.9748 |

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

The ROI values are in the table of "Badge medallion images" above (crops
web | Rust | |Δ|×4 in
`dyspozycje/autobot/runs/R-CLAUDE-R3D-FONTY-PARYTET-20261222/wycinki/`).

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
0.19 → 0.82 at that time) and would put a reference-specific rasteriser quirk into the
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

A ROI with `cloudMask: false` in `scene.json` skips the mask and is measured on
every pixel (R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231). Only the ROIs of the
terrain scenes set it: polar land (`0xeef2f8`) is itself a light grey blob, so
the mask would cut every dark Rust pixel on it out of the ROI and judge only the
correct ones. Those scenes assert that no sky cloud is in front of a ROI. The
whole frame and the ROIs of all other scenes keep the mask.

Measured then on the same frames (llvmpipe vs Chromium SwiftShader, in high
too; 13 scenes × medium/high, plus the `WEB_COMPARE_DROP_OBJECT=1` negatives): every verdict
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

Measured 2026-12-23 against the current references (medium SwiftShader, high
Mesa llvmpipe with MSAA 4×, see "Reference rasteriser"):

| scene | quality | MASKED MAE / BAD% / SSIM | worst ROI (MAE / BAD% / SSIM) | result | negative (failing ROI) |
|---|---|---|---|---|---|
| `wonders` | medium | 0.11 / 0.15 / 0.9913 | wonder@10,10 0.26 / 0.51 / 0.9841 | PASS | wonder@10,8 SSIM 0.5849 → FAIL (rc 1) |
| `wonders` | high | 0.45 / 0.02 / 0.9898 | wonder@15,7 1.26 / 0.00 / 0.9845 | PASS | wonder@10,8 SSIM 0.5908 → FAIL (rc 1) |
| `wonders_b` | medium | 0.12 / 0.16 / 0.9913 | wonder@10,10 0.37 / 0.72 / 0.9759 | PASS | wonder@10,8 SSIM 0.4178 → FAIL (rc 1) |
| `wonders_b` | high | 0.46 / 0.02 / 0.9898 | wonder@15,7 1.12 / 0.05 / 0.9814 | PASS | wonder@10,8 SSIM 0.4403 → FAIL (rc 1) |
| `wonders_c` | medium | 0.12 / 0.15 / 0.9910 | wonder@12,10 0.41 / 0.08 / 0.9775 | PASS | wonder@10,8 SSIM 0.6348 → FAIL (rc 1) |
| `wonders_c` | high | 0.46 / 0.02 / 0.9897 | wonder@15,7 2.50 / 0.00 / 0.9576 | PASS | wonder@10,8 SSIM 0.6712 → FAIL (rc 1) |
| `wonders_d` | medium | 0.11 / 0.15 / 0.9912 | wonder@12,5 0.13 / 0.22 / 0.9684 | PASS | wonder@10,8 SSIM 0.6444 → FAIL (rc 1) |
| `wonders_d` | high | 0.46 / 0.02 / 0.9895 | wonder@10,10 1.16 / 0.04 / 0.9554 | PASS | wonder@10,8 SSIM 0.6463 → FAIL (rc 1) |

Fixed by R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223: the platforms of
`roquepertuse` and `osada_aschaffenburg` (wonder@10,10 of `wonders` and
`wonders_b`) carried diagonal dark bands in high that the web does not have.
The port gave a whole wonder `castShadow` and `receiveShadow`, while in the web
only `box` sets both (`wonderModels.ts:38-39`); `cyl` and `cone` only cast
(`:49`, `:59`) and the colosseum arena only receives (`:278`), so the platforms
(`cyl`) must not receive. Light, bias 0, normal bias 0, near 0.5, far 500,
extent 70, map 1024 and PCF soft were already the web ones and are unchanged.
The flags now follow each mesh.

What drew the bands (experiments, share of the band pixels darkened): with only
the two platform cylinders casting, 66 % on `roquepertuse` (self-shadowing) and
10 % on `osada_aschaffenburg`; with only the other parts casting (palisade,
huts, gate), 79 % and 95 %. With `receiveShadow` switched on for `cyl` / `cone`
in the web, the web draws the same bands (patch 129-138, ROI against the old
Rust frame 0.67 / 0.9855 and 0.51 / 0.9868), so the shadow map and filter agree
and only the flags were wrong.

| wonder@10,10, high | before (MAE / SSIM) | after | red channel of a flat 25 × 10 px patch: web, before, after |
|---|---|---|---|
| `wonders` roquepertuse | 3.14 / 0.9491 | 0.68 / 0.9847 | no flat patch |
| `wonders_b` osada_aschaffenburg | 1.52 / 0.9808 | 0.51 / 0.9869 | 138, 129-138, 138 |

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

Measured 2026-12-23 against the current references (medium SwiftShader, high
Mesa llvmpipe with MSAA 4×, see "Reference rasteriser"):

| scene | quality | MASKED MAE / BAD% / SSIM | worst ROI (MAE / BAD% / SSIM) | result | negative (failing ROI) |
|---|---|---|---|---|---|
| `units_era` | medium | 0.13 / 0.15 / 0.9926 | unit@15,7 0.81 / 0.75 / 0.9638 | PASS | unit@10,8 SSIM 0.6785 → FAIL (rc 1) |
| `units_era` | high | 0.62 / 0.03 / 0.9872 | unit@15,7 1.34 / 0.00 / 0.9702 | PASS | unit@10,8 SSIM 0.7011 → FAIL (rc 1) |
| `units_era_b` | medium | 0.13 / 0.15 / 0.9927 | unit@15,7 0.71 / 0.54 / 0.9699 | PASS | unit@10,8 SSIM 0.6761 → FAIL (rc 1) |
| `units_era_b` | high | 0.62 / 0.02 / 0.9874 | unit@15,7 1.29 / 0.00 / 0.9722 | PASS | unit@10,8 SSIM 0.7005 → FAIL (rc 1) |
| `units_era_c` | medium | 0.13 / 0.15 / 0.9929 | unit@15,7 0.71 / 0.59 / 0.9715 | PASS | unit@10,8 SSIM 0.6681 → FAIL (rc 1) |
| `units_era_c` | high | 0.62 / 0.02 / 0.9874 | unit@15,7 1.33 / 0.03 / 0.9705 | PASS | unit@10,8 SSIM 0.6918 → FAIL (rc 1) |

The units are small at this zoom (~15 px): the ROI catches a missing unit,
not reliably a swapped variant of similar size; the variant itself is
pinned by the K1 table test, and all units are judged closer in
"Every unit".

## City size scene (R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223)

`cities-size`: the look of a city by population and era. The web picks era =
`getEra(ownerId) ?? 1` and level = population clamped to 1–10
(`render/cities.ts:517-518`), then the bronze model from era 2 on
(`buildMiastoBraz`, Roman set for `rzym`, Greek set for every other
civilisation), else the stone age model (`buildMiastoKamien`, size phase by
level), `render/cities.ts:233-253`. Rust: `city_variant`
(`models::cities::renderer`), table test
`city_variant_follows_web_population_era_table`.

Six cities on flat hexes, one owner each, so each has its own era
(`scene.json` `cityEra` → `getEra`), close-up camera of `cities`:

| ROI | owner | population = level | era | model |
|---|---|---|---|---|
| city@10,8 | 0 | 1 | 1 | stone age, small |
| city@12,5 | 2 | 5 | 1 | stone age, medium |
| city@13,10 | 4 | 9 | 1 | stone age, large |
| city@15,7 | 1 | 10 | 2 | bronze age, Roman |
| city@10,11 | 3 | 2 | 2 | bronze age, Greek |
| city@12,2 | 5 | 6 | 2 | bronze age, Greek |

One ROI per city, over the model only (`city:` batches, 31–52 x 26–46 px): with
the stat badge in the box a wrong model stayed within the thresholds. Results in
"Measurement". Negative (`WEB_COMPARE_DROP_OBJECT=1`): the first city drawn in
Rust as era 2, level 10 instead of era 1, level 1; its ROI fails with 33.66 /
46.74 / 0.1446 in medium and 33.36 / 47.32 / 0.1643 in high. The scene has no
walls and no era 3 (the web falls back to the bronze model there); a wrong variant
of the other five cities was not measured.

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
| high | 0.54 / 0.39 / 0.9886 | 0.49 / 0.22 / 0.9932 | 0.22 / 0.00 / 0.9933 | 0.05 / 0.00 / 0.9990 | PASS |
| medium, negative | 20.97 / 30.05 / 0.8560 | 44.09 / 46.35 / 0.7771 FAIL | 32.87 / 42.33 / 0.7749 FAIL | 0.02 / 0.01 / 0.9994 | FAIL (rc 1) |
| high, negative | 20.97 / 29.96 / 0.8549 | 43.48 / 46.34 / 0.7886 FAIL | 32.53 / 42.53 / 0.7726 FAIL | 0.05 / 0.00 / 0.9990 | FAIL (rc 1) |

The visible | unknown band does not involve the dim, so it stays green in
the negative test by design (it guards the hidden side: clear colour and
zero matrix).

## Small objects scene (R-CLAUDE-R3D-D1-CLAY-ROI-20261223)

Why the clay, copper and sheep left out alone were not caught (web with and
without the object, medium):

| object | ROI | web pixels it changes | SSIM windows it touches | contrast (mean abs. diff) | missing in Rust: medium / high |
|---|---|---|---|---|---|
| clay (`resources` 13,10) | 55 × 48 | 73 (2.8 %) | 8 of 36 | 52 | 0.9018 / 0.9195, not caught |
| copper (`metals` 12,5) | 44 × 36 | 60 (3.8 %) | 8 of 20 | 43 | 0.8611 / 0.9006, not caught in high |
| ore (`resources` 12,5) | 17 × 16 | 8 (2.9 %) | 4 of 4 | 45 | 0.7513 / 0.9386, not caught in high |
| sheep (`animals` 12,5) | 17 × 16 | 0 | 0 of 4 | none | 1.0000 / 0.9881, not caught |

- Clay: not contrast and not a port defect (71 of the 73 pixels are equal in
  Rust, the other two are edge pixels; the model is checked against the pin by
  `tests/improvements_web_parity.rs`). The deposit is separate piles, the ROI
  is one box around all of them, so the 28 windows of bare grass (SSIM ≈ 1)
  dilute it. Two of its piles are also swallowed by the mountains behind.
- Hex 12,5 lies behind mountains (12,6 / 11,6 / 11,7): the sheep are hidden
  completely, in the web too; only a part of the ore and the copper is seen.

`small_objects` places clay (10,9), copper (9,10), sheep (10,10) and ore (8,11)
on flat hexes without hills or mountains around (`open_hexes`), under the object
camera at `SMALL_ZOOM` 0.4 of its distance, and takes one ROI per clump of the
projected triangles (`clump_rois`: triangles closer than the ROI padding of
6 px are one clump; a clump under 8 px, one SSIM window, has no own ROI: the
two loose lumps of the clay, missing alone, are not caught). Neither the
thresholds nor the other scenes changed.

ROI SSIM of the complete frame (worst ROI) and of the missing object (range)
(`WEB_COMPARE_DROP_INDEX=<k>` leaves out object `k` alone,
`WEB_COMPARE_DROP_OBJECT=1` the clay); every ROI of the missing object fails:

| object (k) | ROIs | complete: medium / high | missing: medium | missing: high |
|---|---|---|---|---|
| clay (0) | 4 | 0.9937 / 0.9866 | 0.5173–0.6976 | 0.5565–0.7385 |
| copper (1) | 4 | 0.9932 / 0.9815 | 0.4716–0.7296 | 0.5308–0.7444 |
| sheep (2) | 1 | 1.0000 / 0.9781 | 0.2652 | 0.2778 |
| ore (3) | 1 | 0.9990 / 0.9833 | 0.6037 | 0.5910 |

Frame (masked): 0.18 / 0.29 / 0.9871 medium, 0.30 / 0.16 / 0.9890 high.

The margin of the complete frame in medium depends on the camera: worst ROI at
0.35 / 0.4 / 0.45 / 0.5 / 0.6 of the distance 0.9281 / 0.9932 / 0.9739 / 0.9205
/ 0.8542 (a FAIL) in medium, 0.9641 / 0.9781 / 0.9670 / 0.9714 / 0.9749 in high.
At 0.6 in medium 10 pixels of the failing ROI (miedz@9,10#3) differ: 7 on the
edge between two grass hexes that runs through it, 3 on the outline of the
copper (both edge rasterisation, known cause 3). The frame at 0.4 is
deterministic; whoever moves the camera, the hexes or the objects must measure
the complete frame again. Every missing object fails at all five distances.

## Scenes 4 (R-CLAUDE-R3D-D1-SCENY-4-20261223)

Three cases the earlier scenes did not see: `fog` / `fog_edge` draw terrain
only, `borders` has two owners with colours written into `scene.json` by the
Rust test, `units` / `selection` place the token and the route directly.

| scene | input (same on both sides) | computed by each side | ROI |
|---|---|---|---|
| `fog_objects` | farm 9,4, horses 12,2, quarry 12,4, village 14,3, barbarian camp 14,5 on explored hexes; horses again on the visible hex 7,4 (a dim leaking through a shared material would show there) | `syncResourceOverlayFog`, `syncImprovementMeshFog`, `syncSettlementMeshFog` (`main.ts:3284-3443`) with `fogBrightnessForHex` / `applyFogDimToObject3D` ↔ `MapObjectsLayer` with the fog sets, `apply_hex_fog` | one per object |
| `borders_multi` | four cities 4 hexes apart (owner, population), civ and relation per owner: grecy (viewer), rzymianie (war), egipt (alliance), hetyci (neutral) | territory (`collectTerritoryHexKeysByOwner`), civ colour (`civColorForOwner`, `civs.json`), relation colour ↔ engine territory and colour, `view::overlays::territory_border_group` | one per hex edge between two states in the frame, over both bands (identity and relation) on both sides of the edge: 42 edges, 5 pairs of states |
| `unit_moved` | unit 10,12 with 8 movement points ordered to 10,9; an enemy on the straight line, an own unit nearby | path, cost, glide, end of the move ↔ engine march step, `map_units::move_anim` | figure, token with plate, the hex it left, ring, one per reach disc |
| `unit_march` | unit 10,12 with 3 points ordered to 14,10: stops on 13,11 | as above; the rest of the route with its turn label from the new hex | figure, token with plate, the hex it left, ring, route |

March, web side (`entry.ts` `runMarch`): the `main.ts` bodies `planMarchTo` →
`executeMarchSegmentForUnit` → `startAnimatedMove` → `renderLoop` →
`finishMarchSegmentHints` (`:31110-31544`, `:44060-44194`) over the pin modules
`game/planned-march.ts`, `units/setup.ts`, `game/armyMerge.ts`, with the
terrain costs of `terrain-movement.json` (`configureTerrainMovement`,
`main.ts:1959-1965`; the code defaults make a desert hex cost 1 instead of 2,
and the reach then differs by one hex, which `highlight@8,12` catches). The web
does not turn a unit to its direction of travel: only positions are set.

March and territory, Rust side: the rules live in `civ-engine`, which the
renderer must not depend on (B-DEP), so the test runs the small crate
`engine_inputs/` as a process (`cargo run --locked`, same target directory; it
adds the engine build, about a minute, to the first such scene). Neither side
gets a result of the other: `scene.json` holds the order and the cities, not
the path or the hexes. `render-web.mjs` prints what the web computed (`web
result`), the test what the engine computed (`WEB COMPARE march` / `states`).

Negatives (every one rc 1): failing ROIs, the one with the lowest SSIM as MAE /
BAD% / SSIM, margin = 0.90 − SSIM. The wrong relation colour fails on MAE (and
mostly BAD%), not on SSIM: there the ROI with the highest MAE is given, margin =
MAE − 8; the weakest failing ROI, contact2-3@12,10>12,11, has MAE 8.41 in medium
and 8.48 in high.

| scene | Rust frame only | medium | high |
|---|---|---|---|
| `fog_objects` | `WEB_COMPARE_DROP_OBJECT=1`: objects undimmed | 5 of 6; fog_object@14,5 12.52 / 19.23 / 0.4435, margin 0.4565 | 5 of 6; fog_object@14,5 12.75 / 17.44 / 0.4488, margin 0.4512 |
| `borders_multi` | `WEB_COMPARE_DROP_OBJECT=1`: border of state 2 missing | 16 of 42; contact0-2@7,9>7,10 36.05 / 44.00 / 0.4817, margin 0.4183 | 17 of 42; contact0-2@7,9>7,10 35.91 / 44.73 / 0.4885, margin 0.4115 |
| `borders_multi` | `WEB_COMPARE_WRONG_COLOR=1`: state 2 in the civ colour of state 1 | 17 of 42; contact2-3@12,10>12,11 26.40 / 36.39 / 0.3573, margin 0.5427 | 17 of 42; contact2-3@12,10>12,11 26.63 / 36.90 / 0.3421, margin 0.5579 |
| `borders_multi` | `WEB_COMPARE_WRONG_RELATION=1`: state 2 in the relation colour of state 1 (war instead of alliance) | 16 of 42; contact2-3@12,10>13,10 17.91 / 16.83 / 0.9566, MAE margin 9.91 | 16 of 42; contact2-3@12,10>13,10 17.77 / 17.02 / 0.9564, MAE margin 9.77 |
| `unit_moved` | `WEB_COMPARE_DROP_OBJECT=1`: unit on the start hex | 5 of 25; unit_figure 15.83 / 26.42 / 0.4806, margin 0.4194 | 5 of 25; unit_figure 13.38 / 23.17 / 0.5753, margin 0.3247 |
| `unit_moved` | `WEB_COMPARE_WRONG_FACING=1`: unit turned by 90° | 3 of 25; unit_figure 11.23 / 17.15 / 0.5750, margin 0.3250 | 2 of 25; unit_figure 10.09 / 13.09 / 0.6070, margin 0.2930 |
| `unit_march` | `WEB_COMPARE_DROP_OBJECT=1`: unit on the start hex | 5 of 5; unit_figure 23.80 / 34.45 / 0.4132, margin 0.4868 | 5 of 5; unit_figure 21.74 / 34.83 / 0.4812, margin 0.4188 |
| `unit_march` | `WEB_COMPARE_WRONG_FACING=1`: unit turned by 90° | 4 of 5; unit_figure 13.71 / 20.43 / 0.5335, margin 0.3665 | 4 of 5; unit_figure 12.17 / 17.53 / 0.5793, margin 0.3207 |

In `fog_objects` the object on the visible hex stays green by design. In
`borders_multi` state 2 has 19 of the 42 edges. Three of them (12,8>12,9,
12,9>13,8, 12,9>13,9) lie on mountain hexes whose rock covers the bands in both
frames; the first shows a sliver of a neighbouring band and fails only in some
negatives. With the border of each state dropped in turn (medium), 32 of the 42
ROIs fail at least once, in all 5 pairs; the other 10 stay green.

Draw order (`checkDrawOrder`, see "River ROIs"), the same in both qualities:

| scene | web objects | overlapping pairs | wrong | `webOnly` | `webOnly` with `_DROP_OBJECT` |
|---|---|---|---|---|---|
| `fog_objects` | 1 | 0 | 0 | 0 | 0 |
| `borders_multi` | 9 | 32 | 0 | 0 | 2 |
| `unit_moved` | 42 | 131 | 0 | 0 | 5 |
| `unit_march` | 23 | 51 | 0 | 0 | 4 |

The map objects of `fog_objects` are opaque, so the check has nothing to compare
there. In the other three `WEB_COMPARE_DROP_OBJECT=1` leaves web objects without
a Rust counterpart; `webOnlyAllowed` lets the scene go on to the ROIs, which
fail it. The wrong colour, relation and facing move no sort point: the check
runs in full there and passes, and the FAIL is again the ROIs'.

The 1 px differences on the bars of the unit plates in medium are the
rasteriser difference described under "Health bars of the unit plates".

## Labels at the zoom limits (R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223)

| scene | camera | labels | window / drawing buffer |
|---|---|---|---|
| `labels_min_city` | `dist` 8/3 (`minDist`), panned to the badge | badge `Roma` (badge LOD 2) | 640 x 400 / 640 x 400 |
| `labels_min_unit` | `dist` 8/3, panned to the plate | plate of unit 101 | 640 x 400 / 640 x 400 |
| `labels_max` | `dist` 320 (`maxDist`), map centre | 3 badges (LOD 0), 4 plates | 3840 x 2160 / 2880 x 1620 |

- Camera: the pin `CameraController` (`entry.ts` `zoomToLimit`) and the Rust
  one are wheeled until they clamp; then the frame loop of `main.ts:44286-44304`
  runs (`setZoomLod`, `applySmallPartLod`, `setBadgeZoomLod` + `syncStatChips`).
- `entry.ts` fails the scene when the distance, the zoom LOD, the badge LOD, a
  label box (> 0.02 px) or the number of parts hidden by `SmallPartLod` (7
  distances, 8/3 to 320) differs from the Rust values in `scene.json`.
- `labels_max` uses a 4K window (`scene.json` `frame`): in 640 x 400 a badge is
  under 1 px tall there. The buffer is 0.75 x the window in both
  (`effectivePixelRatio` at zoom LOD 4).
- At `minDist` no camera position shows a whole badge (the camera is 2.10 above
  the floor, the badge centre 1.75), so its ROI is the visible part.
- Negative tests (Rust frame only): `WEB_COMPARE_DROP_OBJECT=1` leaves out the
  first label of every kind; `WEB_COMPARE_DROP_LABEL=<prefix>` the labels of
  one kind (`stack:`, `starving:`, `gold:`, `worker:`, `yield:`, `badge:`,
  `plate:`); `WEB_COMPARE_LABEL_SCALE=<s>` scales the labels.

| scene | quality | MASKED MAE / BAD% / SSIM | worst ROI (MAE / BAD% / SSIM) | result |
|---|---|---|---|---|
| `labels_min_city` | medium | 1.14 / 0.00 / 0.9954 | badge:7 (whole frame) | PASS |
| `labels_min_city` | high | 1.22 / 0.00 / 0.9946 | badge:7 (whole frame) | PASS |
| `labels_min_unit` | medium | 0.08 / 0.02 / 0.9947 | plate:101 0.24 / 0.00 / 0.9999 | PASS |
| `labels_min_unit` | high | 0.14 / 0.00 / 0.9964 | plate:101 0.09 / 0.00 / 0.9998 | PASS |
| `labels_max` | medium, before | 0.08 / 0.13 / 0.9981 | plate:103 31.94 / 54.69 / 0.2906 | FAIL (6 of 7 ROI) |
| `labels_max` | medium | 0.01 / 0.01 / 0.9997 | plate:101 0.56 / 1.17 / 0.9645 | PASS |
| `labels_max` | high | 0.02 / 0.00 / 0.9997 | plate:101 1.23 / 0.00 / 0.9417 | PASS |

High = the llvmpipe reference; all six scenes read back llvmpipe with 4 samples,
also in the 4K and 8K windows (`web-gl.json`).

"Before" = the frame without the zoom rules around the labels: relief, coast
and the city / unit models were still drawn under them. The web hides the
first two at zoom LOD >= 2 (`retain_terrain_at_zoom`) and model parts below
3 px (`gpu::part_lod`).

Negatives, ROI SSIM (medium):

| scene | dropped | scale 0.8 | scale 1.25 |
|---|---|---|---|
| `labels_min_city` badge:7 | 0.2635 FAIL | 0.5806 FAIL | 0.6218 FAIL |
| `labels_min_unit` plate:101 | 0.2868 FAIL | 0.3415 FAIL | 0.4787 FAIL |
| `labels_max` badge:7 | 0.3266 FAIL | 0.6189 FAIL | 0.1852 FAIL |
| `labels_max` plate:101 | 0.8780 FAIL | 0.9643 not caught | 0.9550 not caught |

The same in high:

| scene | dropped | scale 0.8 | scale 1.25 |
|---|---|---|---|
| `labels_min_city` badge:7 | 0.2628 FAIL | 0.5801 FAIL | 0.6212 FAIL |
| `labels_min_unit` plate:101 | 0.2903 FAIL | 0.3667 FAIL | 0.4842 FAIL |
| `labels_max` badge:7 | 0.3389 FAIL | 0.6245 FAIL | 0.1793 FAIL |
| `labels_max` plate:101 | 0.9104 **not caught** | 0.8974 FAIL | 0.9035 not caught |

A plate is 3.2 x 1.1 px at `maxDist`, so the image does not reliably catch a
missing plate or a wrong size there. With all four plates left out
(`WEB_COMPARE_DROP_LABEL=plate:`) 101 and 104 fail in medium, only 104 (0.8421)
in high; at 1.25 one of the four fails in medium, none in high (the badges
fail the scene). The plates there are pinned by the label list and the box
check of `entry.ts` and by `tests/label_zoom_web.rs`.

`labels_max` is in the high CI list since the reference moved to llvmpipe.
Against SwiftShader the same Rust frame had plate:101 at SSIM 0.8953 (< 0.90),
and web SwiftShader vs web llvmpipe gives 0.9365 there without Rust: a 3 x 1 px
object in 4 SSIM windows measured the rasteriser. The margin is still the
smallest of these scenes at `maxDist` (0.0401).

### Stack badge, suffering icons, worker icons, yield labels

Drawn by `gpu::label_sprites` (`units.ts:6289-6492`, `workerFieldOverlay.ts`,
`cityOkolicaOverlay.ts`); the web side runs the pin `UnitRenderer.sync` with a
`StackDisplayInfo`, `syncWorkerFieldOverlay` and `buildCityOkolicaOverlayGroup`
(its range tints are meshes and are left out on both sides).

| scene | camera | labels | window / drawing buffer |
|---|---|---|---|
| `labels_min_icons` | `dist` 8/3 | unit 101: plate, `×3`, skull + coin (pair, 0.58) | 640 x 400 / 640 x 400 |
| `labels_min_fields` | `dist` 8/3 | worker icon (player), yield label (worked, 3 rows) | 640 x 400 / 640 x 400 |
| `labels_max_icons` | `dist` 320 | `×3`, `×12`, skull and coin alone (0.85) and paired, 3 worker icons, 2 yield labels | 7680 x 4320 / 5760 x 3240 |

`labels_max_icons` uses an 8K window: at 4K the stack badge is 2 px and
leaving any of these labels out moved no ROI over the thresholds. It draws no
token meshes (`scene.json` `hideTokens`, both sides): their 1-2 px parts share
the ROI of the icons; `labels_max` measures them.

| scene | quality | MASKED MAE / BAD% / SSIM | worst ROI (MAE / BAD% / SSIM) | result |
|---|---|---|---|---|
| `labels_min_icons` | medium | 1.13 / 1.37 / 0.9796 | stack:101 3.34 / 2.44 / 0.9349 | PASS |
| `labels_min_icons` | high | 1.18 / 1.34 / 0.9798 | stack:101 3.31 / 2.44 / 0.9327 | PASS |
| `labels_min_fields` | medium | 0.52 / 0.21 / 0.9881 | worker:10,8 1.18 / 1.26 / 0.9856 | PASS |
| `labels_min_fields` | high | 0.60 / 0.22 / 0.9910 | worker:10,8 1.46 / 1.26 / 0.9821 | PASS |
| `labels_max_icons` | medium | 0.01 / 0.00 / 0.9998 | worker:9,5 0.47 / 1.13 / 0.9599 | PASS |
| `labels_max_icons` | high | 0.01 / 0.00 / 0.9998 | yield:16,11 0.84 / 0.19 / 0.9761 | PASS |

Negatives (medium), ROI of the dropped kind:

| dropped | `minDist` | `maxDist` |
|---|---|---|
| `stack:` | SSIM 0.6351 FAIL | 101 0.8649, 104 0.8594 FAIL |
| `starving:` | BAD% 12.54 FAIL | 102 0.9822, 104 0.9974 **not caught** |
| `gold:` | SSIM 0.8338 FAIL | 104 0.8988 FAIL (103 0.9716 not caught) |
| `worker:` | SSIM 0.8330 FAIL | 10,11 0.8492 FAIL (12,2 and 9,5 not caught) |
| `yield:` | SSIM 0.8077 FAIL | 16,11 0.8184, 18,8 0.8651 FAIL |

The same in high:

| dropped | `minDist` | `maxDist` |
|---|---|---|
| `stack:` | SSIM 0.6310 FAIL | 101 0.8633, 104 0.8686 FAIL |
| `starving:` | BAD% 12.43 FAIL | 102 0.9754, 104 0.9930 **not caught** |
| `gold:` | SSIM 0.8377 FAIL | 104 0.8869 FAIL (103 0.9556 not caught) |
| `worker:` | SSIM 0.8325 FAIL | 10,11 0.8549 FAIL (12,2 and 9,5 not caught) |
| `yield:` | SSIM 0.8077 FAIL | 16,11 0.8187, 18,8 0.8526 FAIL |

At `minDist` scales 0.8 and 1.25 fail every ROI. At `maxDist` they fail the
scene, but not every ROI. The skull is a 0.30-opacity outline of 6-9 px at
`maxDist`: the image does not catch its absence. There the label list and the
box check of `entry.ts` (> 0.02 px) and `tests/label_zoom_web.rs` pin it.

Known picture difference: the skull is thinner in Rust. No family of the web
font stack has U+2620, so the browser falls back to a system font; Chrome here
draws a heavier outline of the DejaVu shape (probably synthetic bold), Rust the
bundled DejaVu Sans Bold (rule Z-29-2 of `P4-29-TEXT-FONTS.md`). On Windows the web uses Segoe UI Symbol. The
`×N` digits differ for the same reason (fontconfig maps `Segoe UI` to the
installed Inter, Rust uses Liberation Sans).

## Token signs and the general's band (R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223)

The web sets the state itself: `scene.json` holds raw unit fields
(`battlesSurvived`, `pancerzBonusProc`, `parametryBonusProc`, `isGeneral`) and
stack vitals, `UnitRenderer.sync` derives stars, badge levels and bands. The
Rust side gets the levels as in the DTO. `applySmallPartLod` and
`applyGeneralRingLod` run as in the frame loop. Rust draws the signs with
`gpu::unit_sign_batches` and `gpu::general_ring_batches`.

| scene | camera, px per world unit | content | ROI |
|---|---|---|---|
| `token_signs` | 5.0, ~66 | 6 units: 0-3 stars, Barracks and Forge levels 0-3, commander from the stack vitals; medallions: civilisation with its colour, city-state, barbarians, brass (era 2) | 28: every sign, 8 visible edges of the band, the empty badge row of the unit without levels |
| `general_ring` | 9.0, ~37 | own general among an own and a foreign unit, foreign stack with a commander, hidden general | 42: 18 edges per band, commander stars, medallions |
| `general_ring_far` | 20.0, ~17 | the same; band widened to 4 px, gold veteran stars cut by `SmallPartLod`; the camera is shifted until no cloud covers a band | 42 |

`entry.ts` (`checkSigns`) fails a scene when the set of drawn signs, the screen
box of any sign (> 0.02 px) or the number of hidden parts differs; largest box
difference measured: 0.0003 px.

Metrics MAE / BAD% / SSIM (masked), thresholds unchanged:

| scene | quality | frame | worst ROI | result |
|---|---|---|---|---|
| `token_signs` | medium | 0.31 / 0.15 / 0.9925 | stars:302 0.20 / 0.22 / 0.9682 | PASS |
| `token_signs` | high | 0.70 / 0.12 / 0.9886 | stars:301 2.47 / 0.47 / 0.9614 | PASS |
| `general_ring` | medium | 0.19 / 0.21 / 0.9919 | general:311#7 0.46 / 0.63 / 0.9682 | PASS |
| `general_ring` | high | 0.72 / 0.08 / 0.9866 | commander:311 3.28 / 1.32 / 0.9204 | PASS |
| `general_ring_far` | medium | 0.15 / 0.14 / 0.9935 | owner:313 1.21 / 1.07 / 0.9681 | PASS |
| `general_ring_far` | high | 0.67 / 0.02 / 0.9879 | commander:311 3.72 / 0.24 / 0.9430 | PASS |

Negatives: `WEB_COMPARE_DROP_LABEL=<prefix>` (one kind of sign missing; an empty
prefix drops all = the frame before this topic), `WEB_COMPARE_DROP_OBJECT=1`
(the first sign of every kind), `WEB_COMPARE_WRONG_SIGNS=1` (levels one step
further, medallion of another owner, band in another colour or, far, without
the zoom width). Every one fails, by ROI and in both qualities, every scene with
a ROI of that kind. `stars:` also fails `general_ring*`, which have no `stars:`
ROI: the rectangles of `commander:311` and `commander:314` contain the veteran
stars of those tokens. Failing ROI of the kind (for `stars:` in `general_ring*`:
these two) and their SSIM range, medium / high:

| negative | `token_signs` | `general_ring` | `general_ring_far` |
|---|---|---|---|
| no `stars:` | 4 of 4, 0.336-0.470 / 0.335-0.477 | no own ROI; `commander:` 2 of 2, 0.787-0.836 / 0.784-0.805 | no own ROI; `commander:` 2 of 2, 0.845-0.886 / 0.749-0.855 |
| no `commander:` | 1 of 1, 0.598 / 0.605 | 2 of 2, 0.613-0.723 / 0.592-0.656 | 2 of 2, 0.804-0.825 / 1 of 2 (0.826; 311 0.9095 **not caught**) |
| no `barracks:` | 4 of 4, 0.353-0.677 / 0.345-0.671 | - | - |
| no `forge:` | 4 of 4, 0.254-0.427 / 0.246-0.422 | - | - |
| no `owner:` | 6 of 6, 0.372-0.546 / 0.373-0.612 | 4 of 4 | 4 of 4 |
| no `general:` | 4 of 8 | 34 of 36 | 36 of 36 |
| wrong stars | 4 of 4, at most 0.478 / 0.460 | no ROI | no ROI |
| wrong Barracks | 4 of 4, at most 0.791 / 0.817 | - | - |
| wrong Forge | 4 of 4, at most 0.891 (forge:305, also MAE and BAD%) / 0.892 | - | - |
| wrong commander (extra stars around it) | 0.864 / 0.868 | 2 of 2 | 2 of 2 |
| wrong medallion | 6 of 6, at most 0.655 / 0.771 | 4 of 4 | 4 of 4 |
| wrong band | 8 of 8 | 35 of 36 | 29 / 31 of 36 |

The badge row of the web moves with the star count. `WEB_COMPARE_WRONG_SIGNS=1`
leaves the wrong badges where the right ones are: the ROIs then measure the wrong
level, not a shift, and every sort point is kept.

Draw order (`checkDrawOrder`, see "River ROIs"), the same in both qualities:

| scene | web objects | overlapping pairs | wrong | `webOnly` | `ambiguous` | `webOnly` with `_DROP_OBJECT` |
|---|---|---|---|---|---|---|
| `token_signs` | 50 | 204 | 0 | 0 | 4 | 4 |
| `general_ring` | 29 | 98 | 0 | 0 | 2 | 2 |
| `general_ring_far` | 42 | 162 | 0 | 0 | 2 | 2 |

Badges, medallions and bands are transparent, so each is in this list with the
sort point of three (bounding sphere centre). The stars are opaque and depth
tested: not in the list. The `ambiguous` objects are the owner ring and the war
ring of every hostile token (302, 303, 305, 306; 313, 314): one geometry on one
centre, `renderOrder` 0 (`_attachOwnerRing`, `units.ts:6009-6043`), so the check
cannot tell them apart. No sign is ambiguous. With an equal depth three keeps
the order of creation and the port the order of the batches: owner ring, then
war ring, in both. The missing-sign negatives set `webOnlyAllowed`;
`WEB_COMPARE_WRONG_SIGNS=1` does not and still has 0 wrong and `webOnly` 0.

What the image does not catch: single band edges with little contrast to
the ground, in `token_signs` also edges behind a medallion; the commander star of 311 at the far camera in high;
the veteran star of 313 in `general_ring*`. The veteran stars there have no ROI
of their own on purpose: at most 9 px, with the right stars SSIM was 0.905 in
high, so a ROI would measure the rasteriser. Those of 311 and 314 are caught by
the `commander:` ROIs (table above). 313 has no commander, and its star reaches
the `owner:313` ROI by a few pixels at most, which still passes: only the
comparison of the set, the boxes and the hidden parts (`checkSigns`) and
`tests/token_signs_web.rs` guard it. Material state,
`renderOrder`, LOD steps, stack rules and the empty cases are pinned by
`tests/token_signs_web.rs`.

Medallions and badges are drawn with `Shading::EmissiveMap`: the web material is
a black `MeshStandardMaterial` with the canvas in `emissiveMap`, so the lights
add a faint specular tone to the dark tile. The plate itself has the same material,
see "Terraces and stat plates".

## Shore scene (R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223)

`shore`: the base map, close-up on 3 `PlytkieMorze` hexes with both a `Morze`
and a dry-land neighbour (the outer shallow ring of the fixture), ROI = hex
prism box × 1.25 of each shallow hex (`shore@q,r`), plus one per `waterTongue`
instance (see "Coast layers"). Covers the web shore of
`collectRobloxCoastWaterInst` / `collectRobloxLandCoastSandInst` /
`getCoastSharedGeometries` (`mapRenderStyle.ts:1490-1654`, flush
`scene.ts:2749-2790`): water pool, sea-edge strips and land sand strip. The
pin has no animated foam band on the coast (only the galley bow foam,
`galera-model.ts:42`). Negative (`WEB_COMPARE_DROP_OBJECT=1`): the shallow
pool / edge strips in the deep-sea colour, Rust frame only. The table covers
the `shore@` ROI only; the `waterTongue@` ROI are in "Coast layers".

| quality | ROI MAE (min–max) | ROI SSIM (min) | negative ROI SSIM (max) |
|---|---|---|---|
| medium | 0.12–0.21 | 0.9890 | 0.8638 (FAIL, MAE 25.5–26.2) |
| high | 0.96–1.14 | 0.9857 | 0.8588 (FAIL, MAE 25.9–26.8) |

## Shadow ROIs (R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223)

Quality high only (medium has no shadows). The `cities`, `cities-size`, `units`
and `units_era*` scenes get one more ROI per object, `shadow:<kind>@q,r`:

- region: from geometry, never from an image. The opaque triangles of the model
  are projected along the sun direction (60, 100, 40) onto the top plane of the
  object's hex, then with the scene camera; pixels covered by an object and
  pixels outside the own hex are left out. The ROI is the box of the rest, in
  whole 8 × 8 SSIM windows (`shadow_rois` of `tests/gpu_web_compare.rs`);
- image: a full shadow takes only about 17 levels per channel off the ground,
  so on the frame itself a missing shadow stays inside the thresholds (ROI SSIM
  0.9168-0.9731 without any shadow; only city@12,2 of `cities-size` fails, on MAE
  8.07). These ROIs are therefore measured on the shadow layer: the sun
  visibility `255 * (1 - (lit - frame) / (lit - dark))` per pixel, `lit` = the
  same frame without shadows, `dark` = with the sun light at 0, each side from its
  own frames (`web_lit.png`, `web_dark.png`, `rust_lit.png`, `rust_dark.png`).
  Metrics and thresholds are those of every other ROI. The divisor is at
  least 24 (`SUN_MIN`); 12 and 36 give the same verdicts;
- `casts: true` with no shadow pixel in the web layer is a FAIL;
- the frames `lit` and `dark` are drawn after the compared frame was read out and
  after `checkDrawOrder` read the render lists. Measured in all six scenes: with
  and without these ROIs `web.png` is identical byte for byte and `drawOrder` is
  equal. The negatives below leave `web.png` and the draw order unchanged and
  fail on `shadow:*` ROIs only.

Cities, MAE / BAD% / SSIM on the shadow layer; "px" = pixels in shadow (drop
over 48), web and Rust. `WEB_COMPARE_SHADOW=off` draws no shadows,
`shift:<dx>,<dz>` moves the city shadows on the ground (world units; a shadow
map texel is 0.137). The shift columns give the worst (nearest to a PASS) of
the four directions ±x, ±z as MAE / SSIM. Margin = 0.90 − SSIM; a ROI fails on
any one metric:

| scene | ROI | positive | px web / Rust | margin over 0.90 | no shadows | margin | shift 0.2 | shift 0.1 |
|---|---|---|---|---|---|---|---|---|
| `cities` | city@10,8 | 2.77 / 0.78 / 0.9680 | 97 / 95 | 0.0680 | 28.27 / 25.26 / 0.0771 | 0.8229 | 25.96 / 0.7789 | 13.88 / 0.8442 |
| `cities` | city@12,5 | 2.68 / 0.52 / 0.9512 | 98 / 98 | 0.0512 | 29.55 / 25.52 / 0.0687 | 0.8313 | 24.08 / 0.8219 | 11.96 / 0.8384 |
| `cities` | city@13,10 | 1.18 / 0.17 / 0.9798 | 150 / 151 | 0.0798 | 29.66 / 26.04 / 0.1673 | 0.7327 | 12.44 / 0.6547 | 7.47 / 0.8314 |
| `cities-size` | city@10,8 | 1.23 / 0.00 / 0.9679 | 42 / 40 | 0.0679 | 27.95 / 16.41 / 0.1691 | 0.7309 | 11.83 / 0.7105 | 18.97 / 0.6732 |
| `cities-size` | city@12,5 | 2.14 / 0.26 / 0.9676 | 77 / 73 | 0.0676 | 23.25 / 20.05 / 0.1175 | 0.7825 | 19.08 / 0.8103 | 10.21 / 0.8340 |
| `cities-size` | city@13,10 | 1.65 / 1.43 / 0.9848 | 225 / 225 | 0.0848 | 36.46 / 29.30 / 0.2108 | 0.6892 | 19.30 / 0.8766 | 18.46 / 0.9124 |
| `cities-size` | city@15,7 | 2.86 / 1.56 / 0.9526 | 239 / 244 | 0.0526 | 36.28 / 31.12 / 0.0668 | 0.8332 | 23.65 / 0.7160 | 11.75 / 0.8782 |
| `cities-size` | city@10,11 | 0.10 / 0.00 / 0.9985 | 38 / 38 | 0.0985 | 27.06 / 29.69 / 0.0835 | 0.8165 | 11.01 / 0.8036 | 19.52 / 0.8450 |
| `cities-size` | city@12,2 | 2.77 / 2.34 / 0.9726 | 41 / 43 | 0.0726 | 33.56 / 32.03 / 0.0340 | 0.8660 | 18.08 / 0.8134 | 12.59 / 0.9242 |

Every shift fails in every ROI, in all four directions at both sizes; at 0.1 three
cells fail on MAE > 8 alone (SSIM 0.9242, 0.9124, 0.9062).

**Units cast no shadow in the web.** No unit model of the pin sets `castShadow`
or `receiveShadow` (`render/units.ts`, `unitStaticMerge.ts:276-277` copies the
false flags), and the web unit ROIs have 0 pixels in shadow, except 35 in
`units_era_b` unit@12,5, where the shadow of the terrain decor reaches the ROI.
A missing or moved unit shadow can therefore not exist, and `off` leaves these
ROIs green (except `units_era_b` unit@12,5, which fails because of the decor). They guard the
opposite defect: `WEB_COMPARE_SHADOW=units` makes the Rust units cast.

| scene | positive SSIM (4 ROI) | casting units: MAE | casting units: SSIM |
|---|---|---|---|
| `units` | 1.0000-1.0000 | 35.44-62.54 FAIL | 0.0641-0.2305 FAIL |
| `units_era` | 1.0000-1.0000 | 35.44-67.62 FAIL | 0.0466-0.2510 FAIL |
| `units_era_b` | 0.9794-1.0000 | 19.58-45.10 FAIL | 0.0998-0.2579 FAIL |
| `units_era_c` | 1.0000-1.0000 | 30.36-52.08 FAIL | 0.0401-0.2475 FAIL |

Flag audit: triangles of the lit opaque meshes per `castShadow` / `receiveShadow`
pair, web scene graph against Rust batches. It found one more difference: the
desert dune is a single mesh below the merge limit of `styledOverlays`, so it only
casts (`mapRenderStyle.ts:1935`); the port let it receive too. Fixed; it moves the
high frames of the scenes with a dune in view by at most 0.02 MAE. Repeated for all
38 scenes, the overlay scenes and `shore` included: the pairs "cast only",
"receive only" and "neither" are equal in every scene. "Both" is equal in 3 scenes
(`rivers`, `labels_max`, `labels_max_icons`); in the others the web has more
triangles, all of them hill bumps (`solid:wzgorze*`): 324 on the base map (3
bumps), 57 484 in `large`. That was the input of the test, not the flags: `map.json` did
not pass the terraces to the web. Fixed, see "Terraces and stat plates".

**Sieges were outside that audit** (`siege` is a later scene, see "Siege and build
marks"; the barbarian camps of `camps` are another model). The siege
camp had the same defect: its batches (`siege:<city id>`) had no row in
`WEB_SHADOW_FLAGS`, so all 26 lit meshes of a camp with a ram cast and received.
The web sets only `castShadow`, on 13 of them (`siegeCampModels.ts:22-112`:
bodies, heads, tents, ram body / roof / beam; also tower and ramp); helmets,
spears, wheels, ram head, floors and tower roof set nothing, and
`siegeMarker.ts` neither merges the camp nor sets a flag. Fixed with flags per
mesh; checked by batch flags (`siege_batches_keep_the_flags_of_each_web_mesh` in
`tests/gpu_shadow_flags.rs`) and by the `shadow:camp*` ROIs of `siege`.

Label prefixes without a row in `WEB_SHADOW_FLAGS`, after that fix. A batch
casts or receives only when it is lit, opaque and made of triangles, so none of
these does:

| prefix | source | why no shadow |
|---|---|---|
| `plate:` | `gpu/plates.rs` | lit (specular only) but transparent; no flag in `unitStatPlate.ts` |
| `mine` | `gpu/territory.rs` | unlit, transparent |
| `highlight`, `selection`, `route` | `map_units/overlays.rs` | unlit, transparent |
| `territory` | `gpu/territory.rs` | unlit, transparent |
| `badge:`, `stack:`, `starving:`, `gold:`, `worker:`, `yield:`, `route-turn`, `revolt:` and the siege sprite | `gpu/sprites.rs`, `gpu/label_sprites.rs` | sprite quads, unlit |
| `sky:cloud` | `models/misc/sky.rs` | lit but transparent; no flag in the web |
| `culture-range:`, `religion-range:`, `okolica-range:`, `okolica-city-center:`, `okolica-worked:` | overlay scenes, `gpu/territory.rs` | unlit, transparent; no flag in `rangeOverlay.ts`, `cityOkolicaOverlay.ts` |
| `okolica-yield@`, `worker@` | overlay scenes, `gpu/sprites.rs` | sprite quads, unlit; no flag in `workerFieldOverlay.ts` |

The overlay rows are pinned by `overlay_batches_neither_cast_nor_receive`
(`tests/gpu_shadow_flags.rs`). `gpu_web_compare.rs` fails any scene with a batch
that casts or receives without a row in `WEB_SHADOW_FLAGS`. `camp:` has a row too,
although only that test draws a camp: the web merges it (`main.ts:3410`), so it casts
and shows no shadow (see "Shadows on merged decor").

`deposit:` keeps one pair for the whole model although the web merges a deposit
only from 7 meshes up (`main.ts:3177-3180`): the 16 deposit models have 12 to 38
meshes, so all are merged.

The audit compared flags, not pixels, so it missed the merged decor: there the web sets
`receiveShadow` and draws nothing. Next section.

### Shadows on merged decor

The web sets `receiveShadow = true` on every mesh of `collapseToMergedMesh`
(`mergeDecor.ts:134-144`: improvements and roads, deposits, villages, barbarian camps,
oases), yet draws no shadow on them. The merged geometry has no `normal` attribute
(flat shading needs none), and `shadowmap_vertex` of three r169 normalises the
normal it reads, here a zero vector; the shadow coordinate most likely becomes NaN and
fails the frustum test of `getShadow`, i.e. "lit". The mechanism is read from the
shader code, the effect is measured. The port took the flag literally and darkened
roads and oases in high, inside the thresholds. Now those rows of `WEB_SHADOW_FLAGS`
have `receive = false`, casting is unchanged (high, MAE; "web with a `normal`" = the
pin page with that attribute added, its medium frames equal the pin byte for byte):

| ROI | port before, pin | port before, web with a `normal` | port now, pin |
|---|---|---|---|
| `roads`, frame | 0.79 | 0.49 | 0.50 |
| link@18,13>19,13 | 4.45 | 0.73 | 0.79 |
| `herd_oasis`, frame | 0.56 | 0.44 | 0.44 |
| oasis@6,5 | 0.80 | 0.25 | 0.25 |

In high 41 of the 51 Rust frames changed and in every one the frame MAE fell and
SSIM rose; `relief_objects`, `token_signs`, the six `labels_*` and `clouds_low` /
`clouds_medium` (no shadows) did not change, nor did any medium frame. In single ROIs
SSIM fell by at most 0.0015 (pig@5,4, whose MAE fell) and MAE rose by at most 0.005
(fog_object@12,2). The thresholds do not see this
defect; `merged_decor_casts_but_shows_no_shadow` (`tests/gpu_shadow_flags.rs`)
does, on pixels.

### Narrow margin of `borders` in medium

ROI border0@11,8>11,9, SSIM 0.9028. Of its 323 pixels 10 differ by more than
1 level, all along the edge between the hexes 11,8 and 11,9:

- 9 of them lie inside the overlap of the two prism tops. The web widens every
  prism to 1.008 R (`scene.ts:1778`), both tops are at y = 0.46 and have
  different shades of `Laka`, so a strip 0.50 px wide is coplanar and the
  rounding of the depth picks the shade (67,132,40 or 46,106,22);
- the 10th (386,277) is 0.009 px from the outer edge of the band.

Check: with the factor 1.0 instead of 1.008 on both sides (experiment) the 9
pixels agree and the ROI has SSIM 0.9918. The web alone, SwiftShader
against llvmpipe without MSAA, gives 0.9305 in this ROI. The geometry is the one of
the pin, so nothing was changed; thresholds and ROI are unchanged.

## Coast layers (R-CLAUDE-R3D-D1-COAST-BRAMKA-WATERPOOL-20261223)

`WEB_COMPARE_DROP_COAST=<layer>` (`waterPool`, `waterEdge`, `waterLagoon`,
`waterTongue`, `landSand`) leaves one coast layer out of the Rust frame and
changes nothing else; a layer the map does not have is an error. ROI per layer
instance whose screen box has its centre in the frame, projected from the
instance geometry of the scene map (`coast_layer_rois`): `waterPool@q,r` in
`coast` (shallow non-delta hexes), `waterTongue@q,r` in `shore` (delta hexes).
Cameras, frames and thresholds are unchanged. MAE / BAD% / SSIM:

| ROI (px) | medium | medium, layer left out | high | high, layer left out |
|---|---|---|---|---|
| waterPool@22,2 (53×24) | 0.15 / 0.31 / 0.9865 | 20.31 / 48.19 / 0.7072 | 0.96 / 0.00 / 0.9640 | 20.72 / 45.99 / 0.6725 |
| waterPool@22,3 (57×35) | 0.24 / 0.60 / 0.9956 | 18.43 / 43.86 / 0.7156 | 1.06 / 0.00 / 0.9739 | 18.75 / 41.30 / 0.6991 |
| waterPool@22,4 (50×38) | 0.45 / 0.74 / 0.9815 | 19.16 / 45.32 / 0.6453 | 0.95 / 0.00 / 0.9695 | 19.34 / 42.63 / 0.6266 |
| waterTongue@9,14 (64×55) | 0.06 / 0.06 / 0.9916 | 14.61 / 15.91 / 0.6905 | 0.50 / 0.00 / 0.9900 | 15.01 / 15.57 / 0.6910 |
| waterTongue@10,14 (53×55) | 0.04 / 0.07 / 0.9975 | 19.83 / 21.96 / 0.5354 | 0.50 / 0.00 / 0.9860 | 20.09 / 21.13 / 0.5524 |
| waterTongue@11,14 (60×55) | 0.03 / 0.06 / 0.9960 | 17.73 / 19.88 / 0.5673 | 0.50 / 0.00 / 0.9890 | 17.99 / 19.00 / 0.5899 |

Scene verdict with one layer left out (the same in medium and high):

| layer | `coast` | `shore` |
|---|---|---|
| `waterPool` | FAIL (`waterPool@`; PASS before these ROI) | FAIL (`shore@`) |
| `waterEdge` | FAIL (`waterPool@`; PASS before) | FAIL (`shore@`, `waterTongue@`) |
| `waterLagoon` | PASS: only a 14 px strip at the bottom edge | FAIL (`shore@9,14`, `waterTongue@`) |
| `waterTongue` | PASS: not in the frame (0 px changed) | FAIL (`waterTongue@`; PASS before) |
| `landSand` | FAIL (`coast@12,13`) | FAIL (`shore@`) |

`shore` is in the high CI list too, so `waterLagoon` and `waterTongue` are
gated in both qualities.

## River ROIs (R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223)

**Camera.** `rivers` used the start camera of the map. There the rivers change
only 82 px (medium) / 117 px (high) of the web frame, all at the two mouths: a
land ribbon is less than 1 px wide and its `polygonOffset 2/2` sinks it into the
hex tops, in both renderers. The scene now uses the close-up of the object scenes
(`camDist × 0.3`) aimed at the lower course of the first river (`river_hexes`);
rivers change 1556 px (medium) / 2063 px (high) of the web frame, 1554 / 2030 px
of the Rust frame, 1546 / 2003 px in both. The start view stays covered by
`terrain`.

**ROIs** (`river_rois`): the projected vertices of the ribbon meshes, one box per
hex of a land ribbon (`pointHex`) and one per mouth (funnel + water + delta), with
the common padding. Every box wholly inside the frame is measured, none is left
out. `web px` = web pixels the rivers change in the ROI (the web page with
`riverStage` 0 against 2, measured once). Values MAE / BAD% / SSIM:

| ROI | web px medium / high | medium | medium without rivers | high | high without rivers |
|---|---|---|---|---|---|
| river@8,4 | 59 / 92 | 0.27 / 0.27 / 0.9873 | 5.87 / 7.82 / 0.8082 FAIL | 1.21 / 0.00 / 0.9903 | 5.93 / 8.62 / 0.8504 FAIL |
| river@8,5 | 79 / 113 | 0.11 / 0.10 / 0.9967 | 6.10 / 8.23 / 0.8337 FAIL | 1.14 / 0.00 / 0.9905 | 6.06 / 8.85 / 0.8765 FAIL |
| river@8,6 | 90 / 126 | 0.11 / 0.09 / 0.9980 | 6.11 / 8.29 / 0.8581 FAIL | 0.93 / 0.00 / 0.9940 | 6.09 / 8.76 / 0.8961 FAIL |
| river@8,7 | 99 / 140 | 0.03 / 0.00 / 0.9995 | 5.95 / 8.36 / 0.9265 pass | 0.85 / 0.00 / 0.9947 | 6.01 / 8.95 / 0.9512 pass |
| river@8,8 | 117 / 154 | 0.17 / 0.22 / 0.9960 | 6.13 / 8.68 / 0.9820 pass | 0.96 / 0.00 / 0.9907 | 6.22 / 9.26 / 0.9799 pass |
| river@8,9 | 135 / 181 | 0.24 / 0.43 / 0.9937 | 7.00 / 8.60 / 0.8528 FAIL | 1.20 / 0.00 / 0.9813 | 7.48 / 9.03 / 0.8751 FAIL |
| river@8,10 | 142 / 218 | 0.03 / 0.00 / 0.9994 | 6.33 / 7.40 / 0.8192 FAIL | 0.61 / 0.00 / 0.9942 | 7.10 / 9.27 / 0.8493 FAIL |
| river@8,11 | 189 / 246 | 0.11 / 0.26 / 0.9988 | 6.86 / 8.32 / 0.8213 FAIL | 0.80 / 0.00 / 0.9936 | 7.13 / 8.92 / 0.8532 FAIL |
| river@8,12 | 251 / 313 | 0.20 / 0.43 / 0.9933 | 6.71 / 9.23 / 0.8858 FAIL | 0.77 / 0.00 / 0.9883 | 6.85 / 9.59 / 0.8883 FAIL |
| river@8,13 | 150 / 182 | 0.07 / 0.09 / 0.9977 | 9.46 / 13.39 / 0.9276 FAIL | 0.52 / 0.00 / 0.9931 | 9.76 / 15.09 / 0.9302 FAIL |
| river@16,5 | 71 / 108 | 0.38 / 0.55 / 0.9778 | 3.88 / 4.72 / 0.8516 FAIL | 1.12 / 0.06 / 0.9802 | 3.78 / 4.84 / 0.8961 FAIL |
| river@16,6 | 81 / 124 | 0.22 / 0.36 / 0.9813 | 3.93 / 5.23 / 0.9105 pass | 0.91 / 0.00 / 0.9919 | 4.01 / 5.71 / 0.9428 pass |
| river@16,7 | 90 / 142 | 0.25 / 0.37 / 0.9882 | 3.42 / 5.03 / 0.9720 pass | 0.68 / 0.00 / 0.9960 | 3.49 / 5.46 / 0.9864 pass |
| mouth@8,13 | 426 / 487 | 0.08 / 0.10 / 0.9969 | 9.85 / 14.09 / 0.7745 FAIL | 0.98 / 0.00 / 0.9895 | 10.43 / 14.65 / 0.7796 FAIL |

Worst ROI of the positive: SSIM 0.9778 (river@16,5) in medium, 0.9802
(river@16,5) in high, i.e. 0.0778 / 0.0802 over the threshold. The negative fails
in 10 of 14 ROIs in both qualities; the strongest is the mouth (SSIM 0.7745 /
0.7796, 0.1255 / 0.1204 under the threshold, and BAD% over 12). Four ROIs do NOT
catch the missing river: river@8,7, river@8,8, river@16,6 and river@16,7 (weakest:
0.9820 medium, 0.9864 high). SSIM works on
luminance, and there the water has almost the luminance of the meadow it covers
(web pixels: 124 against 123–132; 131–149 in the ROIs that fail), while the ribbon
covers only 5–12 % of the box, below the BAD% threshold of 12.

**Draw order** (`checkDrawOrder` of `entry.ts`, every scene). `scene.json`
`drawOrder` lists the river meshes and all transparent objects in the order of the
Rust `draw_order`; the page compares it with the sorted render lists of three.js
(`renderer.renderLists`) for every pair whose screen boxes overlap. A wrong pair
fails the scene. So does a web object without a Rust counterpart (`webOnly`: no
object with the same renderOrder and sort point within 1e-3): its pairs would drop
out of the comparison, and the ROIs do not see a drawn object whose sort point is
wrong. `webOnly` is 0 in all 103 scenes, in medium and in high. Negative tests that
change the Rust objects on purpose (`WEB_COMPARE_NO_RIVERS`, `_DROP_OBJECT`,
`_DROP_LABEL`, `_LABEL_SCALE`, `_WRONG_CLOUDS`) set `webOnlyAllowed` in
`scene.json`, so they fail by their ROIs. `WEB_COMPARE_DROP_INDEX` does not need
it: the map objects are opaque, and `webOnly` stays 0 for every index of all 7
map-object scenes in both qualities, so the order is checked in full there.
`WEB_COMPARE_SHADOW` does not set it either: it changes only what casts. Rust
objects without a web counterpart
(`rustOnly`) are only counted: the web list is frustum culled.

- Rivers are opaque in the web (`scene.ts:2005-2029`), so they never take part in
  the transparent sort: they are drawn before clouds, highlight discs, ring,
  borders, plates and badges. The coast water and its sand are opaque too, and the
  fog of war recolours the hexes: neither has a transparent layer.
- `WEB_COMPARE_RIVER_OVERLAY=1` (diagnostic, not in CI) puts units with plates,
  ring, highlight, route and borders over the river: 257 overlapping pairs, 47 of them
  river × transparent, 0 wrong in both qualities. In high all ROIs pass. In medium
  river@8,10 has SSIM 0.8962: two 1-px rows of the stat plates are lost by
  SwiftShader. Against llvmpipe without MSAA (`WEB_COMPARE_ANGLE=gl-egl`) the same
  Rust frame has 0.9857 there, so it is the rasteriser.
- Labels (`units*`, `cities*`, `labels_*`): 0 wrong pairs. 2 objects per scene of
  `units`, `units_era*` and `labels_max`
  are `ambiguous` (two parts of one token with the same sort point); their mutual
  order is not checked. `unit_moved` and `unit_march` have 1 such object,
  `token_signs` 4 and `general_ring*` 2, see "Token signs and the general's band".
- Fixed here: the port sorted by `z / w`, three r169 sorts by the clip `z` without
  the divide (`_vector4.z`, `WebGLRenderer.projectObject`). For a centre behind the
  eye plane (`w < 0`) the order was reversed: two pairs of clouds in `coast`.
- Fixed by R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224: on flat land the
  view depths of the selection ring and the route tube differ by 3.3e-9
  (12.14272012871 against 12.14272013201 over the river). three sorts from `f64`
  positions and draws the tube first; the port took the sort points from the `f32`
  instance matrices and drew the ring first. The sort point of a single mesh is now
  computed in `f64` (`MeshBatch::sort_point`). `move_range` has such a pair and
  fails this check with the old precision; so does the unit test
  `ring_and_route_draw_in_the_web_order_on_flat_land`. The overlay diagnostic draws
  the route again.

## Overlay scenes (R-CLAUDE-R3D-SCENA-STREFY-20261223)

Web first (pin `07d2fbd72`): `CULTURE_RANGE_STYLE` / `RELIGION_RANGE_STYLE`
(`render/rangeOverlay.ts:439`, `:447`), `CITY_RANGE_OVERLAY_STYLE` /
`CITY_CENTER_OVERLAY_STYLE` / `CITY_WORKED_OVERLAY_STYLE`
(`render/cityOkolicaOverlay.ts:19`, `:29`, `:38`, group `:252`) and
`WORKER_OWNER_COLORS`, icon scale / offset / opacity
(`render/workerFieldOverlay.ts:12-31`, group `:130`). Every colour, alpha,
`yOffset` and `borderBandWidth` of the Rust port already matched; they are
now pinned by `tests/overlay_styles_web.rs`.

| scene | content | ROI |
|---|---|---|
| `culture_religion_range` | culture range (hex + ring) and religion range (hex + ring), `buildRangeOverlayGroup` | one per hex (prism box), 14 |
| `city_okolica` | player city, range 2, 2 worked hexes, yield labels (`scene.json` `yields`) | one per range hex, 19 |
| `worker_fields` | 4 worker icons (owners 0, 0, 1, 2; player 0 with ring) | one per icon sprite, 4 |

Negative (`WEB_COMPARE_DROP_OBJECT=1`, Rust frame only): culture group left
out / whole okolica overlay left out / first worker icon left out.

Measured 2026-12-24 (masked frame MAE / SSIM, worst ROI SSIM):

| scene | medium | high (llvmpipe, MSAA 4×) | negative medium / high |
|---|---|---|---|
| `culture_religion_range` | 0.16 / 0.9928, 0.9792 | 0.64 / 0.9862, 0.9708 | FAIL 7/14 ROI (culture) both |
| `city_okolica` | 0.21 / 0.9915, 0.9740 | 0.66 / 0.9862, 0.9645 | FAIL 15/19 ROI medium, 14/19 high |
| `worker_fields` | 0.13 / 0.9913, 0.9873 | 0.54 / 0.9880, 0.9918 | FAIL 1/4 ROI (worker@10,8, SSIM 0.764 / 0.762) |

The 4 (medium) / 5 (high) okolica ROIs that pass in the negative are outer range hexes
(tint alpha 0.12, no label); the missing overlay is caught by the other 15 / 14.

Since R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224 these three scenes draw through
`gpu::map_overlay_batches` and `gpu::map_overlay_sprites`, the conversion the map
window uses too; the frames did not change by a byte.

## Trade routes (R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224)

`trade_routes`: a land route (9,10 to 13,10, plains) and a sea route (5,7 to
8,11, between two coasts) of `refreshTradeRoutesOverlay` (`main.ts:15379-15397`;
`render/tradeRoutesOverlay.ts:43-87`: `THREE.Line` of 29 points, `#d9a441` / `#49b6e0`,
opacity 0.85, `depthWrite: false`, `renderOrder` 7). The Rust frame takes the
routes from the DTO (`view::trade_routes_group`). A territory border lies under
the ends of both routes, so `checkDrawOrder` compares 13 overlapping pairs.
The arc is a 1 px line: seven ROIs along each route (4 of 28 segments each); one
box around the whole sea arc would be mostly empty sea.

| run | medium: masked MAE / SSIM, worst ROI | high: masked MAE / SSIM, worst ROI |
|---|---|---|
| full | 0.12 / 0.9928, route_lad#2 0.9363, PASS | 0.53 / 0.9900, route_lad#6 0.9467, PASS |
| `WEB_COMPARE_DROP_INDEX=0` (no land route) | FAIL 7/7 ROI of the route, SSIM 0.4739-0.7479 | FAIL 7/7, 0.4378-0.7783 |
| `WEB_COMPARE_DROP_INDEX=1` (no sea route) | FAIL 6/7 ROI of the route, SSIM 0.6789-0.8097 | FAIL 6/7, 0.6810-0.8325 |

In every negative the whole frame passes and the ROIs of the other route pass.
Gap: `route_morze#1` (light blue line over the snow and the shore) stays above
0.90 without the route (0.9276 / 0.9279); the other six catch it.

## Movement range and attack targets (R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224)

Web first (pin `07d2fbd72`). The movement range is `UnitRenderer.setHighlight`
(`render/units.ts:6524-6556`): one hexagonal disc per hex, `0x66ccff`, opacity
0.35, `depthWrite` off, `renderOrder` 0, at the hex top + 0.005 `HEX_R`, on hills
too. **The web map has no disc for an attack target**: `computeReachable` leaves
occupied hexes out (`units/setup.ts:940`), and an attack order is shown by the
route to the enemy hex (`main.ts:31146-31210`), whose destination torus
(`DEST_COLOR` `0xff8c00`, `units.ts:6656-6664`) marks the target. Red target discs
exist only in `battle/manualBattle.ts:979-988`, a class nothing in the pin
imports. The port therefore draws no such disc either.

Scene `move_range` (close-up): ring on 15,10, discs on 5 flat and 4 hill hexes,
attack routes to 17,10 (flat) and 17,8 (hill). The game shows one route at a time;
here each side draws the second one with a second unit renderer. ROI: one per disc
and one per torus, from the projected geometry. "web px" = pixels of the web frame
the disc / torus changes (the same page without it), medium / high; the other
columns are MAE / BAD% / SSIM.

| ROI | web px | medium | high | missing, medium | missing, high | colours swapped, medium | colours swapped, high |
|---|---|---|---|---|---|---|---|
| reach@14,10 | 6572 / 6722 | 0.42 / 0.06 / 0.9849 | 0.51 / 0.00 / 0.9919 | 28.98 / 61.60 / 0.7326 FAIL | 28.90 / 60.99 / 0.7492 FAIL | 34.07 / 61.64 / 0.9774 FAIL | 33.93 / 61.11 / 0.9850 FAIL |
| reach@16,10 | 6227 / 6368 | 0.15 / 0.02 / 0.9905 | 0.40 / 0.00 / 0.9919 | 21.67 / 53.80 / 0.8159 FAIL | 21.84 / 53.21 / 0.8283 FAIL | 29.82 / 53.82 / 0.9818 FAIL | 29.97 / 53.35 / 0.9839 FAIL |
| reach@13,11 | 8838 / 8983 | 0.31 / 0.03 / 0.9898 | 0.23 / 0.00 / 0.9954 | 20.84 / 54.86 / 0.8644 FAIL | 21.06 / 54.47 / 0.8697 FAIL | 30.29 / 54.87 / 0.9838 FAIL | 30.08 / 54.47 / 0.9894 FAIL |
| reach@14,11 | 9147 / 9298 | 0.41 / 0.05 / 0.9926 | 0.35 / 0.00 / 0.9937 | 29.25 / 61.47 / 0.7695 FAIL | 29.19 / 61.04 / 0.7738 FAIL | 34.00 / 61.51 / 0.9861 FAIL | 33.81 / 61.04 / 0.9878 FAIL |
| reach@15,11 | 9082 / 9264 | 0.34 / 0.11 / 0.9927 | 0.30 / 0.00 / 0.9944 | 23.23 / 61.61 / 0.8522 FAIL | 23.71 / 61.21 / 0.8508 FAIL | 33.98 / 61.64 / 0.9853 FAIL | 33.88 / 61.21 / 0.9872 FAIL |
| reach@15,8 | 1276 / 1405 | 0.25 / 0.11 / 0.9945 | 1.09 / 0.00 / 0.9794 | 9.12 / 20.87 / 0.7550 FAIL | 9.69 / 19.66 / 0.7497 FAIL | 11.61 / 20.93 / 0.9813 FAIL | 12.08 / 20.10 / 0.9672 FAIL |
| reach@16,8 | 798 / 964 | 0.29 / 0.27 / 0.9904 | 1.39 / 0.00 / 0.9803 | 5.72 / 13.47 / 0.8663 FAIL | 6.39 / 11.75 / 0.8663 FAIL | 7.53 / 13.57 / 0.9850 FAIL | 8.12 / 12.57 / 0.9757 FAIL |
| reach@15,9 | 1004 / 1234 | 0.26 / 0.21 / 0.9907 | 1.32 / 0.28 / 0.9781 | 5.44 / 12.96 / 0.8573 FAIL | 6.02 / 11.25 / 0.8524 FAIL | 7.25 / 13.03 / 0.9844 FAIL | 7.78 / 12.31 / 0.9717 FAIL |
| reach@16,9 | 581 / 741 | 0.17 / 0.14 / 0.9931 | 1.41 / 0.42 / 0.9806 | 2.93 / 7.59 / 0.9403 pass | 3.67 / 6.20 / 0.9313 pass | 4.26 / 7.66 / 0.9901 pass | 4.96 / 7.19 / 0.9779 pass |
| target@17,10 | 184 / 211 | 0.07 / 0.00 / 1.0000 | 0.73 / 0.00 / 0.9925 | 12.55 / 18.04 / 0.6141 FAIL | 12.58 / 18.73 / 0.6214 FAIL | 25.55 / 18.04 / 0.9708 FAIL | 25.68 / 20.39 / 0.9622 FAIL |
| target@17,8 | 0 / 0 | 0.08 / 0.00 / 0.9939 | 1.72 / 0.00 / 0.9638 | 0.08 / 0.00 / 0.9939 pass | 1.72 / 0.00 / 0.9638 pass | 0.08 / 0.00 / 0.9939 pass | 1.72 / 0.00 / 0.9638 pass |

"Missing" is `WEB_COMPARE_DROP_LABEL=highlight` (discs) or `=target` (tori),
"colours swapped" is `WEB_COMPARE_WRONG_COLOR=1`.
Margins of the complete frame: SSIM − 0.90 is at least 0.0849 in medium
(reach@14,10) and 0.0638 in high (target@17,8; of the discs 0.0781, reach@15,9).

Frame (masked): 0.18 / 0.09 / 0.9921 medium, 0.48 / 0.05 / 0.9906 high. Draw order:
17 web objects, 29 overlapping pairs, 0 wrong, `webOnly` 0, 1 `ambiguous` (the first
tube and its dot have the same sort point), in both qualities.

Every negative is rc 1 in both qualities. What two ROIs do not prove:

- `reach@16,9`: the relief of the hill hides most of the disc; without it, or in
  the wrong colour, the ROI still passes. The other three hill discs fail.
- `target@17,8`: on a hill the relief hides the torus completely **in the web**
  (0 px here; also 0 px in one frame with a target on each of the 12 hills of
  rows 8, 9, 12 and 13). The ROI only checks that the port hides it too: with the
  depth test of the torus switched off it fails (SSIM 0.7508 medium, 0.7188 high).
  The attack target is thus proven by pixels on flat land only.

## Owners of the unit tokens (R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224)

Web (pin `07d2fbd72`, `main.ts:10336-10386`, `render/units.ts:6008-6043`,
`:6095-6263`): the model tint, the ring, the frame of the power box and the
medallion follow the owner of the unit (`setOwnerColorFn`, `setOwnerEmblemResolver`),
and an enemy or a barbarian gets a second, red ring (`setRingStanceResolver`,
`WAR_RING_COLOR` `0xff4444`). Alliance, peace, no contact and a city-state look the
same: no second ring.

Scene `owner_colors`: one unit per kind of owner. The Rust side fills `owners[]` of a
render frame and goes through `FrameInputs::from_dto` and `MapScene::apply`, as the
map window does; no resolver is set in the test. The civ colours come from the engine
(`engine_inputs`), on the web side from `civs.json` with `civColorForOwner`. Every
colour differs from the fallback palette of the unit renderer for the same owner id
(asserted). The window is 1280 x 800: in 640 x 400 the rings are 2 px wide and one row
more or less in medium moved a ROI over the thresholds. ROI per unit: `model`, `frame`
(right edge of the power box), `emblem` and the middles of the two front ring edges.
The digits of the power box are in no ROI (font of the web, see "Fonts").

Masked frame: 0.25 / 0.15 / 0.9932 medium, 0.43 / 0.05 / 0.9929 high. Worst ROI: medium
ring@0#right 0.9063 (one row of the hex edge next to the ring, not the ring), then
model@-1 0.9560; high model@0 0.9628. Draw order: 69 web objects, 144 overlapping
pairs, 0 wrong, `webOnly` 0. Values are MAE / BAD% / SSIM; "fallback colours" is
`WEB_COMPARE_WRONG_COLOR=1`, "relation swapped" `WEB_COMPARE_WRONG_RELATION=1` (war and
no war swapped; the viewer and the barbarians keep their ring, so theirs must pass):

| ROI | medium | high | fallback colours, medium | fallback colours, high | relation swapped, medium | relation swapped, high |
|---|---|---|---|---|---|---|
| ring@0#left (own) | 0.07 / 0.00 / 1.0000 | 0.71 / 0.00 / 0.9902 | 6.55 / 10.56 / 0.5972 FAIL | 6.76 / 10.24 / 0.5996 FAIL | 0.07 / 0.00 / 1.0000 pass | 0.71 / 0.00 / 0.9902 pass |
| ring@0#right (own) | 0.93 / 1.76 / 0.9063 | 0.66 / 0.00 / 0.9902 | 6.33 / 10.56 / 0.5598 FAIL | 5.83 / 8.80 / 0.6285 FAIL | 0.93 / 1.76 / 0.9063 pass | 0.66 / 0.00 / 0.9902 pass |
| ring@1#left (war) | 0.31 / 0.48 / 0.9945 | 2.06 / 0.00 / 0.9816 | 2.52 / 0.48 / 0.7475 FAIL | 4.05 / 0.00 / 0.7553 FAIL | 4.53 / 12.00 / 0.9470 pass | 5.85 / 11.84 / 0.9360 pass |
| ring@1#right (war) | 0.11 / 0.16 / 0.9957 | 0.98 / 0.00 / 0.9883 | 2.72 / 0.16 / 0.6967 FAIL | 3.26 / 0.00 / 0.7234 FAIL | 5.10 / 13.76 / 0.8354 FAIL | 5.58 / 11.68 / 0.8360 FAIL |
| ring@2#left (alliance) | 0.03 / 0.00 / 1.0000 | 0.88 / 0.00 / 0.9824 | 2.66 / 9.28 / 0.8832 FAIL | 3.03 / 9.28 / 0.8712 FAIL | 4.09 / 10.88 / 0.9423 pass | 4.83 / 8.80 / 0.9252 pass |
| ring@2#right (alliance) | 0.13 / 0.16 / 1.0000 | 0.56 / 0.00 / 0.9877 | 4.21 / 14.56 / 0.8766 FAIL | 4.20 / 12.00 / 0.8643 FAIL | 6.28 / 16.64 / 0.7954 FAIL | 6.67 / 15.84 / 0.7841 FAIL |
| ring@3#left (peace) | 0.06 / 0.00 / 1.0000 | 0.83 / 0.00 / 0.9842 | 8.33 / 17.60 / 0.9669 FAIL | 8.68 / 16.48 / 0.9544 FAIL | 8.89 / 0.00 / 0.8117 FAIL | 9.71 / 0.00 / 0.7838 FAIL |
| ring@3#right (peace) | 0.06 / 0.00 / 1.0000 | 0.95 / 0.00 / 0.9827 | 8.33 / 17.60 / 0.9607 FAIL | 8.74 / 16.96 / 0.9442 FAIL | 7.15 / 0.00 / 0.7796 FAIL | 8.05 / 0.00 / 0.7727 FAIL |
| ring@4#left (city-state) | 0.09 / 0.00 / 0.9999 | 0.29 / 0.00 / 0.9962 | 5.43 / 13.92 / 0.6615 FAIL | 5.60 / 11.36 / 0.6714 FAIL | 5.90 / 15.84 / 0.8776 FAIL | 6.11 / 13.60 / 0.8823 FAIL |
| ring@4#right (city-state) | 0.08 / 0.00 / 1.0000 | 0.18 / 0.00 / 0.9957 | 3.88 / 9.92 / 0.7041 FAIL | 3.88 / 9.76 / 0.7230 FAIL | 4.12 / 11.04 / 0.8909 FAIL | 4.19 / 11.04 / 0.8970 FAIL |
| ring@5#left (no contact) | 0.05 / 0.00 / 0.9999 | 0.81 / 0.00 / 0.9833 | 7.36 / 14.24 / 0.2298 FAIL | 7.90 / 12.32 / 0.2687 FAIL | 5.11 / 16.16 / 0.9981 FAIL | 5.95 / 13.76 / 0.9815 FAIL |
| ring@5#right (no contact) | 0.08 / 0.00 / 0.9968 | 0.52 / 0.00 / 0.9828 | 7.23 / 13.92 / 0.2595 FAIL | 7.35 / 13.60 / 0.3064 FAIL | 4.95 / 15.52 / 0.9944 FAIL | 5.38 / 12.00 / 0.9812 pass |
| ring@-1#left (barbarians) | 0.11 / 0.16 / 0.9991 | 1.74 / 0.00 / 0.9786 | 11.63 / 17.44 / 0.2976 FAIL | 12.77 / 16.96 / 0.2911 FAIL | 0.11 / 0.16 / 0.9991 pass | 1.74 / 0.00 / 0.9786 pass |
| ring@-1#right (barbarians) | 0.10 / 0.00 / 0.9986 | 1.22 / 0.00 / 0.9880 | 11.41 / 16.96 / 0.3044 FAIL | 12.20 / 16.32 / 0.3021 FAIL | 0.10 / 0.00 / 0.9986 pass | 1.22 / 0.00 / 0.9880 pass |

Every negative is rc 1 in both qualities, with the whole frame still within the
thresholds: with the fallback colours both ring ROIs of all seven owners fail, with the
relation swapped at least one ring ROI of each of the five owners it changes. The war
ring is a transparent object, so `WEB_COMPARE_WRONG_RELATION` sets `webOnlyAllowed` in
this scene. `WEB_COMPARE_WRONG_SIGNS=1` (medallion of the next owner): the medallions of
all six players fail (SSIM 0.3828-0.8369 medium, 0.3832-0.8349 high);
`WEB_COMPARE_DROP_OBJECT=1`: model, frame and medallion of the first unit fail.

Why ring@0#right is so close to the threshold in medium (measured,
R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224 round 2): of its 625 pixels 11 differ by more
than 8 levels, all on the edge between the dark field of the unit and the light field
next to it, (118, 165, 62) in the web and (53, 115, 28) in Rust; no pixel of the ring
does. The edge of the field runs under the place of the war ring, so no box can
hold both rings without it. Tried: one 8 x 8 window on the outer rim of the owner ring
has no edge in it (worst SSIM 0.97 in high), but with the relation swapped the peace and
no contact owners then pass; a quarter of the way to the war ring the swap is caught for
all five owners, but one row of the edge is inside and ring@0#right drops to 0.4200. The
25 x 25 box stays: it catches both, and one row of the edge costs it less. Other
positions and camera distances only move the same effect to another ring. If a new
version of Mesa or SwiftShader makes this ROI fail, look at that edge first.

## Siege and build marks (R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224)

Web rules (pin `07d2fbd72`):

| mark | shown when | geometry, material | renderOrder | height over the hex top (flat = hill: `topYAt`, the relief is not added) |
|---|---|---|---|---|
| siege disc | `city.oblegane` (`main.ts:17493`, `siegeMarker.ts:158`) | cylinder 0.88, 0.035 high; `0xe74c3c`, 0.42, no depth test | group 80, 81 | 0.14 |
| siege ring | as the disc | ring 0.78-1.05; `0xff1744`, 0.88, no depth test; scale `0.78 + 0.22 sin(3.2 t)` | 82 | 0.16 |
| siege sprite ⚔ | as the disc | 1.35 x 1.35, black, no depth test; opacity `0.82 + 0.18 sin(2.4 t)` | 90 | 1.35 |
| siege camp | enemy unit next to the city (`main.ts:17501-17508`) | `buildSiegeCampGroup` x 0.42, opaque, `castShadow` on 13 meshes | 85 on the group (no effect: opaque, nested groups) | 0.07, on a hill inside the relief |
| build highlight | build mode, an improvement chosen (`main.ts:16374-16395`) | hexagonal disc `0x66ccff`, 0.42 | 0 | 0.005 |
| found city / wonder highlight | `main.ts:16352-16367` | the same disc, 0.35 | 0 | 0.005 |
| mine layer | one of the four deposit mines chosen (`main.ts:16386-16390`) | drape on the relief `0x66ccff`, 0.36 + border line `0x99ddff`, 0.9 | 8 / 9 | 0.06 + relief + 0.012 |
| ghost of an improvement | cursor on an allowed hex (`main.ts:15816-15844`) | the unmerged model, opacity 0.52, emissive `0x224422`, no cast | 0 | 0.01 |
| ghost of a city | cursor on a hex of the start reveal (`main.ts:15846-15863`) | level 1 settlement; allowed 0.52 / `0x224422`, forbidden 0.32 / `0x552222` | 0 | 0.01 |

None of them has a zoom or fog rule: neither `siegeMarker.ts` nor `setHighlight`
knows the fog, and the frame loop (`main.ts:44270-44304`) only calls `pulse`. The
highlights mark allowed hexes only; a forbidden hex differs by having no mark, and
by the colour of the city ghost. A wonder has no ghost, only the HTML chip.
The chip and the siege text label are HTML, not part of the map frame.

`siege`: city 1 on flat land (model, badge) with camps on flat land (ram + tower),
on a hill and under a unit; city 2 on a hill (marks only) with a camp on flat land;
`pulse(1.4)`; the game camera. The Rust side is the path of the native window
(`siege_inputs` → `SiegeMarkerRenderer` → `SiegeBatchCache`). `build_highlight`:
every kind of layer and ghost in one frame (the game shows one at a time). "web px"
= pixels of the web frame inside the ROI that the mark changes (the same page
without it), medium / high; the other columns are MAE / BAD% / SSIM.

| ROI | web px | medium | high | missing, medium | missing, high |
|---|---|---|---|---|---|
| disc:1 | 10627 / 10760 | 0.51 / 0.29 / 0.9893 | 1.10 / 0.00 / 0.9845 | 15.08 / 36.09 / 0.8702 FAIL | 15.32 / 35.15 / 0.8694 FAIL |
| ring:1 | 2112 / 2252 | 0.14 / 0.04 / 0.9982 | 0.58 / 0.00 / 0.9934 | 16.38 / 25.01 / 0.9338 FAIL | 16.78 / 26.06 / 0.9410 FAIL |
| sprite:1 | 2204 / 2205 | 0.80 / 0.04 / 0.9955 | 1.30 / 0.00 / 0.9890 | 5.25 / 3.58 / 0.9067 pass | 5.74 / 3.52 / 0.8997 FAIL |
| disc:2 | 6844 / 6947 | 0.16 / 0.05 / 0.9972 | 0.61 / 0.00 / 0.9882 | 15.73 / 36.46 / 0.9176 FAIL | 15.59 / 33.67 / 0.9108 FAIL |
| ring:2 | 1298 / 1520 | 0.21 / 0.03 / 0.9982 | 0.74 / 0.00 / 0.9871 | 14.01 / 21.81 / 0.6880 FAIL | 15.03 / 23.52 / 0.6914 FAIL |
| sprite:2 | 1840 / 1866 | 0.11 / 0.02 / 0.9985 | 0.36 / 0.00 / 0.9955 | 5.44 / 8.63 / 0.8206 FAIL | 5.67 / 8.64 / 0.8168 FAIL |
| camp:16,10 | 128 / 962 | 0.36 / 0.45 / 0.9897 | 0.45 / 0.00 / 0.9894 | 4.94 / 11.41 / 0.5773 FAIL | 7.33 / 10.52 / 0.5989 FAIL |
| camp:18,9 | 88 / 601 | 0.11 / 0.27 / 0.9949 | 1.00 / 0.00 / 0.9607 | 4.64 / 10.85 / 0.4450 FAIL | 6.85 / 9.07 / 0.4910 FAIL |
| camp:15,9 | 0 / 0 | 0.66 / 0.00 / 0.9962 | 0.82 / 0.00 / 0.9968 | 0.66 / 0.00 / 0.9962 pass | 0.82 / 0.00 / 0.9968 pass |
| camp:14,11 | 67 / 89 | 0.18 / 0.13 / 0.9896 | 1.16 / 0.00 / 0.9716 | 1.51 / 3.09 / 0.8908 FAIL | 2.30 / 2.43 / 0.9013 pass |
| shadow:camp@16,10 (shadow layer) | 429 (Rust 433) | — | 0.57 / 0.00 / 0.9905 | — | 46.40 / 55.86 / 0.3055 FAIL |
| shadow:camp@18,9 (shadow layer) | 232 (Rust 232) | — | 1.49 / 0.00 / 0.9726 | — | 50.26 / 60.42 / 0.1921 FAIL |

| ROI | web px | medium | high | missing, medium | missing, high |
|---|---|---|---|---|---|
| build@14,10 | 4831 / 4923 | 0.16 / 0.07 / 0.9901 | 0.50 / 0.00 / 0.9856 | 29.82 / 52.41 / 0.7386 FAIL | 30.00 / 52.69 / 0.7394 FAIL |
| build@15,10 | 4830 / 4922 | 0.18 / 0.10 / 0.9919 | 0.52 / 0.00 / 0.9899 | 26.09 / 53.93 / 0.8155 FAIL | 26.25 / 53.43 / 0.8219 FAIL |
| build@15,8 | 985 / 1060 | 0.22 / 0.04 / 0.9942 | 1.02 / 0.00 / 0.9784 | 9.59 / 18.56 / 0.7635 FAIL | 10.29 / 17.77 / 0.7446 FAIL |
| found@16,10 | 4830 / 4928 | 0.12 / 0.05 / 0.9941 | 0.42 / 0.00 / 0.9909 | 22.75 / 57.08 / 0.8134 FAIL | 22.93 / 56.69 / 0.8191 FAIL |
| found@15,11 | 7080 / 7189 | 0.47 / 0.23 / 0.9849 | 0.79 / 0.05 / 0.9837 | 21.89 / 56.56 / 0.8497 FAIL | 22.43 / 56.27 / 0.8526 FAIL |
| found@16,8 | 563 / 674 | 0.21 / 0.21 / 0.9954 | 1.26 / 0.00 / 0.9811 | 4.60 / 10.90 / 0.8918 FAIL | 5.37 / 9.59 / 0.8855 FAIL |
| mine-tint@13,12 | 14132 / 14610 | 0.48 / 0.31 / 0.9812 | 1.25 / 0.83 / 0.9666 | 21.36 / 48.16 / 0.8477 FAIL | 21.98 / 48.81 / 0.8692 FAIL |
| mine-tint@14,12 | 14613 / 15168 | 0.56 / 0.37 / 0.9811 | 1.05 / 0.61 / 0.9741 | 23.04 / 50.91 / 0.8180 FAIL | 23.56 / 50.91 / 0.8402 FAIL |
| mine-tint@15,12 | 14147 / 14824 | 0.39 / 0.28 / 0.9852 | 1.17 / 0.45 / 0.9728 | 17.02 / 37.41 / 0.8723 FAIL | 17.70 / 36.86 / 0.8831 FAIL |
| mine-border#10 | 73 / 140 | 0.47 / 0.38 / 0.9706 | 1.89 / 2.66 / 0.9428 | 2.82 / 2.04 / 0.7865 FAIL | 3.84 / 3.58 / 0.7535 FAIL |
| mine-border#12 | 96 / 192 | 0.32 / 0.28 / 0.9830 | 1.17 / 0.03 / 0.9730 | 1.84 / 1.72 / 0.8695 FAIL | 2.55 / 2.19 / 0.8667 FAIL |
| ghost-farma@15,10 | 214 / 254 | 0.23 / 0.16 / 0.9850 | 0.96 / 0.00 / 0.9874 | 4.97 / 8.91 / 0.8611 FAIL | 5.15 / 7.89 / 0.8802 FAIL |
| ghost-kopalnia_miedzi@14,12 | 247 / 287 | 0.63 / 0.51 / 0.9841 | 1.90 / 0.67 / 0.9715 | 6.80 / 7.32 / 0.8391 FAIL | 7.87 / 8.00 / 0.8242 FAIL |
| ghost-city-ok@15,11 | 268 / 293 | 0.39 / 0.09 / 0.9922 | 0.26 / 0.00 / 0.9944 | 6.11 / 2.65 / 0.8433 FAIL | 5.94 / 2.75 / 0.8789 FAIL |
| ghost-city-no@14,11 | 269 / 289 | 0.22 / 0.00 / 0.9941 | 0.18 / 0.00 / 0.9966 | 6.00 / 3.91 / 0.8149 FAIL | 6.11 / 3.81 / 0.8226 FAIL |
| none@13,11 (negative: the hex highlighted) | 0 / 0 | 0.21 / 0.13 / 0.9891 | 0.65 / 0.82 / 0.9796 | 23.62 / 51.88 / 0.8645 FAIL | 24.01 / 51.44 / 0.8598 FAIL |

(Of the 14 border edges the one with the narrowest SSIM in the high positive frame is
shown, in medium that is `mine-border#6`, 0.9629; every one of the 14 fails without the border.) Frames (masked): `siege`
0.27 / 0.11 / 0.9885 medium, 0.49 / 0.05 / 0.9906 high; `build_highlight` 0.21 /
0.14 / 0.9905 and 0.70 / 0.20 / 0.9840. Draw order: 47 and 344 overlapping pairs, 0
wrong, `webOnly` 0, both qualities.

Other negatives, rc 1 in both qualities: `WEB_COMPARE_WRONG_COLOR=1` (`siege`: disc
and ring colours swapped, camps of the other owner: the 4 disc and ring ROIs fail;
`build_highlight`: layers orange, look of the allowed and forbidden ghosts swapped),
`WEB_COMPARE_NO_PULSE=1` (`siege`: rings and sprites fail),
`WEB_COMPARE_EXTRA_HEX=1` (row `none@13,11`).

**Zoom.** `siege.zoom`: the page wheels the pin `CameraController` to both limits and
compares the screen boxes of disc, ring, sprite and one camp with the Rust ones
(tolerance 0.02 px): largest difference 0.0006 px at `minDist` 8/3 (sprite 466.8 px)
and 0.000003 px at `maxDist` 320 (sprite 1.8 px, camp 0.4 px).

**Defects found.** The ⚔ was too thin: the browser takes it from a regular system
fallback face and makes it bold itself; the port drew the bundled `DejaVuSans-Bold`,
whose ⚔ has the regular outline (1041 against 1700 px of ink; `sprite:2` of an earlier
layout: SSIM 0.9091 → above 0.99). `glyph_texture` now adds the same outline
(`tests/gpu_sprites.rs`). The build-mode ghosts did not exist in the port:
`improvements::ghost`, `gpu::ghost_batches` (`tests/build_ghost.rs`).

**What the picture does not show**, and the test that guards it:

- opacity 0.42 / 0.35 / 0.36: `WEB_COMPARE_WRONG_OPACITY=1` passes (MAE at most 7.21):
  `repin3d_b1.rs`, `overlays_units_q6.rs`;
- owner colour of a camp (SSIM at least 0.9338 with the other colour) and which
  machines stand in it: `misc_web_parity.rs` (`siege_marker_matches_web`),
  `view_adapter_overlays.rs`;
- `camp:15,9`: the relief hides a camp on a hill completely in the web (0 px); the ROI
  checks only that the port hides it too. `camp:14,11` stands under a unit token (67 /
  89 px) and fails only in medium;
- `sprite:1` lies on the dark badge: missing, it fails only in high; `sprite:2` fails in both;
- `found@16,8` in a wrong colour and the swapped look of `ghost-city-no` pass; the same
  defects fail in the other ROIs of their kind (`build_ghost.rs` has the exact values);
- the shadow of a camp depends on its place: most parts are thinner than a texel of the
  shadow map (0.137), and in 268 of 1260 placements tried in Rust at least 20 px are in shadow
  (none at all in 853). The two camps in the open are among the 268. The flags of every
  mesh: `gpu_shadow_flags.rs`.

The shape of ⚔ in the web depends on the fonts of the machine (here `DejaVu Sans`, a
dependency of `fontconfig`); with another fallback font `sprite:*` would measure that.

## Models without a scene (R-CLAUDE-R3D-D1-SCENY-MODELE-20261224)

Four scenes, code in `tests/gpu_web_compare/models.rs`. Web first (pin `07d2fbd72`):

| scene | web | in the frame |
|---|---|---|
| `relief_objects` | `hideDecorAtHex` (`scene.ts:3172-3216`) on every city (`main.ts:16158`, `:16211`) and wonder (`:4312`) hex: solid, forest and coast sand get a zero matrix, the prism stays | city on a hill 12,13 and on a mountain 17,13, wonder on a hill 14,13 and on a mountain 15,13; every hex has a forest and a beach. Bare 13,13 and 16,13 stand between them |
| `galley` | `buildGalera` (`galera-model.ts:63`) as the unit token (`units.ts:4754`) | shallow water by the shore 8,14 and 10,14 (own, neutral), deep water next to land 7,12 (at war) |
| `herd_oasis` | `buildTrzoda` (`swinia-trzoda.ts:171`, cow + pig) as the `bydlo` layer; `buildOaza` (`oaza-pustynia.ts:201`), `buildStyleDune` (`mapRenderStyle.ts:1919`) on desert hexes (`scene.ts:2568-2607`) | herds 5,5 and 5,4, oases 6,5 and 6,4, a dune on 6,4 |
| `roads` | `buildDrogaGwiazda` (`droga-6-ramion.ts:153`) with `computeRoadMask` | 10 hexes: straight, wide and sharp bends, forks, a crossing of four arms, ends; dirt and cobbled |

The web side calls the functions of the pin; `hideDecorAtHex` is the one
`buildScene` returns (`scene.json` `decorHides`). The road mask of the Rust side is
computed in the scene (in the game the engine sends it in the DTO). The herd
and road groups go through the existing `mapObjects` path of `entry.ts`.

ROIs come from projected geometry: `relief@`, `shore@` and `forest@` are the boxes of
what is hidden, `hull@` a ship without its plate, `link@a>b` the middle half of the
road between two hexes. Negatives, one ROI label at a time:
`WEB_COMPARE_DROP_LABEL=<label>` (the object or link is missing) and
`WEB_COMPARE_KEEP_DECOR=<label>` (that solid, beach or forest is not hidden).
"web px" = pixels inside the ROI that differ by more than 8 levels when the web page
is drawn without the object (for `relief@` / `shore@` / `forest@`: with it), medium /
high; the other columns are MAE / BAD% / SSIM, the negative ones of the object's own
ROI. All 100 negatives are rc 1 by that ROI, while the whole frame passes in every
one.

`relief_objects` (frame 0.17 / 0.10 / 0.9946 medium, 0.63 / 0.02 / 0.9908 high):

| ROI | web px | medium | high | negative, medium | negative, high |
|---|---|---|---|---|---|
| city@12,13 | 841 / 961 | 0.33 / 0.50 / 0.9882 | 1.13 / 0.12 / 0.9800 | 17.23 / 29.56 / 0.4276 | 17.85 / 29.40 / 0.4200 |
| city@17,13 | 927 / 1124 | 0.16 / 0.16 / 0.9984 | 1.48 / 0.00 / 0.9769 | 14.12 / 25.28 / 0.5385 | 15.25 / 24.40 / 0.5355 |
| wonder@14,13 | 847 / 943 | 0.03 / 0.03 / 0.9971 | 0.21 / 0.00 / 0.9957 | 20.26 / 28.04 / 0.5482 | 20.80 / 27.97 / 0.5568 |
| wonder@15,13 | 1336 / 1734 | 0.46 / 0.32 / 0.9743 | 1.50 / 0.00 / 0.9656 | 11.22 / 18.51 / 0.4369 | 11.37 / 9.98 / 0.4787 |
| relief@12,13 | 4219 / 4315 | 0.68 / 0.64 / 0.9817 | 1.95 / 0.49 / 0.9764 | 31.82 / 45.05 / 0.5906 | 32.76 / 44.93 / 0.5881 |
| relief@17,13 | 3073 / 3169 | 0.75 / 0.30 / 0.9918 | 2.07 / 0.01 / 0.9824 | 15.66 / 27.12 / 0.6541 | 16.67 / 26.03 / 0.6500 |
| relief@14,13 | 3757 / 3848 | 0.03 / 0.04 / 0.9985 | 0.37 / 0.00 / 0.9940 | 24.86 / 43.10 / 0.4656 | 25.14 / 42.48 / 0.4776 |
| relief@15,13 | 3433 / 3513 | 0.22 / 0.15 / 0.9871 | 0.81 / 0.00 / 0.9811 | 10.90 / 7.95 / 0.6001 | 11.18 / 6.19 / 0.6153 |
| shore@12,13 | 1315 / 1390 | 0.60 / 0.68 / 0.9743 | 1.85 / 0.18 / 0.9744 | 27.64 / 24.78 / 0.5998 | 28.02 / 25.61 / 0.6061 |
| shore@17,13 | 1344 / 1421 | 0.34 / 0.49 / 0.9924 | 1.67 / 0.02 / 0.9844 | 19.25 / 25.03 / 0.5517 | 19.95 / 26.47 / 0.5628 |
| shore@14,13 | 1320 / 1389 | 0.03 / 0.02 / 0.9978 | 0.59 / 0.00 / 0.9931 | 30.27 / 26.48 / 0.5541 | 30.73 / 26.84 / 0.5609 |
| shore@15,13 | 1346 / 1415 | 0.03 / 0.02 / 0.9969 | 0.50 / 0.00 / 0.9931 | 22.98 / 27.07 / 0.6129 | 23.39 / 27.36 / 0.6195 |
| forest@12,13 | 2400 / 2585 | 1.10 / 0.47 / 0.9850 | 1.94 / 0.48 / 0.9795 | 13.76 / 25.14 / 0.7499 | 14.22 / 23.62 / 0.7539 |
| forest@17,13 | 1809 / 2299 | 0.70 / 0.35 / 0.9925 | 2.02 / 0.01 / 0.9815 | 6.97 / 8.52 / 0.7909 | 8.93 / 7.41 / 0.7920 |
| forest@14,13 | 1824 / 2790 | 0.04 / 0.06 / 0.9982 | 0.28 / 0.00 / 0.9925 | 17.50 / 24.47 / 0.5964 | 18.77 / 23.28 / 0.5955 |
| forest@15,13 | 1846 / 2457 | 0.23 / 0.16 / 0.9898 | 0.86 / 0.00 / 0.9800 | 10.52 / 18.48 / 0.6333 | 12.50 / 16.61 / 0.6129 |

`galley` (0.13 / 0.14 / 0.9935, 0.43 / 0.03 / 0.9927):

| ROI | web px | medium | high | negative, medium | negative, high |
|---|---|---|---|---|---|
| unit@8,14 | 2596 / 2942 | 0.44 / 0.34 / 0.9861 | 0.78 / 0.00 / 0.9899 | 9.54 / 14.66 / 0.7859 | 9.67 / 13.75 / 0.7842 |
| unit@7,12 | 1806 / 2283 | 0.29 / 0.44 / 0.9918 | 0.95 / 0.28 / 0.9844 | 8.17 / 15.24 / 0.7368 | 8.23 / 14.24 / 0.7504 |
| unit@10,14 | 3641 / 4207 | 0.46 / 0.40 / 0.9810 | 1.08 / 0.05 / 0.9891 | 11.09 / 14.06 / 0.8376 | 11.09 / 13.65 / 0.8385 |
| hull@8,14 | 1421 / 1535 | 2.04 / 1.48 / 0.9372 | 0.94 / 0.00 / 0.9906 | 26.37 / 32.35 / 0.3817 | 23.77 / 31.76 / 0.4513 |
| hull@7,12 | 788 / 922 | 0.40 / 0.40 / 0.9905 | 1.50 / 0.00 / 0.9783 | 18.78 / 27.94 / 0.5204 | 18.61 / 27.86 / 0.5410 |
| hull@10,14 | 1736 / 1889 | 1.12 / 0.83 / 0.9704 | 1.50 / 0.11 / 0.9858 | 26.88 / 29.74 / 0.5146 | 26.07 / 30.24 / 0.5413 |

`herd_oasis` (0.12 / 0.16 / 0.9896, 0.44 / 0.39 / 0.9849):

| ROI | web px | medium | high | negative, medium | negative, high |
|---|---|---|---|---|---|
| pig@5,5 | 97 / 113 | 0.16 / 0.13 / 0.9976 | 0.74 / 0.13 / 0.9815 | 9.56 / 12.86 / 0.5000 | 11.25 / 12.86 / 0.5114 |
| cow@5,5 | 113 / 138 | 0.19 / 0.26 / 0.9983 | 1.45 / 0.38 / 0.9758 | 7.73 / 8.59 / 0.4414 | 9.52 / 10.42 / 0.4587 |
| pig@5,4 | 48 / 59 | 0.10 / 0.21 / 0.9949 | 1.24 / 0.00 / 0.9653 | 6.27 / 9.92 / 0.5343 | 6.70 / 9.50 / 0.6259 |
| cow@5,4 | 63 / 70 | 0.23 / 0.17 / 0.9976 | 2.08 / 0.87 / 0.9543 | 8.09 / 9.20 / 0.4378 | 7.04 / 9.38 / 0.5324 |
| oasis@6,4 | 4108 / 7994 | 0.11 / 0.21 / 0.9930 | 0.38 / 0.00 / 0.9921 | 8.74 / 18.39 / 0.7395 | 11.09 / 18.44 / 0.7529 |
| oasis@6,5 | 9004 / 21486 | 0.05 / 0.04 / 0.9969 | 0.25 / 0.00 / 0.9940 | 9.98 / 20.62 / 0.7732 | 13.92 / 20.93 / 0.7962 |
| dune@6,4 | 1528 / 1598 | 0.09 / 0.11 / 0.9961 | 0.65 / 0.00 / 0.9895 | 11.90 / 22.40 / 0.7386 | 16.91 / 29.57 / 0.6433 |

`roads` (0.10 / 0.09 / 0.9939, 0.50 / 0.05 / 0.9898):

| ROI | web px | medium | high | negative, medium | negative, high |
|---|---|---|---|---|---|
| road@19,10 | 1797 / 2340 | 0.39 / 0.34 / 0.9845 | 0.88 / 0.31 / 0.9833 | 14.74 / 15.66 / 0.5851 | 15.62 / 15.78 / 0.6043 |
| road@18,10 | 1442 / 1785 | 0.71 / 0.63 / 0.9708 | 1.24 / 0.63 / 0.9797 | 17.98 / 27.01 / 0.5904 | 18.59 / 27.16 / 0.6006 |
| road@18,11 | 1792 / 2513 | 0.17 / 0.17 / 0.9916 | 1.12 / 0.00 / 0.9783 | 19.05 / 27.24 / 0.6089 | 20.85 / 27.75 / 0.6149 |
| road@20,9 | 698 / 902 | 0.57 / 0.43 / 0.9814 | 1.19 / 0.22 / 0.9826 | 14.37 / 25.65 / 0.6522 | 15.11 / 24.96 / 0.6536 |
| road@20,10 | 918 / 1161 | 0.20 / 0.17 / 0.9899 | 0.77 / 0.14 / 0.9889 | 20.54 / 21.82 / 0.4872 | 21.96 / 21.99 / 0.4848 |
| road@17,10 | 1055 / 1089 | 0.11 / 0.04 / 0.9946 | 0.69 / 0.44 / 0.9851 | 23.90 / 38.13 / 0.3248 | 24.49 / 38.49 / 0.3557 |
| road@16,10 | 528 / 553 | 0.07 / 0.07 / 0.9964 | 0.32 / 0.00 / 0.9927 | 21.94 / 35.42 / 0.2523 | 22.66 / 32.66 / 0.2831 |
| road@18,12 | 1917 / 2744 | 0.11 / 0.13 / 0.9898 | 0.74 / 0.00 / 0.9858 | 13.06 / 19.20 / 0.7085 | 14.69 / 19.61 / 0.7136 |
| road@18,13 | 2714 / 4081 | 0.06 / 0.09 / 0.9962 | 0.69 / 0.00 / 0.9853 | 16.80 / 25.32 / 0.6303 | 18.56 / 25.26 / 0.6409 |
| road@19,13 | 1437 / 2029 | 0.08 / 0.07 / 0.9946 | 0.71 / 0.00 / 0.9887 | 33.34 / 46.99 / 0.2384 | 35.92 / 47.06 / 0.2863 |
| link@19,10>20,10 | 696 / 835 | 0.00 / 0.00 / 1.0000 | 0.28 / 0.00 / 0.9964 | 35.19 / 36.44 / 0.1331 | 35.44 / 36.68 / 0.1464 |
| link@19,10>20,9 | 631 / 929 | 0.89 / 0.68 / 0.9590 | 1.51 / 0.23 / 0.9714 | 20.27 / 28.53 / 0.4641 | 21.52 / 27.62 / 0.4911 |
| link@18,10>19,10 | 684 / 820 | 0.06 / 0.16 / 0.9995 | 0.28 / 0.00 / 0.9952 | 35.90 / 45.45 / 0.0855 | 35.23 / 45.45 / 0.1260 |
| link@18,11>19,10 | 854 / 1157 | 0.19 / 0.13 / 0.9904 | 0.98 / 0.00 / 0.9851 | 23.14 / 30.44 / 0.4868 | 24.58 / 30.57 / 0.4900 |
| link@18,11>18,10 | 837 / 1137 | 0.18 / 0.18 / 0.9929 | 1.19 / 0.00 / 0.9764 | 24.33 / 36.75 / 0.4368 | 25.81 / 37.23 / 0.4525 |
| link@20,10>20,9 | 665 / 860 | 0.26 / 0.20 / 0.9932 | 0.96 / 0.20 / 0.9874 | 19.59 / 26.93 / 0.5033 | 20.78 / 26.43 / 0.5016 |
| link@17,10>18,10 | 696 / 765 | 0.15 / 0.08 / 0.9993 | 1.00 / 0.71 / 0.9850 | 34.47 / 52.59 / 0.1086 | 34.59 / 52.98 / 0.1382 |
| link@16,10>17,10 | 732 / 753 | 0.01 / 0.00 / 1.0000 | 0.32 / 0.00 / 0.9959 | 32.45 / 52.24 / 0.0870 | 32.74 / 50.00 / 0.1070 |
| link@18,12>18,11 | 1169 / 1620 | 0.15 / 0.19 / 0.9929 | 1.11 / 0.00 / 0.9773 | 25.59 / 37.32 / 0.4724 | 27.92 / 38.35 / 0.4812 |
| link@18,13>19,13 | 1826 / 2589 | 0.10 / 0.10 / 0.9945 | 0.79 / 0.00 / 0.9838 | 43.19 / 62.86 / 0.1218 | 45.10 / 62.86 / 0.2096 |
| link@18,13>18,12 | 1661 / 2378 | 0.13 / 0.17 / 0.9933 | 1.00 / 0.00 / 0.9797 | 24.09 / 36.09 / 0.5638 | 26.75 / 36.87 / 0.5574 |

Narrowest margins (SSIM − 0.90): complete frame 0.0372 (hull@8,14, medium), 0.0543
(cow@5,4, high); negatives 0.0615 below the threshold (unit@10,14, high).

Draw order: 10 overlapping pairs in `relief_objects` and 44 in `galley`, 0 wrong,
`webOnly` 0; the objects of `herd_oasis` and `roads` are opaque, so there is no pair
to compare and only the ROIs guard them.

What the frames do not prove:

- The **pond of the oasis** changes 0 px in medium, in the web too: `tafla`
  (`oaza-pustynia.ts:122-142`) winds its triangles downwards, so they are culled from
  above. In high only its shadow shows (1222 / 3828 px). The port copies the winding;
  its vertices are compared with the web by `tests/decor_web_parity.rs` (`buildOaza`).
- A cow or a pig is 48-138 px even in this close-up (`SECTOR_SCALE` halves the herd):
  presence, place and colour are proven, details of the model are not. Those are
  compared by `tests/improvements_web_parity.rs`.
- **Shadows on roads and oases** in high: a port that darkens them (up to 3.7 MAE in a
  road ROI) still passes, see "Shadows on merged decor"; the pixel test named there
  guards it.
- Galleys are drawn from one side only; the whole model is compared by
  `tests/unit_core_web_parity.rs`.

## Terraces and stat plates (R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224)

**Terraces.** Web first (pin `07d2fbd72`): `buildScene` puts no hill solid on a
`Wzgorza` hex whose `improvementKeysForHex` has `tarasy` (`scene.ts:2469-2470`). Terraces
built later hide the solid (`hideDecorAtHex`, `main.ts:16883-16886`). In both cases
`spawnImprovementMesh` draws the terraces with a hill of their own, variant W0 or W3
(`main.ts:17085-17090`). The port does the same (`terrain/mod.rs`, `view/decor_hide.rs`,
`improvements/sync/build.rs`). The input of this test was wrong: `map.json` had a field
`terasy` the web does not know and no layer `tarasy`, so the web drew the solid on the
terraced hills of the fixture: 3,2, 5,3 and 2,7 on the base map (5,3 is the hill at the left edge
of `general_ring_far`), 567 hexes in `large`. Now those hexes carry the layer on both sides,
and the scenes that draw the map objects draw their terraces.

`scene.json` `terrainTriangles` guards the input in every scene: the page counts the
triangles of the scene graph `buildScene` returns and fails when Rust (terrain, sky,
rivers, desert, forests) has another number.

| scene | web before | web now | Rust, before and now |
|---|---|---|---|
| `terrain`, `general_ring_far` and the other scenes of the base map | 22 822 | 22 498 | 22 498 |
| `large` | 1 056 826 | 999 342 | 999 342 |

**Stat plates.** Every part (ground, bars, divider, power frame, digits) is
`makeFlatMaterial` (`unitStatPlate.ts:379-393`): a black `MeshStandardMaterial` with the
colour in `emissive`. The lights add the specular tone of a black dielectric; the port
drew the parts unlit. Now `Shading::EmissiveMap`, as the medallion and the badges. sRGB
at one pixel of each part in `unit_plates`, medium:

| part | web | port before | port now |
|---|---|---|---|
| ground, empty bar | 18,22,18 | 7,11,9 | 18,22,19 |
| ground of the power box | 17,27,30 | 5,15,22 | 17,27,31 |
| movement bar | 98,169,233 | 96,168,232 | 98,169,233 |
| HP bar, red | 213,77,63 | 212,75,60 | 213,77,63 |
| gold divider | 213,176,92 | 212,175,90 | 213,176,92 |

The value without a texture (0 → 13 levels) is checked against the formula of three by
`every_part_carries_the_light_of_the_scene` (`tests/gpu_sprites.rs`), the bar colours to 1
level by `hp_bar_colour_and_length_on_gpu`; both fail with unlit plates.

| scene | in the frame | ROI |
|---|---|---|
| `terraces` | hills 15,9 and 17,9 with terraces in the map, 16,8 with terraces built after the scene (`scene.json` `terracesBuilt`), bare 16,9 and 15,8 | `terraces@` box of the drawn terraces, `hill@` of the solid |
| `unit_plates` | four plates from `vitalsByRepId`: every HP colour, movement 0 / 1 / 2 of 2, power of 1, 2 and 4 digits, four owners | exact boxes without terrain: `plate@`, `trough@` (half with an empty bar), `power@` (frame and ground left of a single digit) |

MAE / BAD% / SSIM; negatives: the ROI of the object:

| ROI | medium | high | solid kept, medium / high | object missing, medium / high |
|---|---|---|---|---|
| terraces@15,9 | 0.12 / 0.15 / 0.9957 | 0.93 / 0.03 / 0.9835 | 12.80 / 13.13 / 0.6728; 12.39 / 12.60 / 0.6926 | 36.62 / 53.73 / 0.4836; 37.02 / 53.87 / 0.4929 |
| terraces@17,9 | 0.13 / 0.18 / 0.9941 | 1.08 / 0.01 / 0.9797 | passes; passes | 38.88 / 52.25 / 0.5148; 39.58 / 52.23 / 0.5223 |
| terraces@16,8 | 0.14 / 0.23 / 0.9952 | 1.15 / 0.08 / 0.9797 | 9.10 / 7.18 / 0.6801; 9.29 / 7.05 / 0.7009 | 34.27 / 51.94 / 0.5095; 34.88 / 51.96 / 0.5242 |
| hill@16,9 | 0.09 / 0.06 / 0.9951 | 0.66 / 0.00 / 0.9840 | — | 44.52 / 58.66 / 0.5111; 44.80 / 58.46 / 0.5220 |
| hill@15,8 | 0.11 / 0.13 / 0.9960 | 0.76 / 0.00 / 0.9889 | — | 21.53 / 36.99 / 0.6271; 21.63 / 34.65 / 0.6420 |

| ROI | medium | high | unlit plates, medium / high |
|---|---|---|---|
| plate@13,10 | 0.43 / 0.00 / 0.9992 | 0.22 / 0.00 / 0.9999 | passes; passes |
| plate@14,10 | 0.51 / 0.00 / 0.9995 | 0.35 / 0.12 / 0.9993 | passes; passes |
| plate@12,11 | 0.32 / 0.00 / 1.0000 | 0.19 / 0.11 / 0.9997 | passes; passes |
| plate@13,11 | 0.39 / 0.00 / 0.9999 | 0.32 / 0.04 / 0.9996 | passes; passes |
| trough@13,10 | 0.88 / 0.00 / 0.9983 | 0.36 / 0.00 / 0.9999 | passes; 8.24 / 0.00 / 0.9610 |
| trough@13,11 | 0.38 / 0.00 / 0.9998 | 0.38 / 0.00 / 0.9998 | 8.69 / 0.00 / 0.9396; 8.77 / 0.00 / 0.9428 |
| power@12,11 | 0.01 / 0.00 / 1.0000 | 0.01 / 0.00 / 1.0000 | 9.05 / 0.00 / 0.9813; 9.05 / 0.00 / 0.9813 |
| power@13,11 | 0.29 / 0.00 / 0.9997 | 0.17 / 0.00 / 0.9999 | 9.32 / 0.00 / 0.9605; 9.51 / 0.00 / 0.9586 |

`WEB_COMPARE_KEEP_DECOR=terraces@q,r` (the solid stays under the terraces),
`WEB_COMPARE_DROP_LABEL=<label>` (object missing) and `WEB_COMPARE_UNLIT_PLATES=1`
change the Rust frame only. The whole frame passes in every one.

What the frames do not catch:

- the solid under the terraces of 17,9: the W0 hill is larger and covers it completely, in
  the web too. The triangle count catches it when it comes from the map;
- unlit plates in the `plate@` ROIs (MAE 4.8-7.5: bright bars hide it); `trough@` and
  `power@` fail;
- the power digits: `"Segoe UI"` is another font on each machine (see "Fonts"), here
  Inter in the web and Liberation Sans in the port, so no ROI contains them.

Other frames: 25 of the 54 older scenes changed in each quality (the web frame where a terraced hill is
in view, the Rust frame where a plate or terraces are), the other 29 are identical byte for byte.
The frame MAE fell in every one but `herd_oasis` (0.4385 → 0.4392 in high: terraces at
the top edge, rows 0-3, on both sides) and `labels_max` (0.0095 in medium, equal to 4 decimals; the
plates are 3 px wide). ROIs whose SSIM fell lost at most 0.0017 (plate:104 of `labels_max` in
high, its MAE rose by 0.02 in medium and 0.01 in high); the MAE of the others fell.

## Deposits and improvements (R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224)

Five scenes (`tests/gpu_web_compare/catalog.rs`) with every deposit and improvement
the map can show that no other scene judges, 91 objects, one ROI per improvement
layer and one per lump (8 px or more) of a deposit marker; a marker whose lumps are all smaller
(salt and clay on a hill or a mountain) has one ROI around it:

- `map_flat`: flat land and forest, two hexes with several layers;
- `map_flattened`: improvements that hide the hill or mountain solid
  (`syncImprovementDecorForHex`, `main.ts:16877-16946`), a dirt and cobbled road over them, and
  water;
- `map_hills`, `map_mountains`: improvements that keep the relief
  (`preservesHillRelief`) and deposits behind it; three hexes of `map_mountains` are desert;
- `map_forest`: deposits and improvements on a hex that keeps its forest. On a new map a forest
  does not block a deposit: `applyDepositToHex` (`map/gen-helpers.ts:12329-12338`) leaves
  `Nakladka.Las` and writes `hex.zloze`, also for clay and horses.

`depositEra` is 3, so iron is shown. The terrain of the patch is set by the scene, with bare
meadow around it. On a mountain or a wooded hill a mine or a deposit stands behind the top (or the
trees) of its own hex; on some shapes of the solid no pixel of it is left, in the web too, so the
scenes put them on hexes that show them.

**Ground under a small object** (R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230). The web draws each hex prism
with radius `1.008 R` (`render/scene.ts`, Roblox style) and all flat land has one height, so two
neighbouring hexes share a strip of coplanar top faces, under 2 px wide in these scenes. Which
colour a pixel of that strip gets is depth fighting: it is not the same in SwiftShader and in
lavapipe, nor in two lavapipe versions. In `map_flat` the ROIs of the salt and ore markers hold only 4 to 6 SSIM
windows, so where the two hexes differ much in colour one such pixel in a flat window can decide the verdict.
The salt marker of `map_flat` stood on meadow next to plain: CI (Mesa 26.2.4) drew one pixel of
`zloze_sol@16,7#1` in meadow where the web and Mesa 25.2.8 draw plain, SSIM 0.8906 against 0.9973.
The marker now stands on plain, like the four hexes behind and beside it, and none of its ROIs
touches a strip between meadow and plain; `farma@15,8`, on the meadow hex in front, now does (SSIM
0.9391 on Mesa 25.2.8, 0.9573 on 26.2.4). Strips between shades of plain remain: the web paints each
plain hex in one of 5 greens (`ROWNINA_SHADES`, `render/scene.ts`), and `zloze_sol@16,7#0`, `#1`,
`#2` and `#4` contain such a boundary. Lavapipe does not always match the web there (Mesa 26.2.4
draws 6 pixels of `#2` unlike both the web and Mesa 25.2.8). The shades meeting here are only about
6 to 15 luma levels apart, against about 38 to 53 between meadow and plain at these ROIs before the move, and
they do not take a salt ROI below the 0.90 threshold: with every pixel of those strips drawn in the other shade
than the web draws (synthetic, on the frames of both Mesa versions), the lowest one is `#4` at 0.935. Put a new
small object where one terrain type lies behind its ROI. Shades of that type are acceptable, but check the
margin: some pairs of the five are farther apart than the ones met here.

Which scene judges which key (pin `07d2fbd72`):

| key | ground | scene |
|---|---|---|
| `zloze_konia`, `zloze_gliny` | flat | `resources`, `small_objects`, `map_flat`; clay on a hill, a mountain, desert: `map_hills`, `map_mountains` |
| `zloze` glina (clay under a forest) | flat, hill | `map_forest` |
| `zloze_rudy` | flat (old saves) | `small_objects`, `map_flat` |
| `zloze_owiec`, `zloze_bydla` (drawn as the layers `owce`, `bydlo`) | flat (old saves) | `small_objects`; `herd_oasis` |
| `zloze` owce, bydlo (drawn as deposit markers, `styleResources.ts:500`, `:503`) | flat (no rule of the pin makes them, only a loaded map) | `map_forest` |
| `zloze_lamy` | hill, mountain | `map_hills`, `map_mountains` |
| `zloze` miedz, zelazo, zloto, cyna | hill, mountain | `map_hills`; `map_mountains` without copper (generated on hills only) |
| `zloze` miedz, zloto, cyna under a forest | hill (no forest on a mountain, `gen-helpers.ts:1555-1559`; iron is generated on mountains only) | `map_forest` |
| `zloze` sol | flat; hill; mountain, desert; under a forest, flat and hill | `map_flat`; `map_hills`; `map_mountains`; `map_forest` |
| `zloze` konie (horses under a forest) | flat | `map_flat` |
| `farma`, `irygacja`, both, `bydlo`, `pastwisko` | flat | `map_flat` |
| `farma`, `bydlo` on a forest (the clump is hidden) | flat (old saves) | `map_forest` |
| `farma` | hill (old saves) | `hills`, `map_flattened` |
| `owce`; `lama`, `kamieniolom`, four mines | hill; hill, mountain | `map_hills`, `map_mountains` |
| `kopalnia_miedzi`, `lama` on a forest (hill and clump kept) | hill | `map_forest` |
| `stadnina`, `glinianka`, `warzelnia_soli`, `fort`, `posterunek`, `droga` | flat, hill, mountain, shallow water (salt works) | `map_flat`, `map_flattened` |
| `glinianka` on a forest | flat (clump kept), hill (hill and clump hidden) | `map_forest` |
| `stadnina`, `warzelnia_soli`, `posterunek`, `droga` on a forest | flat | `map_forest` |
| `droga`, `fort` | desert | `map_mountains` |
| `droga` network, `droga_brukowana` | flat; hill, mountain | `roads`; `map_flattened` |
| `tartak` with `oboz_lowiecki`, `wyrab` | forest, flat and on a hill | `map_flat`, `map_hills` |
| `lodzie_rybackie` | shallow, deep water | `map_flattened` |
| `tarasy` | hill | `terraces` |

Without a ROI of their own, because the web takes the path of a judged variant with the same model:

- the other keys on desert, and clay and salt on polar land: every flat land has the height
  `FLAT_LAND_SURFACE_Y` (`render/mapRenderStyle.ts:192-197`), and `reliefSurfaceSampler` and
  `syncImprovementDecorForHex` ask only about hills and mountains;
- `kopalnia_cyny`, `kopalnia_zlota` and `kamieniolom` on a wooded hill: `preservesHillReliefKey`
  keeps hill and clump, as for `kopalnia_miedzi` there;
- `warzelnia_soli`, `fort`, `posterunek` and both roads on a wooded hill:
  `hideDecorAtHex` leaves the bare hex, as for `glinianka` there;
- `fort` and `droga_brukowana` on a flat forest: nothing is hidden, as for `posterunek` and `droga`.

Never on the map: coal (`map/deposit-era.ts:21`), `pole_irygowane` (only
`buildImprovementStack` makes it, `render/improvements.ts:559`, which `main.ts` imports and never
calls), the old key `kopalnia` (no model; a loaded save is migrated,
`game/terrain-improvements.ts:40-50`). The owner colour is always `0xffd54a`
(`main.ts:3173`), so there is no variant per owner.

`WEB_COMPARE_DROP_LABEL=<label>` leaves one object out of the Rust frame. All 91 fail in both
qualities. Columns: MAE / BAD% / SSIM of the ROI with the lowest SSIM; margin = 0.90 - SSIM
of the failing ROI. The narrowest is `wyrab`, a few planks between trees.

| scene | object | medium | high | missing, medium | missing, high | margin medium / high |
|---|---|---|---|---|---|---|
| map_flat | stadnina@15,5 | 0.50 / 1.04 / 0.9777 | 1.58 / 0.46 / 0.9436 | 4.48 / 10.65 / 0.6200 | 4.80 / 7.52 / 0.6884 | 0.2800 / 0.2116 |
| map_flat | glinianka@16,5 | 0.31 / 0.40 / 0.9858 | 1.40 / 0.27 / 0.9389 | 10.33 / 18.82 / 0.5941 | 10.41 / 18.01 / 0.6391 | 0.3059 / 0.2609 |
| map_flat | warzelnia_soli@17,5 | 0.14 / 0.00 / 0.9941 | 1.34 / 0.44 / 0.9742 | 8.34 / 11.79 / 0.4313 | 8.95 / 10.23 / 0.4583 | 0.4687 / 0.4417 |
| map_flat | irygacja@15,6 | 0.22 / 0.46 / 0.9929 | 2.00 / 0.08 / 0.9695 | 10.24 / 17.28 / 0.4812 | 11.18 / 15.90 / 0.4890 | 0.4188 / 0.4110 |
| map_flat | farma@16,6 | 0.76 / 1.48 / 0.9613 | 2.43 / 0.16 / 0.9627 | 8.00 / 13.28 / 0.7681 | 8.43 / 11.56 / 0.8259 | 0.1319 / 0.0741 |
| map_flat | pastwisko@17,6 | 0.79 / 0.45 / 0.9805 | 2.02 / 0.27 / 0.9411 | 10.74 / 16.04 / 0.4508 | 11.15 / 15.59 / 0.5279 | 0.4492 / 0.3721 |
| map_flat | fort@14,7 | 0.17 / 0.17 / 0.9944 | 2.16 / 0.45 / 0.9483 | 17.67 / 25.28 / 0.5213 | 19.01 / 25.57 / 0.5225 | 0.3787 / 0.3775 |
| map_flat | posterunek@15,7 | 0.39 / 0.76 / 0.9460 | 1.35 / 0.00 / 0.9402 | 6.93 / 13.26 / 0.5420 | 7.65 / 12.50 / 0.6188 | 0.3580 / 0.2812 |
| map_flat | wyrab@13,8 | 0.14 / 0.10 / 0.9801 | 0.68 / 0.00 / 0.9830 | 1.93 / 4.00 / 0.8776 | 2.64 / 3.85 / 0.8806 | 0.0224 / 0.0194 |
| map_flat | droga@15,8 | 0.08 / 0.14 / 0.9934 | 0.71 / 0.00 / 0.9827 | 29.23 / 32.41 / 0.2466 | 30.36 / 33.19 / 0.2746 | 0.6534 / 0.6254 |
| map_flat | tartak@16,8 | 0.16 / 0.00 / 0.9921 | 0.96 / 0.07 / 0.9821 | 6.25 / 11.40 / 0.6501 | 6.42 / 10.89 / 0.6254 | 0.2499 / 0.2746 |
| map_flat | irygacja@16,6 | 0.65 / 1.23 / 0.9357 | 2.37 / 0.15 / 0.9475 | 6.04 / 11.60 / 0.7012 | 6.22 / 8.29 / 0.7817 | 0.1988 / 0.1183 |
| map_flat | farma@15,8 | 0.91 / 1.94 / 0.9391 | 1.55 / 0.10 / 0.9759 | 13.20 / 20.46 / 0.5978 | 13.28 / 19.03 / 0.6392 | 0.3022 / 0.2608 |
| map_flat | oboz_lowiecki@16,8 | 1.12 / 2.04 / 0.9209 | 1.21 / 0.07 / 0.9671 | 6.64 / 11.51 / 0.6191 | 6.27 / 9.28 / 0.7301 | 0.2809 / 0.1699 |
| map_flat | bydlo@15,8 | 0.05 / 0.11 / 0.9995 | 0.75 / 0.11 / 0.9853 | 5.85 / 5.96 / 0.5794 | 6.39 / 6.16 / 0.5804 | 0.3206 / 0.3196 |
| map_flat | fort@15,8 | 0.32 / 0.21 / 0.9741 | 1.54 / 0.17 / 0.9612 | 17.27 / 27.13 / 0.5802 | 18.95 / 27.21 / 0.5958 | 0.3198 / 0.3042 |
| map_flat | zloze_gliny@18,5 | 0.27 / 0.00 / 0.9723 | 0.83 / 0.14 / 0.9712 | 4.80 / 8.33 / 0.6468 | 5.11 / 8.33 / 0.6869 | 0.2532 / 0.2131 |
| map_flat | zloze_rudy@14,6 | 0.74 / 1.77 / 0.9285 | 1.41 / 0.00 / 0.9150 | 4.83 / 9.60 / 0.3476 | 4.13 / 5.56 / 0.4678 | 0.5524 / 0.4322 |
| map_flat | zloze_sol@16,7 | 0.24 / 0.19 / 0.9422 | 0.83 / 0.00 / 0.9703 | 8.32 / 9.11 / 0.3162 | 7.39 / 7.78 / 0.3535 | 0.5838 / 0.5465 |
| map_flat | zloze_konia@17,7 | 0.81 / 1.27 / 0.9641 | 1.26 / 0.06 / 0.9699 | 8.59 / 15.59 / 0.5053 | 9.36 / 14.71 / 0.5389 | 0.3947 / 0.3611 |
| map_flat | zloze_konie@14,8 | 0.13 / 0.13 / 0.9941 | 0.94 / 0.22 / 0.9619 | 4.20 / 10.38 / 0.7259 | 4.97 / 9.99 / 0.7251 | 0.1741 / 0.1749 |
| map_flattened | fort@15,5 | 0.17 / 0.25 / 0.9962 | 1.40 / 0.00 / 0.9768 | 7.95 / 9.40 / 0.6173 | 8.44 / 7.52 / 0.6197 | 0.2827 / 0.2803 |
| map_flattened | glinianka@16,5 | 0.09 / 0.13 / 0.9958 | 1.64 / 0.00 / 0.9444 | 9.50 / 16.02 / 0.7749 | 10.10 / 15.36 / 0.8207 | 0.1251 / 0.0793 |
| map_flattened | droga@17,5 | 0.16 / 0.00 / 0.9984 | 0.73 / 0.00 / 0.9877 | 11.40 / 21.46 / 0.5319 | 12.31 / 21.83 / 0.5274 | 0.3681 / 0.3726 |
| map_flattened | warzelnia_soli@18,5 | 0.19 / 0.21 / 0.9943 | 1.44 / 0.21 / 0.9749 | 6.79 / 10.83 / 0.4789 | 7.45 / 9.79 / 0.4836 | 0.4211 / 0.4164 |
| map_flattened | glinianka@14,6 | 0.17 / 0.23 / 0.9899 | 1.40 / 0.23 / 0.9587 | 10.19 / 21.49 / 0.5210 | 10.46 / 20.93 / 0.5480 | 0.3790 / 0.3520 |
| map_flattened | fort@15,6 | 0.15 / 0.28 / 0.9942 | 1.71 / 0.07 / 0.9761 | 13.03 / 22.09 / 0.5194 | 14.12 / 21.75 / 0.4910 | 0.3806 / 0.4090 |
| map_flattened | droga_brukowana@16,6 | 0.16 / 0.06 / 0.9944 | 0.70 / 0.00 / 0.9919 | 13.75 / 11.15 / 0.6302 | 14.94 / 11.93 / 0.6270 | 0.2698 / 0.2730 |
| map_flattened | warzelnia_soli@17,6 | 0.24 / 0.18 / 0.9953 | 1.53 / 0.28 / 0.9832 | 8.37 / 10.92 / 0.4893 | 9.09 / 10.67 / 0.5165 | 0.4107 / 0.3835 |
| map_flattened | farma@14,7 | 0.10 / 0.13 / 0.9962 | 1.69 / 0.13 / 0.9713 | 10.75 / 17.17 / 0.4930 | 11.07 / 17.61 / 0.4919 | 0.4070 / 0.4081 |
| map_flattened | droga@15,7 | 0.14 / 0.18 / 0.9918 | 0.62 / 0.00 / 0.9884 | 25.46 / 32.89 / 0.5165 | 26.23 / 32.91 / 0.4954 | 0.3835 / 0.4046 |
| map_flattened | droga_brukowana@16,7 | 0.52 / 0.60 / 0.9731 | 0.42 / 0.00 / 0.9947 | 25.98 / 32.55 / 0.5814 | 27.53 / 33.17 / 0.5676 | 0.3186 / 0.3324 |
| map_flattened | warzelnia_soli@17,7 | 0.45 / 0.42 / 0.9791 | 2.50 / 0.84 / 0.9676 | 10.28 / 13.14 / 0.5606 | 11.77 / 14.27 / 0.6118 | 0.3394 / 0.2882 |
| map_flattened | posterunek@13,8 | 0.12 / 0.07 / 0.9949 | 1.03 / 0.07 / 0.9664 | 9.68 / 15.68 / 0.5771 | 10.31 / 14.58 / 0.6252 | 0.3229 / 0.2748 |
| map_flattened | lodzie_rybackie@14,8 | 0.29 / 0.24 / 0.9904 | 2.17 / 0.30 / 0.9752 | 9.18 / 9.88 / 0.6932 | 10.06 / 11.10 / 0.6742 | 0.2068 / 0.2258 |
| map_flattened | lodzie_rybackie@15,8 | 0.76 / 1.80 / 0.9879 | 0.97 / 0.19 / 0.9695 | 2.73 / 4.36 / 0.6876 | 4.01 / 2.63 / 0.7273 | 0.2124 / 0.1727 |
| map_flattened | posterunek@16,8 | 0.29 / 0.34 / 0.9827 | 0.81 / 0.17 / 0.9734 | 7.02 / 10.87 / 0.5621 | 7.13 / 10.95 / 0.5854 | 0.3379 / 0.3146 |
| map_hills | kamieniolom@15,5 | 0.22 / 0.11 / 0.9978 | 1.75 / 0.11 / 0.9701 | 11.67 / 18.91 / 0.4864 | 12.20 / 18.13 / 0.4918 | 0.4136 / 0.4082 |
| map_hills | kopalnia_zelaza@16,5 | 0.12 / 0.14 / 0.9980 | 1.80 / 0.14 / 0.9798 | 9.35 / 12.68 / 0.6263 | 10.00 / 12.25 / 0.6262 | 0.2737 / 0.2738 |
| map_hills | kopalnia_miedzi@17,5 | 0.26 / 0.14 / 0.9958 | 1.35 / 0.14 / 0.9839 | 8.94 / 12.48 / 0.6817 | 9.07 / 11.39 / 0.6766 | 0.2183 / 0.2234 |
| map_hills | kopalnia_cyny@18,5 | 0.49 / 0.62 / 0.9884 | 3.37 / 0.00 / 0.9553 | 7.37 / 12.35 / 0.6690 | 8.86 / 12.22 / 0.7002 | 0.2310 / 0.1998 |
| map_hills | kopalnia_zlota@15,6 | 0.13 / 0.00 / 0.9956 | 3.05 / 0.12 / 0.9551 | 9.69 / 13.71 / 0.5324 | 11.17 / 14.86 / 0.5278 | 0.3676 / 0.3722 |
| map_hills | wyrab@14,7 | 0.05 / 0.00 / 0.9992 | 0.74 / 0.00 / 0.9546 | 3.52 / 7.51 / 0.7035 | 3.68 / 7.37 / 0.7607 | 0.1965 / 0.1393 |
| map_hills | tartak@14,8 | 0.18 / 0.32 / 0.9868 | 0.94 / 0.00 / 0.9793 | 5.22 / 11.89 / 0.7051 | 5.98 / 12.21 / 0.6988 | 0.1949 / 0.2012 |
| map_hills | owce@15,8 | 0.06 / 0.16 / 0.9918 | 0.87 / 0.32 / 0.9584 | 3.46 / 4.98 / 0.5658 | 4.01 / 4.33 / 0.6040 | 0.3342 / 0.2960 |
| map_hills | lama@16,8 | 0.06 / 0.00 / 0.9991 | 1.56 / 0.56 / 0.9655 | 5.89 / 6.39 / 0.4867 | 5.28 / 5.83 / 0.5261 | 0.4133 / 0.3739 |
| map_hills | oboz_lowiecki@14,8 | 0.11 / 0.19 / 0.9963 | 1.38 / 0.00 / 0.9729 | 3.35 / 6.02 / 0.8265 | 4.41 / 5.70 / 0.8080 | 0.0735 / 0.0920 |
| map_hills | zloze_cyna@18,5 | 0.23 / 0.35 / 0.9952 | 2.53 / 0.00 / 0.9589 | 3.36 / 6.35 / 0.7225 | 4.97 / 5.06 / 0.7588 | 0.1775 / 0.1412 |
| map_hills | zloze_zloto@14,6 | 0.18 / 0.20 / 0.9934 | 1.03 / 0.12 / 0.9867 | 3.82 / 4.93 / 0.7499 | 4.05 / 5.13 / 0.7379 | 0.1501 / 0.1621 |
| map_hills | zloze_sol@16,6 | 0.19 / 0.18 / 0.9903 | 1.36 / 0.06 / 0.9826 | 3.93 / 3.22 / 0.7460 | 4.93 / 3.63 / 0.7507 | 0.1540 / 0.1493 |
| map_hills | zloze_cyna@17,6 | 0.06 / 0.04 / 0.9986 | 1.12 / 0.00 / 0.9740 | 3.38 / 5.40 / 0.7184 | 3.95 / 4.81 / 0.7341 | 0.1816 / 0.1659 |
| map_hills | zloze_zelazo@15,7 | 0.27 / 0.22 / 0.9791 | 1.73 / 0.00 / 0.9149 | 5.53 / 10.82 / 0.6388 | 6.38 / 8.41 / 0.7373 | 0.2612 / 0.1627 |
| map_hills | zloze_lamy@16,7 | 0.40 / 0.31 / 0.9752 | 1.57 / 0.00 / 0.9678 | 7.75 / 9.72 / 0.4249 | 7.45 / 10.03 / 0.5091 | 0.4751 / 0.3909 |
| map_hills | zloze_gliny@17,7 | 0.25 / 0.35 / 0.9816 | 0.68 / 0.00 / 0.9793 | 3.46 / 7.05 / 0.6910 | 3.93 / 6.70 / 0.7319 | 0.2090 / 0.1681 |
| map_hills | zloze_miedz@13,8 | 0.18 / 0.00 / 0.9875 | 1.09 / 0.00 / 0.9759 | 4.84 / 9.52 / 0.4618 | 4.65 / 9.52 / 0.5314 | 0.4382 / 0.3686 |
| map_mountains | droga@15,5 | 0.02 / 0.00 / 0.9988 | 0.77 / 0.00 / 0.9751 | 4.42 / 9.36 / 0.6464 | 5.67 / 6.67 / 0.6615 | 0.2536 / 0.2385 |
| map_mountains | kamieniolom@16,6 | 0.23 / 0.38 / 0.9890 | 1.09 / 0.00 / 0.9872 | 9.02 / 10.70 / 0.6754 | 9.15 / 10.42 / 0.6788 | 0.2246 / 0.2212 |
| map_mountains | lama@17,6 | 0.38 / 0.58 / 0.9948 | 3.14 / 0.29 / 0.9680 | 2.06 / 2.92 / 0.8581 | 4.66 / 3.80 / 0.8572 | 0.0419 / 0.0428 |
| map_mountains | kopalnia_miedzi@14,7 | 0.29 / 0.42 / 0.9933 | 1.75 / 0.00 / 0.9821 | 7.59 / 11.88 / 0.7660 | 8.25 / 11.15 / 0.7562 | 0.1340 / 0.1438 |
| map_mountains | kopalnia_cyny@17,7 | 0.40 / 0.46 / 0.9850 | 2.39 / 0.09 / 0.9663 | 8.90 / 13.79 / 0.7542 | 9.90 / 12.68 / 0.7537 | 0.1458 / 0.1463 |
| map_mountains | kopalnia_zelaza@14,8 | 0.39 / 0.51 / 0.9639 | 1.19 / 0.00 / 0.9774 | 9.71 / 13.64 / 0.4984 | 10.65 / 11.53 / 0.5651 | 0.4016 / 0.3349 |
| map_mountains | kopalnia_zlota@16,8 | 0.19 / 0.23 / 0.9969 | 1.87 / 0.00 / 0.9649 | 9.96 / 15.91 / 0.5638 | 10.55 / 14.75 / 0.5688 | 0.3362 / 0.3312 |
| map_mountains | fort@15,5 | 0.17 / 0.08 / 0.9945 | 1.00 / 0.08 / 0.9872 | 3.06 / 6.37 / 0.8057 | 3.46 / 5.15 / 0.8424 | 0.0943 / 0.0576 |
| map_mountains | zloze_gliny@17,5 | 0.97 / 1.52 / 0.9731 | 1.40 / 1.24 / 0.9724 | 4.35 / 7.36 / 0.5461 | 6.64 / 10.74 / 0.5801 | 0.3539 / 0.3199 |
| map_mountains | zloze_sol@18,5 | 0.24 / 0.19 / 0.9992 | 0.87 / 0.00 / 0.9660 | 2.63 / 2.22 / 0.6438 | 3.05 / 2.22 / 0.6933 | 0.2562 / 0.2067 |
| map_mountains | zloze_sol@14,6 | 0.44 / 0.87 / 0.9878 | 2.61 / 0.00 / 0.9660 | 9.57 / 10.22 / 0.3015 | 10.03 / 10.28 / 0.2906 | 0.5985 / 0.6094 |
| map_mountains | zloze_zloto@15,6 | 0.33 / 0.22 / 0.9783 | 0.90 / 0.00 / 0.9565 | 4.38 / 6.72 / 0.7718 | 5.10 / 6.72 / 0.7722 | 0.1282 / 0.1278 |
| map_mountains | zloze_cyna@15,7 | 0.23 / 0.17 / 0.9837 | 0.91 / 0.04 / 0.9835 | 2.98 / 3.27 / 0.8601 | 3.89 / 2.98 / 0.8695 | 0.0399 / 0.0305 |
| map_mountains | zloze_zelazo@16,7 | 0.34 / 0.38 / 0.9879 | 0.93 / 0.00 / 0.9620 | 5.12 / 9.09 / 0.7666 | 5.15 / 7.58 / 0.8135 | 0.1334 / 0.0865 |
| map_mountains | zloze_cyna@17,7 | 0.41 / 0.38 / 0.9829 | 2.47 / 0.13 / 0.9647 | 3.89 / 10.28 / 0.5361 | 4.80 / 8.10 / 0.5793 | 0.3639 / 0.3207 |
| map_mountains | zloze_lamy@13,8 | 0.04 / 0.00 / 0.9980 | 1.31 / 0.13 / 0.9542 | 7.42 / 10.98 / 0.3779 | 8.79 / 11.24 / 0.3837 | 0.5221 / 0.5163 |
| map_mountains | zloze_gliny@15,8 | 0.27 / 0.00 / 0.9924 | 1.62 / 0.00 / 0.9745 | 5.35 / 9.09 / 0.6778 | 6.94 / 8.26 / 0.7121 | 0.2222 / 0.1879 |
| map_forest | glinianka@15,5 | 0.18 / 0.13 / 0.9915 | 1.80 / 0.00 / 0.9617 | 8.62 / 14.65 / 0.7345 | 9.86 / 14.65 / 0.7050 | 0.1655 / 0.1950 |
| map_forest | lama@17,5 | 0.04 / 0.00 / 0.9998 | 0.91 / 0.00 / 0.9662 | 2.44 / 2.94 / 0.5689 | 2.76 / 3.27 / 0.5857 | 0.3311 / 0.3143 |
| map_forest | farma@18,5 | 0.29 / 0.09 / 0.9787 | 1.50 / 0.09 / 0.9628 | 9.78 / 14.61 / 0.4464 | 10.22 / 14.88 / 0.4425 | 0.4536 / 0.4575 |
| map_forest | kopalnia_miedzi@15,6 | 0.23 / 0.25 / 0.9914 | 2.19 / 0.00 / 0.9756 | 8.83 / 10.34 / 0.6810 | 10.21 / 10.10 / 0.6798 | 0.2190 / 0.2202 |
| map_forest | glinianka@15,7 | 0.27 / 0.38 / 0.9712 | 1.22 / 0.00 / 0.9749 | 12.20 / 25.00 / 0.3842 | 13.09 / 24.14 / 0.4124 | 0.5158 / 0.4876 |
| map_forest | stadnina@13,8 | 0.78 / 1.33 / 0.9687 | 1.65 / 0.73 / 0.9497 | 4.11 / 9.37 / 0.6718 | 4.62 / 5.98 / 0.7514 | 0.2282 / 0.1486 |
| map_forest | droga@14,8 | 0.03 / 0.07 / 0.9958 | 0.97 / 0.00 / 0.9752 | 20.11 / 21.39 / 0.2877 | 22.04 / 21.86 / 0.2637 | 0.6123 / 0.6363 |
| map_forest | bydlo@18,5 | 0.62 / 0.19 / 0.9566 | 1.56 / 0.56 / 0.9303 | 4.78 / 5.19 / 0.3333 | 5.09 / 5.19 / 0.3800 | 0.5667 / 0.5200 |
| map_forest | warzelnia_soli@14,8 | 0.16 / 0.13 / 0.9964 | 2.03 / 0.50 / 0.9726 | 7.68 / 10.20 / 0.5419 | 9.57 / 10.67 / 0.5198 | 0.3581 / 0.3802 |
| map_forest | posterunek@14,8 | 0.16 / 0.37 / 0.9948 | 0.96 / 0.19 / 0.9855 | 4.74 / 7.64 / 0.7534 | 5.73 / 8.20 / 0.7543 | 0.1466 / 0.1457 |
| map_forest | zloze_sol@16,5 | 0.61 / 1.37 / 0.9749 | 1.48 / 0.26 / 0.9226 | 2.91 / 4.31 / 0.6614 | 4.60 / 5.52 / 0.7201 | 0.2386 / 0.1799 |
| map_forest | zloze_cyna@14,6 | 0.17 / 0.39 / 0.9946 | 0.84 / 0.00 / 0.9730 | 3.96 / 7.70 / 0.7094 | 4.13 / 6.43 / 0.7353 | 0.1906 / 0.1647 |
| map_forest | zloze_zloto@16,6 | 0.23 / 0.40 / 0.9959 | 1.48 / 0.00 / 0.9739 | 4.78 / 6.72 / 0.5964 | 6.07 / 6.92 / 0.5589 | 0.3036 / 0.3411 |
| map_forest | zloze_owce@17,6 | 0.21 / 0.12 / 0.9812 | 1.77 / 0.25 / 0.9503 | 13.47 / 13.86 / 0.4025 | 14.48 / 13.51 / 0.3798 | 0.4975 / 0.5202 |
| map_forest | zloze_glina@14,7 | 0.16 / 0.19 / 0.9840 | 0.92 / 0.00 / 0.9735 | 8.09 / 13.04 / 0.5888 | 8.12 / 12.32 / 0.6294 | 0.3112 / 0.2706 |
| map_forest | zloze_miedz@16,7 | 0.23 / 0.24 / 0.9976 | 0.71 / 0.00 / 0.9815 | 2.96 / 5.71 / 0.6607 | 3.47 / 5.24 / 0.7081 | 0.2393 / 0.1919 |
| map_forest | zloze_bydlo@17,7 | 0.27 / 0.19 / 0.9761 | 1.54 / 0.56 / 0.9705 | 13.85 / 14.21 / 0.5031 | 15.86 / 14.86 / 0.5244 | 0.3969 / 0.3756 |
| map_forest | zloze_glina@15,8 | 0.16 / 0.23 / 0.9914 | 1.13 / 0.00 / 0.9727 | 4.57 / 8.84 / 0.5597 | 5.42 / 8.16 / 0.5759 | 0.3403 / 0.3241 |
| map_forest | zloze_sol@16,8 | 0.00 / 0.00 / 1.0000 | 1.67 / 0.00 / 0.9767 | 5.04 / 4.97 / 0.7411 | 6.36 / 5.21 / 0.7400 | 0.1589 / 0.1600 |

`WEB_COMPARE_SWAP_LABEL=<label>=<key>` draws another key: 89 of 94 swaps fail in both
qualities (the four mines, four metals, `owce` / `lama` / `bydlo`, the llama, horse, sheep and cattle
deposits as sheep or cattle, `fort` / `posterunek`). The five that pass are the copper mine drawn as
the iron mine and back, on a hill, a mountain and a wooded hill: the web builds both with
`buildKopalnia` (`render/robloxImprovements.ts:400`, `:418`), so there is nothing to see. The data
test `mine_keys_keep_their_layer_and_only_copper_and_iron_share_a_model` checks the layer of each
mine key.

**The farm and the sheep of `hills`.** The page did not call `hideDecorAtHex` for improvements,
only for terraces, and the Rust side of the test followed it, so the farm stood inside the solid of its
hill (54 px of it left in medium; without it SSIM 0.9366 / 0.9400). The game hides that solid, and so
does the port (`view/decor_hide.rs`). Now `entry.ts` runs the whole `syncImprovementDecorForHex`
and the test takes the hidden set of the port; without the farm the ROI has 0.6765 / 0.6623. The
sheep of that scene stand under a cloud (6 px differ in medium, 15 in high); `map_hills`
owce@15,8 catches them.

Not drawn by the port at all: the `wyrab` marker of a clearing in progress
(`spawnClearingMesh`, `main.ts:16958-16973`). The frame DTO has no field for it. The model itself is
judged here as an improvement layer, which builds the same group.

## Battle board (R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224)

The empty tactical battle (units: next section). `battle_entry.ts` runs the real
`BattleScene` of the pin: `new BattleScene(opts)` with two empty armies, with its HTML
interface in the page. No code of the class is copied or replaced; the page only stands in
for the browser:

- `requestAnimationFrame` queues the callbacks, so `_startLoop` (`battleScene.ts:9245`)
  runs exactly the frames asked for, with time 0; the picture is its last frame;
- the camera moves by real `wheel` / `keydown` events (`script` of `scene.json`), the Rust
  side sends the same to `BattleView`, frame by frame;
- `import.meta.glob` (icons of the interface, Vite only) is an empty table in `battle.js`,
  the second bundle of `build-web.sh`.

The Rust side is the path of the window: `civ-engine` makes the terrain (request `battle`
of `engine_inputs`), then `battle_view_inputs`, `build_battle_scene_with_units_fort` and
`render_battle_field`. Both sides get only the same `BattleOpts`. Before the picture the
page compares, and fails on any difference:

| data | what |
|---|---|
| tiles | all 10 608 kinds, web generator against `civ-engine` |
| settings | background, fog, tone mapping, shadow map, antialiasing, the four lights, the sun shadow camera |
| objects | every drawn mesh in traverse order: vertices, instances, shadow flags, `renderOrder`, material, colour, opacity, `depthWrite`, hash of the matrices and instance colours (10 621 - 14 135 per scene) |
| camera | 8 points, at most 0.1 px, at the start and after the script (measured: 0) |
| draw order | `checkDrawOrder` (`draw_order.ts`, shared with `entry.ts`) |

| scene | board | camera |
|---|---|---|
| `battle_field` | meadow, forest, river (`laka` + `las` + `rzeka`), 1920 × 1200 | the start camera of the web |
| `battle_desert` | `pustynia`, 1280 × 800 | wheel −1800 |
| `battle_siege` | `rownina`, Roman stone wall, gate, towers, city, deploy zone, 1280 × 800 | wheel −1300, `A` for 8 frames, `W` for 4 |
| `battle_field_near` | as `battle_field`, 1280 × 800 | wheel −2100 |

**Antialiasing.** The battle has its own renderer, `antialias: true` (`:3413`), and reads
no quality setting. The port drew it with the MSAA of the map quality, i.e. without any
below `high`. Now `render_battle_field_texture` takes `GpuContext::antialiased`: the Rust
frames of medium and high are the same bytes, and the reference has 4 samples in both
(`reference.mjs`). MAE / BAD% / SSIM of the frame, `WEB_COMPARE_BATTLE=aliased` = before:

| scene | before, medium | now, medium | before, high | now, high |
|---|---|---|---|---|
| `battle_field` | 0.64 / 0.12 / 0.9470 | 0.40 / 0.00 / 0.9715 | 0.46 / 0.11 / 0.9604 | 0.18 / 0.00 / 0.9895 |
| `battle_desert` | 0.95 / 0.20 / 0.9205 | 0.47 / 0.01 / 0.9732 | 0.75 / 0.29 / 0.9156 | 0.21 / 0.01 / 0.9824 |
| `battle_siege` | 1.30 / 0.34 / 0.9451 | 0.79 / 0.03 / 0.9753 | 0.95 / 0.31 / 0.9486 | 0.32 / 0.02 / 0.9852 |
| `battle_field_near` | 0.70 / 0.14 / 0.9497 | 0.30 / 0.01 / 0.9901 | 0.61 / 0.14 / 0.9428 | 0.17 / 0.01 / 0.9913 |

("before, high" is the picture without MSAA against the high reference; the port had MSAA
at `high` already.)

Worst ROI:

| scene | medium, frame | worst ROI | high, frame | worst ROI |
|---|---|---|---|---|
| `battle_field` | 0.40 / 0.00 / 0.9715 | tile-river 1.04 / 0.00 / 0.9135 | 0.18 / 0.00 / 0.9895 | frame 0.54 / 0.00 / 0.9535 |
| `battle_desert` | 0.47 / 0.01 / 0.9732 | shadow:rock 1.36 / 0.13 / 0.9752 | 0.21 / 0.01 / 0.9824 | grass 0.50 / 0.00 / 0.9772 |
| `battle_siege` | 0.79 / 0.03 / 0.9753 | grass 1.42 / 0.00 / 0.9332 | 0.32 / 0.02 / 0.9852 | shadow:tower 1.25 / 1.25 / 0.9578 |
| `battle_field_near` | 0.30 / 0.01 / 0.9901 | shadow:crown 2.82 / 1.88 / 0.9704 | 0.17 / 0.01 / 0.9913 | shadow:crown 2.45 / 2.19 / 0.9744 |

ROIs: per kind of element the object nearest to the middle of the frame, by geometry only;
objects smaller than 8 px (shadows: 24 px) are left to a closer scene. `shadow:*` is measured
on the shadow layer, in medium too: the battle always has shadows.

The camera of `battle_siege` looks at the wall from the field: with the wall in the middle of
the frame a tower hides the portcullis (without the gate 77 pixels change there, 3175 here).
The ROI that depends most on this camera is `shadow:tower` in medium: SSIM 0.8667-0.9408 over
the 19 cameras tried, 9 of them below 0.90; this one has 0.9408 (high 0.9578). The shadow has the
same outline on both sides. What differs is the gap between the tiles (0.5 % of a tile, about
0.2 px): the rasterisers sample it differently and the shadow layer amplifies it, so one light
line in a black 8 × 8 window takes the SSIM of that window to about 0.

Negative tests (Rust frame only), the lowest SSIM or highest MAE of the ROI that fails,
medium / high:

| left out (`WEB_COMPARE_DROP_LABEL`) | scene | fails by |
|---|---|---|
| `tile-plains`, `tile-rock` | `battle_desert` | 81.40 / 81.55 MAE, 26.73 / 26.87 MAE |
| `tile-forest` | `battle_field_near` | 11.00 / 10.87 MAE |
| `water` | `battle_field` | tile-river 9.28 / 8.82 MAE |
| `crown`, `trunk` | `battle_field_near` | 54.52 / 54.53 MAE, SSIM 0.8737 / 0.8723 |
| `hill`, `shrub` | `battle_desert` | SSIM 0.6267 / 0.6279, 0.6792 / 0.6793 |
| `rock`, `pebble`, `bush` | `battle_desert` | SSIM 0.3602 / 0.3585, 0.0497 / 0.0500, 0.0273 / 0.0274 |
| `grass` | `battle_desert`, `battle_field_near` | SSIM 0.7913 / 0.7913, 0.7779 / 0.7836 |
| `margin`, `frame`, `ground` | `battle_field` | 65.95 / 66.10 MAE, 18.37 / 18.26 MAE, SSIM 0.5394 / 0.5394 |
| `wall`, `gate`, `tower` | `battle_siege` | SSIM 0.6245 / 0.6300, 0.3937 / 0.3950, 0.6542 / 0.6570 |
| `house`, `gable`, `flat-roof` | `battle_siege` | SSIM 0.8164 / 0.8196, 0.1012 / 0.1065, −0.0241 / −0.0277 |
| `zone-light`, `zone-tiles` | `battle_siege` | zone-player 9.93 / 9.82 MAE, 11.80 / 11.68 MAE |
| `zone-enemy`, `zone-enemy-grey`, `zone-line` | `battle_siege` | 19.72 / 19.91, 9.24 / 9.06, 14.14 / 14.70 MAE |

| `WEB_COMPARE_BATTLE` | `battle_field` | `battle_desert` | `battle_siege` | `battle_field_near` |
|---|---|---|---|---|
| `palette` | fails | fails | fails | fails |
| `no-shadow` | passes (no shadow ROI) | fails | fails | fails |
| `no-fog` | fails | passes | passes | passes |
| `first-fog` (0.012) | fails | passes | fails | passes |
| `no-tone` | fails | fails | fails | fails |
| `background` | fails | passes | passes | passes |
| `no-fill` | passes | passes | passes | passes |
| `aliased` | fails | fails in medium | fails | passes |

What the picture does not catch, the data comparison does (`WEB_COMPARE_BATTLE_DATA=1`
keeps it on in a negative test):

- the fill light (0x8090c0 × 0.30): without it the Rust frame changes by a mean of
  0.19-0.81 levels, far below the thresholds. `settings` fails, and
  `battle_lights_match_the_web_battle_scene` (`tests/gpu_battle_lights.rs`) checks what the
  shader gets;
- the fog in the close scenes: with the camera 8-21 units away the density 0.005 mixes in
  about 1 % or less in the middle of the frame; `settings` fails;
- the floor under water (`tile-river` and `tile-ford` fail in medium only) and under the
  trees at the start camera: `objects` fails;
- a trunk is almost hidden by its crown (ROI SSIM 0.87).

`brickRed` (city with `mury`: the stone wall in 0x8b3a2a, `siegeWall.ts:1218-1224`) is in
`SiegeWallOpts`; `battle_siege` compares its colours with the web `buildSiegeWall`. The
window does not get it yet: `BattleFortDto` has no field for it.

## Fog reveal scenes (R-CLAUDE-R3D-D1-MGLA-ODSLONIETY-LAD-20261230)

The two `setFog` options of the web `refreshFog` (`main.ts:13489-13494`, pin
`07d2fbd72`), drawn by `tests/gpu_web_compare/reveal.rs` through the path of
the window (`RenderLayersDto` → `FrameInputs` → `MapScene::apply`). Both frames
hold revealed and unknown hexes at once.

- `reveal_land` (`landReveal`, the dev key `M`): every non-sea hex is explored,
  sea hexes stay unknown, the ocean plane, the frame bars, `palette.deepOcean`
  and the scene fog are on and every ribbon is whole;
- `reveal_rivers` (`riverRevealKeys`, the start circle): the ribbons show over
  unknown hexes of the circle and stay hidden outside it, the backdrop is hidden.

18 ROI per scene: `ocean@q,r` (3 sea hexes), `edge_visible_explored`,
`edge_explored_unknown`, `river@q,r` and `mouth@q,r` (also the ones both
renderers must leave undrawn). Measured 2026-12-31:

| scene | medium: MAE / BAD% / SSIM, worst ROI SSIM | high: MAE / BAD% / SSIM, worst ROI SSIM |
|---|---|---|
| reveal_land | 0.12 / 0.12 / 0.9934, 0.9751 `river@8,9` | 0.30 / 0.02 / 0.9928, 0.9752 `river@8,9` |
| reveal_rivers | 0.06 / 0.04 / 0.9981, 0.9810 `river@8,9` | 0.10 / 0.00 / 0.9980, 0.9635 `river@8,6` |

**Data comparison** (`checkRevealData` of `entry.ts`): `scene.json` `revealData`
of the Rust frame against the web scene after `setFog`, all exact: the drawn
terrain instances per hex, the number of backdrop meshes, the background colour,
the presence of the scene fog and the drawn index array of every river ribbon,
element by element (an index count alone would accept other segments of the same
length).

Negatives (`WEB_COMPARE_REVEAL`, `WEB_COMPARE_NO_RIVERS`; the data comparison
is off in them, `WEB_COMPARE_REVEAL_DATA=1` keeps it on), medium:

| negative | scenes | ROI | with `WEB_COMPARE_REVEAL_DATA=1` |
|---|---|---|---|
| `WEB_COMPARE_REVEAL=off` (the Rust frame without the reveal) | both | FAIL: 13 of 18 (land), 2 of 18 (rivers) | FAIL: 219 and 1 differences |
| `WEB_COMPARE_REVEAL=no-ocean` (no ocean plane and bars, `FOG_HIDDEN_COLOR`, no scene fog) | `reveal_land` | FAIL: 4 of 18 | FAIL: 3 differences |
| `WEB_COMPARE_REVEAL=no-plane` (only the ocean plane dropped) | `reveal_land` | **PASS** | FAIL: `backdrop meshes: web 5, Rust 4` |
| `WEB_COMPARE_NO_RIVERS=1` (no ribbon) | both | FAIL: 13 of 18 (land), 6 of 18 (rivers) | FAIL: 8 and 1 differences |

`no-plane` passes the ROIs: the ocean plane and `palette.deepOcean` behind it
have nearly one colour (`ocean@*` MAE 6.0-6.7, limit 8). Only the data
comparison sees it; it is on in every normal run.

## Battle units (R-CLAUDE-R3D-D1-SCENA-BITWA-JEDNOSTKI-20261225)

The board above with two armies. `battle.rs` names only the type, owner colour, HP, morale
and ammunition of each unit (`armies`); everything else each side finds by itself:

- web: `new BattleScene(opts)` places and builds the units (`_placeUnits`,
  `battleScene.ts:5276`, `_placeSiegeDefenders`, `:4442`); morale and ammunition are set on
  the unit and drawn by `_updateMoraleBar` / `_updateAmmoBar`; a unit with `place` is put
  there by `_moveDeployUnit`; a step is `_doMove`, a blow `_doMeleeAttack`;
- Rust: `civ-engine` places the units and gives their turns (`engine_inputs`),
  `build_battle_scene_with_units_fort` draws them, `BattlePlayback` plays the steps and
  blows and `billboard_all` turns the bars, all as in the window
  (`src-tauri/src/gpu3d/battle.rs`: `show`, `play`, `drawn`).

**One moment.** The orders start at whole frames of 16 ms and both sides stop at `now` of
the scene: the page feeds the class loop frame by frame through its own clock, Rust calls
`play_until` for the same frames. No random number touches the picture: the battle does not
start by itself, and the hit roll (`Math.random`, `:8960`) falls 150 ms into a blow, after
`now`. The other calls are sound.

| scene | shows |
|---|---|
| `battle_units` | 12 units of 12 types, both sides, bars from full to 5 %, a shooter without ammunition, a commander (the web draws no mark on it) |
| `battle_units_siege` | the wall of `battle_siege`: defenders on the walk and behind it, ram, archer and swordsman in front |
| `battle_units_move` | hills, 592 ms: steps 32-160 ms old, onto a hill, from hill to hill and on the flat, one unit turned to the side |
| `battle_units_attack` | 864 ms, the player defends: blows 48, 112 and 144 ms old, going out and coming back |

Before the picture the page compares every unit: cell, position, turn, scale, matrices of
the model and the bars, width, place, visibility and colour of the three bars, and the side
colour, at most 1e-6 (measured: 7e-18); and, as on the empty board, every drawn object, now
also with the hash of its vertices, metalness, roughness, emissive colour, side and flags.
11 041 - 12 614 objects are equal.

MAE / BAD% / SSIM:

| scene | medium, frame | worst unit ROI | high, frame | worst unit ROI |
|---|---|---|---|---|
| `battle_units` | 0.34 / 0.11 / 0.9924 | bars@16 4.63 / 9.97 / 0.9477 | 0.21 / 0.10 / 0.9936 | bars@16 4.58 / 9.76 / 0.9480 |
| `battle_units_siege` | 0.28 / 0.06 / 0.9942 | bars@13 4.37 / 8.47 / 0.9584 | 0.13 / 0.05 / 0.9960 | bars@13 4.22 / 8.12 / 0.9599 |
| `battle_units_move` | 0.26 / 0.06 / 0.9941 | bars@22 3.68 / 5.28 / 0.9240 | 0.14 / 0.06 / 0.9957 | bars@23 4.12 / 9.46 / 0.9331 |
| `battle_units_attack` | 0.27 / 0.04 / 0.9935 | bars@22 3.77 / 4.69 / 0.9327 | 0.12 / 0.04 / 0.9957 | bars@21 3.00 / 5.86 / 0.9668 |

ROIs: `unit@<id>` (model), `bars@<id>` (frame and three bars) and `flag@<id>` of every unit
whose part is whole in the frame. A bar is about 2.5 px high, so the differences there are
its slanted edges; they are the narrowest margin (BAD% 9.97 of 12).

Negative tests (Rust frame only), ROIs that fail and the lowest SSIM among them, medium /
high the same number of ROIs:

| test | `battle_units` | `_siege` | `_move` | `_attack` |
|---|---|---|---|---|
| `WEB_COMPARE_DROP_LABEL=unit@<id>` | 21: 0.62, 16: 0.40 | 11: 0.44, 25: 0.53 | | |
| `=hp@22`, `=flag@25`, `=frame@11` | 0.84, 0.63, 0.82 | | | |
| `WEB_COMPARE_BATTLE=wrong-side` | 25 (flag MAE 30-39) | 11 | 14 | 14 |
| `=wrong-facing` | 26, 0.21 | 12, 0.28 | 16, 0.38 | 15, 0.30 |
| `=flat-bars` (not turned to the camera) | 32 | 14 | 17 | 15 |
| `=other-moment` (48 ms earlier) | | | 16, -0.10 | 12, below 0 |
| `=wrong-hp` (0.4 of the bar) | 11, 0.83 | 4, 0.86 | | |
| `=wrong-morale` (0.4 of the bar) | 11, 0.80 | | | |
| `=wrong-ammo` (the rest for the fill) | 6, 0.83 | | | |
| `=wrong-owner` | 1, 0.89 | | | |

What the picture does not catch well, the data comparison does (`WEB_COMPARE_BATTLE_DATA=1`:
all of them fail there):

- the owner colour of the models: it is a small part of a figure and only one ROI fails, by
  a hair (0.8882 of 0.90); `objects` fails;
- a small error of a bar: 0.4 of the ammunition bar fails by a hair too, less passes;
  `units` compares the width to 1e-6.

Not here: death, damage, projectiles, engines, orders and selection have their own topics.
The web takes a dead unit away at once (`_startFade` -> `_removeUnitFromScene`, `:9910`);
nothing fills `fadingUnits`, so `_tickFades` never dims anything.

## After a march, under the fog (R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225)

`fog_sight`, `stack_moved`, `unit_embarked` and `city_entered` show the frame of the
game after a march order. `scene.json` `sessionMove` holds only the state before the
order (units, cities, wonders, order); each side computes the rest with its own rules:
sight and fog, stack representatives and their vitals, the path, embarking, the reach.
The page (`session_move.ts`) compares its results with those of the port
(`engine_inputs`, `session_move`) and fails on any difference. The Rust frame goes through
`FrameInputs` / `MapScene`: the frame before the order, the glide of the whole stack, the
frame after it, then the batches of the window. The window itself does not draw the
medallions, the `×N` badges and the band of a general yet (ZADANIA-DZIALOW, D1-27); here
they come from the same `gpu` functions. Sizes: 1280 × 800, `fog_sight` 1920 × 1200.

What the web draws on a hex, by fog state (pin `07d2fbd72`, `gra/src`):

| object | visible | explored | unknown | source |
|---|---|---|---|---|
| forest, jungle | 1 | 0.175 | no | `render/scene.ts:3307-3329`, `render/fogDim.ts:16-26` |
| own city, outline, badge | 1 | 1 | 1 | `render/cities.ts:740-748` |
| foreign city, outline, badge | 1 | no | no | `render/cities.ts:749-762`, `main.ts:13082-13086` |
| wonder, own or foreign | 1 | no | no | `render/wonderRenderer.ts:114-123` |
| own unit, own garrison | 1 | 1 | 1 | `game/visibility.ts:327-336` |
| foreign unit | 1 | no | no | `game/visibility.ts:334` |
| foreign garrison | no | no | no | `game/visibility.ts:333` |
| plate, medallion, `×N` | as the token | | | children of the token, `render/units.ts:6228-6307` |
| shadow of a forest or jungle (high) | yes | yes | no | `castShadow` `render/scene.ts:1884`, `:1896`; the clump keeps its matrix, `:3315-3329` |
| shadow of an own city (high) | yes | yes | yes | `render/cities.ts:740-748` |
| shadow of a foreign city or a wonder (high) | yes | no | no | an invisible group casts nothing; `castShadow` `render/wonderModels.ts:38`, `:49`, `:59` |
| shadow of a unit | no | no | no | `castShadow` never set in `render/units.ts` |

**Explored without ground.** `setFog` repaints only the hexes that enter or leave
`visible` (`scene.ts:3561-3572`). A hex known from the march alone
(`computeVisibleAlongPath`) never does, so on both sides it stays black, like an unknown
one, while its forest is drawn dimmed. In `fog_sight` those are 8,4 (jungle) and 7,8
(hidden unit); the explored hexes 5,8, 6,5, 6,7 and 7,4 were visible before the order and
have their dimmed ground.

An object that is drawn at all is never dimmed, except forests, terrain and the map
objects of `fog_objects`. An own city or unit always sees its hex, so its last two
columns cannot come up in a game: `tests/fog_object_states.rs` checks every cell of the
table as data, `fog_sight` has a ROI for each cell the rules can produce.

After a move (`main.ts:44084-44194`, `render/units.ts`):

| | what stays | where |
|---|---|---|
| stack | one token: the strongest fighting unit, whichever got the order; `×N` and the plate of the whole stack hang on it, the others are hidden | `game/stack-leader.ts:26-41`, `units.ts:6266-6307` |
| general | the band of seven hexes follows to the new hex | `units.ts:6915-6932` |
| forest | none under a displayed unit, back again on the hex it left | `main.ts:14554-14562`, `scene.ts:3164-3170` |
| on water | the token is built again: figure × 0.78, raised by 0.10, in a boat | `units.ts:5709-5757`, `:6120-6151` |
| in a city | token × 1.22, raised by 0.28 and 0.38 in front of the centre | `units.ts:5982-6002` |

**Group order.** `_applyCityTokenStyle` sets `renderOrder = 55` on the token *group*. three
passes it to the children as `groupOrder`, which its render lists compare before
`renderOrder` (`WebGLRenderer.projectObject`); groups inside the token (plate, badge row,
stars) start again at 0. The siege marker (80) and its camps (85) are the only other groups
with an order (`siegeMarker.ts:107`, `:208`). So the rings and the `×N` badge of a unit in a city are drawn over
everything transparent: its own plate, the badge and the outline of the city, the reach
discs. The port knew only `renderOrder`; before the fix the web drew 25 overlapping pairs of
`city_entered` in another order and the ring was missing over the badge of the city. Now
`MeshBatch::group_order` holds it.

**Depth without a depth test.** The badge of a city has `depthTest: false` and the default
`depthWrite: true`. WebGL writes no depth while `DEPTH_TEST` is disabled, wgpu does, so the
badge still hid the ring after the fix of the order. The mesh pipeline now writes depth only
with a depth test. ROI `ring_on_badge@11,7` measures both (SSIM before / after: medium
0.8755 / 0.9933, high 0.9383 / 0.9978; in high the order is caught by `drawOrder`, the depth
by `no_depth_test_writes_no_depth` of `tests/gpu_materials.rs`).

ROIs: `<object>@q,r[:<fog state>][:hidden]`; `:hidden` = the web draws nothing there. The
box comes from the same state with the fog off. In high also `shadow:<forest|city|wonder>@q,r`
on every hex with ground, with `:hidden` for an object the fog hides. A hex without ground
has no shadow ROI: nothing there receives a shadow, so it could not fail;
`shadow_casters_in_every_fog_state` of `tests/fog_object_states.rs` checks the casters of
every cell of the table instead. No ROI on the digits of the power box ("Fonts").

MASKED, MAE / BAD% / SSIM (2026-12-25):

| scene | ROIs medium / high | medium | worst ROI | high | worst ROI |
|---|---|---|---|---|---|
| fog_sight | 41 / 50 | 0.12 / 0.07 / 0.9943 | unit@11,6:visible 0.98 / 0.35 / 0.9619 | 0.16 / 0.02 / 0.9960 | unit@12,7:visible 1.58 / 0.00 / 0.9703 |
| stack_moved | 17 / 19 | 0.28 / 0.25 / 0.9852 | plate@12,7 1.30 / 2.32 / 0.9185 | 0.30 / 0.11 / 0.9882 | stack@12,7 4.15 / 2.92 / 0.9449 |
| unit_embarked | 8 / 8 | 0.35 / 0.18 / 0.9926 | stack@13,7 3.79 / 3.48 / 0.9542 | 0.28 / 0.07 / 0.9937 | stack@13,7 4.43 / 3.53 / 0.9459 |
| city_entered | 19 / 21 | 0.57 / 0.28 / 0.9863 | stack@11,7 4.39 / 3.81 / 0.9325 | 0.46 / 0.15 / 0.9871 | stack@11,7 4.97 / 3.69 / 0.9295 |

Negatives: `WEB_COMPARE_DROP_LABEL=<object>@q,r` leaves out one object,
`WEB_COMPARE_MOVE=<mode>` breaks a rule (list in `tests/gpu_web_compare/session_move.rs`).

| what | fails by (SSIM medium / high) |
|---|---|
| `undimmed` | `forest@6,5` 0.7445 / 0.7530, `forest@7,4` and `forest@8,4` (jungle) 0.7190 / 0.7201 and 0.7329 / 0.7277 |
| `fogless` | every `:hidden` ROI (18 / 20), 0.03-0.62; in high `shadow:wonder@5,8` 0.1496, `shadow:city@6,7` 0.5332 |
| `no-cast` (high only) | every other `shadow:` ROI of `fog_sight`: forests 0.7862 (`14,7`, a faint shadow in the web too) and 0.6260, jungles 0.5428 and 0.5571, `wonder@13,5` 0.2641, cities 0.3944 and 0.4268 |
| any object left out | its own ROI, at most 0.8889 (`city@11,7`, behind the unit); an outline (one pixel wide) by `drawOrder` only (`webOnly` 2) |
| `no-boat` | `unit@13,7` 0.4210 / 0.4381 |
| `×N` left out | `stack@…` 0.37-0.46 |
| `mover` | `unit@12,7` 0.5848 / 0.6015 |
| `forest-kept` | `unit@12,7` 0.7824 / 0.7587 |
| `behind` | `unit@11,7` 0.4352 / 0.4501, `city@11,7` 0.3091 / 0.3176 |
| `flat-order` | `drawOrder`: 25 wrong pairs in both |

Not covered: the web repaints the badge of a foreign city a move has just revealed only at
the next `syncStatChips` (`syncUnitsRender` runs before `applyFogVisibility`,
`main.ts:13502-13503`, `cities.ts:643-656`), so it lacks its badge until the next sync; the
port draws the badge at once. The scenes have no such city.

## Every unit (R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230)

`unit_set_a` to `unit_set_e` (`tests/gpu_web_compare/unit_sets.rs`) show the map token of all 75
rows of `units.json` and of the civilians `Osadnik` and `Robotnik`, one per hex, on bare meadow
(the galley on shallow water), 14-16 per scene, owners 0 / 1 / 2 in turn. Both sides go through
the unit renderer of the map (`UnitRenderer.sync`, `MapUnitRenderer::sync`). The older unit scenes
showed 13 of them.

**The web model.** `buildUnitModel(cat, ownerColor, typeId)` gives every one of the 77 its own
model; no unit falls back to a model shared by its category, and `applyCultureOverrides` adds
nothing to a unit of the game. The nearest to "the same model in another culture" are the chariots of
`decorateChariot`: the Mycenaean and the Shang one share all geometry and differ by materials.

**Data test.** `tests/unit_catalog.rs` compares each token of the port with the model the web
`sync` builds at the pin, for two owners: per mesh the vertices, triangles, hash of the vertex data
and of the world matrix (bit for bit) and the material. The list of units comes from
`rust-port/engine/data/units.json`: a new row fails until the reference is generated again
(`tests/fixtures/unit_catalog/README.md`) and the unit has a place in `UNIT_SETS`. The builders
that set a position on their own group (`buildWlocznikBrazOpus5`, `buildMiecznikBrazOpus5`) lose it
on both sides: `sync` writes the position of the token there.

**ROIs.** 160, on the model alone:

- `<unit>`: the box of the model below its stat plate, whole 8 x 8 SSIM windows. The bars of the
  plate are left out: in the third row their edges lie on pixel centres, and SwiftShader and
  lavapipe round them apart (with them the ROI of six correct units had SSIM 0.836-0.900);
- `<unit>#owner`: the window (16 x 16 to 8 x 8 px) with the most pixels that follow the owner
  colour, found by drawing the tokens in black and in white;
- `<unit>#<other unit>`: the window where the Mycenaean, Shang and Egyptian chariots differ most
  from each other.

| scene | medium, frame | worst ROI | high, frame | worst ROI |
|---|---|---|---|---|
| `unit_set_a` | 0.38 / 0.30 / 0.9835 | Wojownik z mieczem i tarczą 0.95 / 1.35 / 0.9254 | 0.57 / 0.07 / 0.9885 | Wojownik#owner 4.60 / 0.00 / 0.9315 |
| `unit_set_b` | 0.38 / 0.30 / 0.9839 | Hastati#owner 0.85 / 1.56 / 0.9623 | 0.57 / 0.07 / 0.9887 | Piechota induska#owner 4.72 / 2.34 / 0.9432 |
| `unit_set_c` | 0.38 / 0.29 / 0.9836 | Triari#owner 0.68 / 0.78 / 0.9337 | 0.56 / 0.07 / 0.9887 | Hu Ben Wei (Gwardia Tygrysa)#owner 3.78 / 1.56 / 0.9350 |
| `unit_set_d` | 0.38 / 0.29 / 0.9830 | Oszczepnik#owner 4.60 / 0.00 / 0.9410 | 0.54 / 0.07 / 0.9883 | Łucznik nubijski 2.28 / 0.08 / 0.9249 |
| `unit_set_e` | 0.21 / 0.20 / 0.9893 | Rydwan sumeryjski#owner 0.58 / 0.39 / 0.9413 | 0.60 / 0.06 / 0.9889 | Konnica#owner 4.04 / 0.00 / 0.9449 |

**Negative tests** (Rust frame only; ring and plate stay): `WEB_COMPARE_DROP_LABEL=<unit>`,
`WEB_COMPARE_SWAP_LABEL=<unit>=<other unit>`, `WEB_COMPARE_OWNER_LABEL=<unit>=<owner id>`; the last
two take several units separated with `;`, which is how the table was measured (the ROIs of two
units never overlap). A swap is with every other unit of the same `categoryOf` category (Falanga
with Hastati, the scout with Wojownik, the two civilians with each other; the galley has no
other ship), an owner is each of the seven other colours of `OWNER_COLORS`.

| negative | cases | caught, medium | caught, high |
|---|---|---|---|
| model missing | 77 | 77 | 77 |
| model of another unit of the category | 677 | 677 | 677 |
| colours of another owner | 539 | 538 | 503 |

The swaps closest to passing are the chariots of the third ROI: the Shang one drawn as the
Mycenaean one has MAE 9.34 in medium and 13.43 in high there (limit 8), while its other ROIs pass.
The 37 owner colours that pass are on units with few owner pixels; 21 of them are orange or pink.
For every unit at least 3 of the 7 wrong colours fail in each quality, and
`a_wrong_unit_owner_or_culture_is_a_difference` of the data test catches all of them.

## City walls (R-CLAUDE-R3D-D1-SCENA-MIASTA-MURY-20261230)

Which model a city gets (`render/cities.ts:232-250` at pin `07d2fbd72`; `wallKind` from the built
buildings, `main.ts:2961-2965`, `game/city-fortification.ts:29-35`; era `main.ts:2949`; level
`main.ts:2956-2959`). Rust: `build_settlement_model_for_style` / `city_variant`
(`models::cities::renderer`), the same rule.

| era | civilisation | `wallKind` | web model | scene with it |
|---|---|---|---|---|
| 1 | any | `none` | `buildMiastoKamien(level)` | `cities`, `cities-size` |
| 1 | any | `stone`, `palisada` | `buildMiastoKamien(level, {mur})`: one Biskupin wall for both | `walls_stone_age` |
| 2, 3+ | not Rome (Greece and every other) | `none` | `buildMiastoBrazGrecja` | `cities-size` |
| 2, 3+ | not Rome | `stone` | Cyclopean wall | `walls_greek` |
| 2, 3+ | not Rome | `palisada` | Biskupin wall (`buildPalisadaWal`) | `walls_greek` |
| 2, 3+ | Rome | `none` | `buildMiastoBrazRzym` | `cities-size` |
| 2, 3+ | Rome | `stone` | agger (`walAgger`) | `walls_rome` |
| 2, 3+ | Rome | `palisada` | Biskupin wall | `walls_rome` |

`tests/city_walls_web_parity.rs` compares 540 port models with the web ones bit for bit (every
combination of era, civilisation, two owner colours, wall and level 1..10; fixture
`tests/fixtures/city_walls`).

The three scenes hold six cities each (two wall kinds in the three size phases), owners with civ
colours, no stat badges. The Rust frame goes through `view::CityInputs` from `owners[]` / `cities[]`
DTOs. ROIs: `city@q,r`, `wall@q,r#0..2` (left, front and right sector of the wall), `owner@q,r#<i>`
(one SSIM window around the parts in the owner colour); at high also `shadow:city@q,r`.

| scene | FULL | MASKED | worst ROI | result |
|---|---|---|---|---|
| walls_stone_age, medium | 0.17 / 0.08 / 0.9865 | 0.17 / 0.08 / 0.9865 | wall@11,6#0 0.37 / 0.41 / 0.9720 | PASS |
| walls_greek, medium | 0.17 / 0.10 / 0.9870 | 0.17 / 0.10 / 0.9870 | owner@9,8#0 0.62 / 0.56 / 0.9262 | PASS |
| walls_rome, medium | 0.17 / 0.07 / 0.9866 | 0.17 / 0.07 / 0.9866 | owner@11,6#0 0.65 / 0.00 / 0.9479 | PASS |
| walls_stone_age, high | 0.53 / 0.01 / 0.9862 | 0.53 / 0.01 / 0.9862 | wall@10,8#1 1.27 / 0.00 / 0.9597 | PASS |
| walls_greek, high | 0.51 / 0.01 / 0.9873 | 0.51 / 0.01 / 0.9873 | owner@10,6#0 5.54 / 0.00 / 0.9475 | PASS |
| walls_rome, high | 0.46 / 0.00 / 0.9873 | 0.46 / 0.00 / 0.9873 | owner@10,6#0 3.68 / 0.00 / 0.9386 | PASS |

Negative tests (`WEB_COMPARE_WALLS`, Rust frame only), failing ROIs of all / cities hit of 6:

| value | scene | medium | high |
|---|---|---|---|
| `missing` | walls_stone_age | 27/30, 6 | 32/36, 6 |
| `missing` | walls_greek | 26/30, 6 | 32/36, 6 |
| `missing` | walls_rome | 25/30, 6 | 32/36, 6 |
| `stone_for_palisade` | walls_stone_age | 0/30 (one model, as the web) | 0/36 |
| `stone_for_palisade` | walls_greek | 14/30, the 3 palisade cities | 17/36, 3 |
| `stone_for_palisade` | walls_rome | 13/30, 3 | 16/36, 3 |
| `era` | walls_stone_age | 30/30, 6 | 36/36, 6 |
| `era` | walls_greek | 30/30, 6 | 35/36, 6 |
| `era` | walls_rome | 30/30, 6 | 36/36, 6 |
| `colour` | walls_stone_age | 5/30, 4 | 5/36, 4 |
| `colour` | walls_greek | 6/30, 6 | 6/36, 6 |
| `colour` | walls_rome | 6/30, 6 | 5/36, 5 |

Limit: the owner colour covers a few pixels of a model (flag, roof ridge). Some single cities stay
inside the thresholds with the complementary colour (two in `walls_stone_age`, one in `walls_rome`
high); the scene fails through the others, and the data test compares the colour of every model.

## Wonder ruins (R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230)

The ruin of every one of the 19 wonders. The web changes colours only: `grey`
(`render/wonderModels.ts:17-26` at pin `07d2fbd72`) mixes every channel of the 20 materials and of
the owner banner with the mean (`0.45 * c + 0.55 * mean`); geometry and shadow flags stay.
`ruin` = `wonderIsRuin` (`main.ts:4199-4203`): the era of the owner is past the `absolut` (6) of
the wonder. `tech.json` stops at era 3, so neither the web nor the port can reach a ruin in a game
today; the scenes set the era.

`wonder_ruins` (7 wonders), `wonder_ruins_b` (6) and `wonder_ruins_c` (6)
(`tests/gpu_web_compare/ruins.rs`, lists in `tests/wonder_ruin_sets/`), meadow, camera at
`ruins::ZOOM` 0.35 of `object_camera`. The Rust frame takes the path of the game window: the engine
(`engine_inputs`, `wonders`, `wonder_views_with_era`) gives `wonders[]` with every owner in era 3,
then in era 7; `view::WonderInputs` → `WonderRenderer::sync` → `gpu::WonderBatchCache`, which must
rebuild. The web computes the same from the same request (`entry.ts`, `sc.ruins`) on one
`WonderRenderer`. Data parity (geometry, world matrices, shadow flags, materials, placement, scene
order; bit for bit): `ruins_are_bit_identical_to_web` in `tests/wonders_web_parity.rs` with
`tests/fixtures/wonder_ruins/`. No difference of the port was found; no renderer change.

ROIs: `ruin:<id>` (the model), `banner:<id>` (the owner banner) and `accent:<id>` on a coloured
material of the body, for every wonder but `hamonga` (`ACCENTS` in `ruins.rs`: the largest mesh of
the material, for some only a part of its box). The grey of the ruin hardly changes grey stone, so
`ruin:` stays inside the thresholds when the body keeps its colours: `accent:` is the ROI that
judges the body. `hamonga` is `stone` only (no 8x8 window of it goes past MAE 4.1 in such a case,
threshold 8): its body is held by the data test `ruins_are_bit_identical_to_web` alone, its banner
by `banner:hamonga`.
Negative tests (`all` or a wonder id): `WEB_COMPARE_DROP_LABEL=<id>` (no ruin),
`WEB_COMPARE_KEEP_INTACT=<id>` (the standing wonder), `WEB_COMPARE_KEEP_BODY=<id>` (the body of
the standing wonder under the grey banner) and `WEB_COMPARE_SWAP_LABEL=<id>=<other>` or
`all=next` (the ruin of another model). With `all`, in both qualities:

- no ruin, other model: red ROIs for each of the 19 wonders;
- standing wonder: red for each of the 19 (`accent:` of 18, `banner:` of 16);
- grey banner only: red `accent:` for each of the 18 (also `banner:wyrocznia`, `banner:petra`);
  `hamonga` stays green.

No `ruin:` ROI turns red for the standing wonder or for the grey banner only. The narrowest
`accent:` ROIs of the standing wonder, MAE medium / high (threshold 8): `yerkapi` 8.67 / 8.65,
`koloseum` 8.81 / 9.91, `ziggurat` 9.25 / 9.02, `dur_sharrukin` 9.50 / 9.20. The grey changes
their `earth` / `mud` / `sand` by little, hence the small margin (the frames are deterministic).

Measured 2026-12-30 (SwiftShader / llvmpipe references):

| scene | medium: MASKED MAE / BAD% / SSIM | high: MASKED MAE / BAD% / SSIM |
|---|---|---|
| `wonder_ruins` | 0.13 / 0.02 / 0.9864 | 0.23 / 0.00 / 0.9909 |
| `wonder_ruins_b` | 0.15 / 0.01 / 0.9847 | 0.18 / 0.00 / 0.9928 |
| `wonder_ruins_c` | 0.15 / 0.02 / 0.9849 | 0.20 / 0.00 / 0.9924 |

## Quality low (R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230)

The game bundles one map quality into `renderQuality` and `mapDetailQuality`
(`bundledMapQualityPreset`, `newGameMapDefaults.ts:175-179`).
`WEB_COMPARE_QUALITY=low` draws both sides at low + low. Against medium, on the
24 x 16 scene map (web pin `07d2fbd72`):

| web | medium | low | visible here |
|---|---|---|---|
| `shadowsEnabled` (`mapRenderStyle.ts:129-160`) | off | off | no difference |
| `antialias` (`scene.ts:1625`) | off | off | no difference |
| `pixelRatioMax` (`scene.ts:1630`, `:3243`) | 2 | 1 | only on a screen with a device ratio above 1; the pages here run at 1 |
| `shadowMapSize` | 1024 | 512 | unused without shadows |
| `fogFarMul` (`scene.ts:1665`) | 0.9 | 0.72 | unused, the roblox fog replaces it (`scene.ts:3074`) |
| `robloxLite` (`mapRenderStyle.ts:119-126`) | off (on above 3000 hexes) | on | yes |
| - coast (`scene.ts:2532-2754`) | 0.038 strips with water edges | 0.028 strips, no water edges, thinner sand | yes |
| - clouds (`robloxCity.ts:278`) | 36 | 14 | yes |
| - trees, peaks, hills | instanced, not read | same | no difference |
| `setImprovementDetailQuality` (`scene.ts:1608`) | stored | stored | no difference, no builder reads it |

The CI step "Web compare at quality low" runs `terrain large rivers fog
fog_edge fog_objects cities units improvements resources villages coast shore
clouds map_forest relief_objects` with the same thresholds. The close-up scenes
hardly show the difference (a low web frame against a medium Rust frame passes
`rivers`, `cities`, `units`), so the proof that both sides are low is data:
`scene.json` `lowQuality` and `checkLowQuality` of `entry.ts` compare the
preset the web resolves and the scene graph it built (shadow lights,
antialiasing, cloud puffs, lite / full coast geometries) with what the Rust
frame drew. The web page log prints it (`lowQuality` of `web camera`).
`quality_low_of_the_scene_map_is_low` checks the port side without an adapter.

Negative tests (`WEB_COMPARE_LOW`, Rust frame only, each FAILs at the web
render): `medium` (the frame of the medium run), `full-coast`, `full-clouds`,
`shadows`, `msaa`.

## Revolt sprite of a city: `revolt`, `revolt_far` (R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230)

Five cities (three revolting, two calm; one on a hill) under the close `cities` camera and under
the game camera (`CameraController`, distance 24). Whether a city revolts is judged by the engine
(`update_revolt_grace`, `engine_inputs` kind `revolt`), and the web gets the same ids through
`getRevolt`. Stat badges, hex outlines and territory border bands of the cities are drawn on both
sides, so the flame is partly covered: by its own badge (`renderOrder` 12) and by the bands
(`renderOrder` 6, drawn over the flame, as the web writes no depth with the depth test off).
Code and ROIs: `tests/gpu_web_compare/revolt.rs`. The data test `tests/cities_revolt_web.rs`
compares size, position, scale, material and draw order with `sprite_vectors.json`, written by
running the web (`tests/fixtures/cities_revolt/gen_sprite.mjs <work-dir> [--check]`).

Two ROIs per city on the pixels of the glyph: above the badge (`revolt@q,r` / `calm@q,r`) and
under it (`cover@q,r`).

Measured with the port difference fixed in this topic (masked MAE / SSIM; worst ROI SSIM):

| scene | medium | high |
|---|---|---|
| `revolt` | 0.27 / 0.9915; 0.9866 | 0.59 / 0.9908; 0.9913 |
| `revolt_far` | 0.21 / 0.9944; 0.9879 | 0.55 / 0.9913; 0.9873 |

Before the fix the port wrote the depth of the flame quad and cut a rectangle out of the bands
behind it (`cities.ts:821-825`, `depthTest: false`): that is negative `depth-write`.

**Negative tests** (Rust frame only), `WEB_COMPARE_REVOLT=<mode>`; failing ROIs, medium and high
alike:

| negative | `revolt` | `revolt_far` |
|---|---|---|
| `none` (no flame) | 3 of 3 revolting cities | 3 of 3 |
| `WEB_COMPARE_DROP_OBJECT=1` (first flame) | 1 | 1 |
| `wrong-city` (flames over the calm cities) | 5 | 5 |
| `shift` (0.2 world units lower) | 3 | 3 |
| `scale` (0.75) | 3 | 3 |
| `on-top` (drawn over the badge) | 5 | 5 |
| `depth-write` | 3 | 2 |

A depth tested flame is not a negative: nothing in these scenes stands in front of a glyph, so it
changes no pixel (the tallest of 16 wonder models measured ends 1.25 world units above the ground);
the data test holds `depthTest: false`.

## Large maps (R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230)

One map on each side of every hex-count threshold of the web
(`mapRenderStyle.ts:50-54`), a close-up (`camDist` 9) on a river mouth:
`lite_medium_at` / `_above` (3000 / 3002 hexes, `mapDetailQuality: 'medium'`;
3001 is prime), `lite_large_at` / `_above` (8000 / 8001), `river_fast_below` /
`_at` (31992 / 32000). ROIs: the same hex boxes around the mouth on both sides.
`scene.json` `simplify` carries the coast layers (instances, strip height),
cloud puffs, river meshes and triangles of the Rust frame; `checkSimplify`
(`entry.ts`) compares them with the web scene graph, because a thinner strip or
a river batching changes no pixel that a threshold could see. The map is
`tests/fixtures/large_maps/mod.rs`; the exact neighbours N / N+1 of every
threshold are compared as data in `tests/large_map_simplify.rs`. The side
rivers of the scene maps are `tributary` / `short`, which the default river
stage does not draw, so the scenes check the merged mouths of the fast path
but not its land batch size; the data test does (`medium` side rivers).

The two main rivers are listed nearer first: the web draws opaque meshes of one
material front to back (three `painterSortStable`), the port in insertion order
(`src/gpu/draw.rs`, `draw_order_by`), and `checkDrawOrder` compares that order
for river meshes whose screen boxes overlap. The pixels do not depend on it.

Negative tests are source mutations. A threshold moved by 1, `robloxLite` or
the fast river path switched off and the land batch of 128 set to 32 each make
`large_map_simplify` fail. Scenes fail too for 3000 → 2999, 8000 → 7999 /
8001, 32000 → 32001, `robloxLite` off and the fast path off. 3000 → 3001 and
32000 → 31999 are caught by the data test only (the nearest scenes on that
side have 3002 and 31992 hexes), as is the batch size. What no check
sees (decimation, mouth dedup, `scene_build_fast`): see
`tests/fixtures/large_maps/README.md`.

## Zoom-out thresholds (R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-20261230)

The web has five levels by `t = (dist - minDist) / (maxDist - minDist)`
(`zoomLod.ts:36-48`), applied by `setZoomLod` (`scene.ts:3516-3525`):
`applyZoomGpuSettings` (`:3241-3250`, pixel ratio, shadows) and
`applyZoomLodDecor` (`:3252-3513`, decor). On every map up to 144 hexes wide
`maxDist` is 320 and `minDist` 8/3.

| level | from dist | solids, forest, jungle, dunes, oases, coast (`styledDecor`) | rivers | shadows | pixel ratio (`pixelRatioMul`) |
|---|---|---|---|---|---|
| 0 | 8/3 | on | on | preset (`high` only) | 1.0 |
| 1 | 66.13 | on | on | off | 0.85 |
| 2 | 129.6 | off | on | off | 0.65 |
| 3 | 193.07 | off | on | off | 0.5 |
| 4 | 256.53 | off | off | off | 0.35 |

`forestInst`, `forestTrunkInst`, `terrainDetailInst` and `coastDecorInst` of
`zoomLodFlags` switch nothing in the game style (`roblox`): their meshes have 0
instances (`:1804-1857`, `:1940-1985`) and the meadow decor is not built
(`DEKOR_ENABLED = false`, `:1903-1909`). Improvements, deposits, villages,
wonders, cities, units, clouds and the ocean are not gated by the level.

`zoom_<one|two|three|four>_near` / `_far` draw both sides of each threshold
(`tests/gpu_web_compare/zoom.rs`): camera distances that are adjacent `f64`
values, so the pair differs only by the switch; window 960 x 600 CSS px at
device pixel ratio 2 (`scene.json` `dpr`), so the drawing buffer is 1920x1200,
1632x1020, 1248x780, 960x600 and 720x450 from level 0 to 4. The web page bisects
the thresholds itself and compares, bit for bit, the distances and on both sides
level, shadows, pixel ratio, buffer, drawn instances per family and shadow
casters (`entry.ts` `runZoomStep`). Each `_near` web frame is reached from the
farther side, each `_far` frame from level 0. In `high` the threshold 1 scenes
also measure the sun visibility (`shadow:*` ROIs, mountains and hills).

Measured 2026-12-30 (Mesa 25.2.8), all eight scenes PASS: worst ROI SSIM
medium 0.9435 (`river` of `zoom_four_far`), high 0.9485 (`hills` of
`zoom_two_near`); frame MAE at most 0.13 medium, 0.60 high. Drawn instances
right before / after each threshold on this map, both sides equal: shadow casters (high) 1380 / 0 at threshold 1; relief solids 280 / 0,
coast 648 / 0, forest clumps 140 / 0, dunes and oases 75 / 0 at threshold 2;
rivers 8 / 0 at threshold 4.

Negatives (`WEB_COMPARE_ZOOM`): `late` / `early` (Rust thresholds 1 unit
farther / closer) and `off` (never leaves level 0) FAIL the data check;
`keep-decor` and `keep-shadows` (data check off) FAIL the block ROIs resp. the
`shadow:*` ROIs; `keep-rivers` FAILs the data check only (a ribbon is below a
pixel at level 4, no ROI sees it).

Not covered by these scenes: the window draws the relief solids and the coast at
every level (`src-tauri/src/gpu3d/scene.rs` `world_batches` takes no zoom flags,
and `terrain_pick_scene(true)` picks the solids at every level).

## Projectiles (R-CLAUDE-R3D-D1-BITWA-POCISKI-20261231)

The web battle has these projectiles (pin `07d2fbd72`, `battle/battleScene.ts`):

| projectile | web | model | flight |
|---|---|---|---|
| arrow (bows, chariot archers, a siege machine shooting a unit, everything unknown) | `projectileKind` `:1661-1671`, `makeProjectileMesh` `:1684-1773` | shaft, iron head, fletching | 380 ms, straight line + `sin(p·π)·0.6`, torso to torso (`tileTopY + 0.5`), +X aimed once at the target |
| javelin | same | longer, thicker shaft, head | same |
| pilum (Legionista, Hastati) | same | shaft, iron shank, head | same |
| sling stone | same | sphere `0.05`, 8 x 6 | same |
| wall tower shot | `_fireOneTower` `:4223-4266` | kind of the strongest ranged unit of the era | 380 ms from `(x − 0.5, 4.2, z)` |
| catapult stone at a wall | `_attackWallTile` `:7540-7568`, `_spawnCatapultBoulder` `:7571-7605` | sphere `0.32`, 7 x 7 | 700 ms, `tileTopY + 0.8` → height 1.5, arc `3.5`, no rotation |

The port has every one (`battle/dynamics.rs`, `battle/siege_towers.rs`,
`battle/playback.rs`). Two scenes show them in flight, each at its own
progress:

| scene | content, moment |
|---|---|
| `battle_shots` | arrow, javelin, pilum, sling stone and the Katapulta shot at a unit, hilly ground; 192 ms (progress 0.25-0.51) |
| `battle_shots_siege` | catapult stone at a wall tile (progress 0.46) and a tower javelin (0.51); 320 ms |

The page starts them with `_doRangedAttack`, `_attackWallTile` and
`_fireOneTower`; the port gets `Facing` + `Shot`, `Boulder` and `TowerShot`
through `BattlePlayback`, with the ammunition frame of the shot. ROIs: a
window on the tail, the middle and the head of every shaft, the box of every
stone, and the ground shadow of the catapult stone. The whole frame does not
see a projectile: with any of them left out the frame still passes and only
its ROIs fail.

Measured 2026-12-31 (masked MAE / BAD% / SSIM; worst projectile ROI SSIM):

| scene | medium | high |
|---|---|---|
| `battle_shots` | 0.28 / 0.09 / 0.9938; 0.9852 | 0.17 / 0.08 / 0.9954; 0.9857 |
| `battle_shots_siege` | 0.29 / 0.02 / 0.9912; 0.9836 | 0.12 / 0.02 / 0.9940; 0.9838 |

Negatives (every one FAILs, by ROIs; `shot-turned` cannot change the sling
stone, a sphere):

- `WEB_COMPARE_DROP_LABEL=shot@arrow:11` (`javelin:12`, `pilum:13`,
  `sling:14`, `arrow:15`, `tower`, `stone`): one projectile left out.
- `WEB_COMPARE_BATTLE=shot-turned`: turned by 90 degrees.
- `WEB_COMPARE_BATTLE=shot-flat`: without the arc (a wrong point of the path).
- `WEB_COMPARE_BATTLE=other-moment`: three frames (48 ms) earlier.
- With `WEB_COMPARE_BATTLE_DATA=1` the object comparison in the page fails too.

Data at more moments: `tests/battle_projectiles_web.rs` compares launch points,
model, position and quaternion bit for bit with vectors of the pin methods
(`tests/battle_projectiles_gen.mjs`, `--check` for drift).

## Terrain kinds: `terrain_flat`, `terrain_relief`, `terrain_water` (R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231)

One colour and one height ROI for each of the 8 `TerenBazowy` kinds, and a second colour ROI on
the relief solid of the hill and the mountain. Code and layout:
`tests/gpu_web_compare/terrain_kinds.rs`; the whole map is one ground (deep sea, or polar land in
`terrain_water`), without rivers or objects, so each test hex stands alone under the close
`object_camera` (factor 0.48).

| kind | colour (`mapRenderStyle.ts`) | surface top (`mapRenderStyle.ts`) | scene |
|---|---|---|---|
| `laka` | `0x94bf78` `:520`, shades `scene.ts:207` | 0.46 `:192` | `terrain_flat` |
| `rownina` | `0xb0ca7e` `:521`, shades `scene.ts:208` | 0.46 `:193` | `terrain_flat` |
| `pustynia` | `0xe0c88e` `:522` | 0.46 `:194` | `terrain_flat` |
| `polarny` | `0xeef2f8` `:525` | 0.46 `:197` | `terrain_flat` |
| `wzgorza` | `0x7ea872` `:523` | 0.64 `:195` | `terrain_relief` |
| `gory` | `0x9da8b4` `:524` | 0.78 `:196` | `terrain_relief` |
| `plytkie_morze` | `0x82c8e0` `:519` | 0.18 (`seaSurfaceY`, `scene.ts:2265`) | `terrain_water` |
| `morze` | `0x5594ad` `:517` | 0.18 `:190` | `terrain_water` |

`color@<kind>` is inside the top face (hill and mountain: inside the front sides of the prism, the
top is under the solid). `solid@<kind>` (hill and mountain) is a 24x16 rectangle that the front
faces of the solid cover in full (computed from the geometry, the nearest one to the middle of the
solid).

`height@<kind>` lies around the middle of the back left edge of the hex at the nominal surface top.
On every kind but the hill this is the edge of the prism, against the sea or the walls of the polar
ring. On the hill the solid covers that edge, so `height@wzgorza` lies on the summit of the solid:
it judges the height of the solid, not of the prism under it. An error of the hill prism height
alone is judged by `color@wzgorza` (measured with -0.1, -0.04 and +0.04, medium and high) and by
the exact comparison. No ROI is on the overlap of two prisms of different terrain at one height, so
the z-fighting of another Mesa cannot move a ROI.

Besides the ROIs, `checkTerrainKinds` of `entry.ts` compares exactly (tolerance 1e-5): the kinds
with ROIs against `TerenBazowy` of the web, the surface top and colour of the Rust prism of every
test hex against the web instance, and the instance matrix, triangle corners and corner colours of
the hill and mountain solids. A hex with a web solid must have a `solid@` ROI. The unit tests
`every_terrain_kind_has_a_colour_and_a_height_roi` and
`a_terrain_kind_without_roi_is_reported_missing` hold the completeness without a browser.

**Negative tests** (`WEB_COMPARE_TERRAIN`, Rust frame only; with `WEB_COMPARE_TERRAIN_ROI_ONLY=1`
the ROIs alone judge). The whole frame PASSes every one of them; only the ROIs of the broken hex
FAIL, medium and high (every terrain ROI has `cloudMask: false`, see "Cloud mask and SSIM
windows", so polar land is measured like the other kinds):

- `color:<kind>=<other>` (9 pairs, polar included) and `swap:<kind>=<other>` (9 pairs): `color@<kind>`
  (and `height@<kind>`, except `color:wzgorza`, whose height ROI is on the solid; `color` changes the
  prism and the coast only, `swap` of the hill and the mountain also fails `solid@<kind>`).
- `solid:<kind>=<r>,<g>,<b>` (vertex colours of the solid multiplied; `gory` and `wzgorza` with
  `0.5,0.5,0.5`, `0.3,0.6,0.2` and `0.85,0.85,0.85`): `solid@<kind>` (hill: `height@wzgorza` too).
  The exact comparison fails it already at `0.99,0.99,0.99`.
- `height:<kind>=±0.04` (all 8 kinds): `height@<kind>`. `±0.02` too, except `pustynia` at high (the
  exact comparison still fails it, and also `±0.01`).
- `patch:<kind>=<scale>` (flat land only): a dark deep sea hexagon, `<scale>` times the hex, on top
  of it, so only a part of the face has a wrong colour. `color@<kind>` fails; `polarny` 0.35 / 0.45:
  MAE 74.52 / 111.10 (medium), 74.60 / 111.16 (high). With the cloud mask those two passed with
  MAE 0.00-0.62. The exact comparison does not see the patch (it keeps the hex of its source), so the
  ROI alone judges, with or without `WEB_COMPARE_TERRAIN_ROI_ONLY`.
- `drop:<kind>`: the web page fails with "kinds without a colour and a height ROI".

## Breaches (R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231)

The wall after `_breachWallTile` and the gate after `_breachGate` (`battleScene.ts:7638-7801`).
The page builds the siege board and calls these two methods of the class; the port takes the
actions of the engine (`TowerDestroyed`, `WallBreach`, `GateBreach`) through `BattlePlayback`,
the path of the window.

| scene | what falls | frame |
|---|---|---|
| `battle_breach_wall` | stone wall, tiles 74, 81, 73, 82 (74 and 82 carry a tower) | 2400 × 1200 |
| `battle_breach_gate` | the gate of the stone wall | 2400 × 1200 |
| `battle_breach_palisade` | palisade, the same four tiles and the gate | 2400 × 1200 |

**The web hides the mirrored segment.** The wall group is turned by `rotation.y = PI / 2`
(`:4095`), so the local X of a segment maps to world −Z: breaching row `r` puts the rubble on row
`r` and opens the hole at about row `155 - r` (the middle of the wall is row 77.5). The port does
the same. The rows come in mirrored pairs (74 / 81, 73 / 82), so every rubble heap lies in a hole.

Besides the data comparison of the battle board (tiles before and after, every drawn object with
its vertices, material, colour and matrices — rubble count, place, turn and colour, and the hidden
parts), both sides draw the frame **before and after** the breach: in every ROI of a fallen part
(`gap@`, `tower@`, `rubble@`, `gate-gone`) at least 5 % of the pixels have to differ by more than
48, else the run fails (`assert_breach_shows`, `breachShows` of `battle_entry.ts`). The frames
before are `rust_before.png` / `web_before.png`.

The data of the breaches is also held without a browser by `tests/battle3d_dynamics.rs` and
`tests/repin3d_a3.rs` (web vectors: rubble node by node, hidden segments, towers, gate).

Measured without any change of the renderer (masked MAE / SSIM; worst ROI of a fallen part):

| scene | medium | high |
|---|---|---|
| `battle_breach_wall` | 0.36 / 0.9849; `tower@74` 0.9821 | 0.17 / 0.9901; `tower@74` 0.9845 |
| `battle_breach_gate` | 0.34 / 0.9854; `gate-gone` 0.9917 | 0.16 / 0.9907; `gate-gone` 0.9943 |
| `battle_breach_palisade` | 0.41 / 0.9843; `gap@82` 0.9755 | 0.22 / 0.9894; `gap@82` 0.9762 |

**Negative tests** (Rust frame only), `WEB_COMPARE_BATTLE=<mode>`; every one fails a ROI in
medium and high (the whole frame still passes, so only the ROIs see them):

| mode | scenes | what |
|---|---|---|
| `no-rubble` | wall, palisade | no rubble |
| `rubble-seed` | wall, palisade | the heap of the next row (another `tileJitter` seed) on the fallen tile |
| `wall-kept` | wall, palisade | the hidden segments left standing |
| `tower-kept` | wall, palisade | the destroyed towers left standing |
| `gate-kept` | gate, palisade | the gate and the hidden gate meshes left standing |

With `WEB_COMPARE_BATTLE_DATA=1` the data comparison of the page stays on and fails on the drawn
objects (checked for `rubble-seed`, `wall-kept`, `gate-kept`, `no-rubble`).

## Dimmed token of a deferred reveal (R-CLAUDE-R3D-D1-ZETON-PRZYGASZONY-20261230)

The web keeps a finished unit of the player translucent until the AI turns end
(`dimmedUnitIds`, `main.ts:14553`; `_applyDeferredDim`, `units.ts:6060-6086`:
token materials capped at opacity 0.45, plate and signs stay full). Scene
`deferred_token`: a full unit and, beside it, the same unit dimmed, one dimmed
unit of an owner at war (war ring 0.38, under the cap) and one dimmed embarked
unit (boat materials). The Rust side takes `units[].dimmed` of a frame through
`MapScene::apply`, the web side `UnitRenderer.sync(units, stack,
dimmedUnitIds)`. ROI per unit: `model@<id>` (the figure below the plate) and
`plate@<id>`. The rings are not ROIs (thin lines next to the hex edge); their
opacity is asserted on the batches.

Measured 2026-12-31 (masked frame MAE / SSIM): medium 0.11 / 0.9956, worst ROI
SSIM 0.9830 `plate@604`; high 0.34 / 0.9930, worst ROI SSIM 0.9789 `model@601`.
The whole frame passes every negative below; only the ROIs see them.

| negative (Rust frame only) | fails by (SSIM medium / high) |
|---|---|
| `WEB_COMPARE_NO_DIM=1` | `model@602` 0.8330 / 0.8323, `model@603` 0.8269 / 0.8435, `model@604` 0.8285 / 0.8374 |
| `WEB_COMPARE_DIM_PLATE=1` | `plate@602` 0.7377 / 0.7345, `plate@603` 0.6589 / 0.6545, `plate@604` 0.6338 / 0.6355 |
| `WEB_COMPARE_DROP_OBJECT=1` | `model@601` 0.4082, `plate@601` 0.2457 (medium) |

## Display scale (`hidpi_*`, R-CLAUDE-R3D-D1-EKRAN-DPR-20261231)

`hidpi_quarter`, `hidpi_half` and `hidpi_double` compare the frame of a display
with scale 1.25, 1.5 and 2: `scene.json` `hidpi.scale` sets the
`deviceScaleFactor` of the web page (`render-web.mjs`), the CSS window stays
640 x 400, both frames are the drawing buffer (800x500, 960x600, 1280x800).
One frame holds city outlines (lines), city badges, unit stat plates and yield
labels (labels), stack badge, hunger and gold icons, worker icon and badge
medallions (icons): 17 ROIs, among them the badge names alone.

Sizes are compared as data too (`checkHidpi` of `entry.ts`): the drawing buffer
and the badge canvases of the frame, and a table of 90 buffer sizes (6 device
scales x 3 quality settings x 5 zoom levels, so also above `pixelRatioMax`) and
18 badge canvas tables (6 scales x 3 badge LOD levels) that the web code
computes in the same page with `devicePixelRatio` overridden.

Two properties of the reference rasterisers, both held out of these scenes:

- **Line width.** three.js asks `gl.lineWidth(pixelRatio)` for every line.
  D3D11 (ANGLE, WebView2 / Chrome on Windows, the only bundle target of the
  game) and SwiftShader have the range 1..1, Mesa llvmpipe honours the width.
  `entry.ts` holds the width at 1 in `hidpi_*`. Without that the high reference
  draws 2 px lines at scale 2 and the line ROIs fail (SSIM 0.78-0.87).
- **Edges on pixel centres.** With the camera exactly over a hex some stat
  plate edges fall on a pixel centre; SwiftShader (medium, 4 subpixel bits)
  rounds them to another row than lavapipe (plate ROI SSIM 0.62 at scale 1.5;
  against llvmpipe the same Rust frame gives 0.98). The camera target is moved
  by 0.18 hex units and the test asserts that no plate vertex is within 0.05 px
  of a pixel centre.

CI time: the three scenes add about 27 s to the medium step and about 35 s to
the high step, about 1 min in total (measured locally on 4 shared cores with the
crate already built, not on a CI runner).

### Difference in the window (`src-tauri`), not fixed here

The window (`src-tauri/src/gpu3d`) is not measured by these scenes: it sizes the
drawing buffer itself and paints the badges itself. This section comes from
reading its code (pin 07d2fbd72 for the web), the app was not started.

**The window paints the city badge canvases at scale 1 at every display scale.**

- `src-tauri/src/gpu3d/scene.rs:415`: `CityStatChips::new(None)` (canvas sizes);
- `scene.rs:656`: the `None` scale of `city_badge_sprites` (painting);
- `scene.rs:1651`: the same `None` in the test-only `exported_labels`, so the
  window tests that compare it with `label_batches` do not notice.

`None` means scale 1 (`badge_pixel_ratio`). The web multiplies by
`devicePixelRatio` clamped to 1..3 (`cityMapStatChip.ts:149-152`, `:183-185`).
Canvas sizes of the two badges of the `hidpi_*` scenes at LOD 0:

| display scale | window | web |
|---|---|---|
| 1.25 | 174x48, 164x48 | 218x60, 205x60 |
| 1.5 | 174x48, 164x48 | 261x72, 246x72 |
| 2 | 174x48, 164x48 | 348x96, 328x96 |

Effect: the badge takes the same place on screen but its raster is upscaled, so
names and numbers are blurred. This is the state of the negative test
`WEB_COMPARE_HIDPI=canvas`, which fails the badge name ROIs (`name@*`).

The fix is in `src-tauri` and needs its own topic:

- pass the display scale (`WindowInput::ScaleFactor`, `rig.scale()`) to both
  calls and to `exported_labels`;
- give the chips the new scale after a change (`gpu3d/mod.rs:944`):
  `CityStatChips` keeps the value of `new` and has no setter
  (`cities/sync/stat_chips.rs:137`);
- check the invalidation of `badge_textures` and of the chip texture sizes: both
  are keyed by `city_map_badge_key`, which has no scale
  (`raster/atlas/keys.rs:181`), so a new scale alone keeps the old canvases. The
  web key has no scale either (`cityMapStatChip.ts:962-1012`) and the web has no
  listener for a change of `devicePixelRatio`.

**Drawing buffer size, inferred from code and not measured.**
`render_target_size` (`gpu3d/runtime.rs:285-306`) computes
`floor(physical / scale * ratio)`, the web starts from the integer
`canvas.clientWidth` (`scene.ts:1616-1620`). For 1283 px at scale 1.25 the port
gives 1283, the web probably 1282. `checkHidpi` does not cover this function
(`hidpi.rs` computes its own `buffer_size`); the same window topic should.

## Battle order arrows (R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231)

`battle_orders`, `battle_orders_preview`, `battle_orders_target` (1920 × 1200, flat meadow,
wheel −1900): the arrows of the player's orders. The page sets `playerOrder`, the Ctrl/Shift
queue and the selection and calls `_refreshQueuedOrderVisuals`; a preview comes from a real
`pointermove` on the canvas (`_updateOrderPreview`, with the move ghosts). The Rust side calls
`refresh_queued_order_visuals` / `update_order_preview`, the functions of the port. The window
does not call them: the port runs no manual battle (`SessionError::ManualModeNotPorted`).
The board, not the port, says how many arrows a scene has (one per order, and under the pointer
one per selected unit): the Rust side asserts that number and the page gets the orders whatever
the port drew.

| scene | arrows |
|---|---|
| `battle_orders` | move, attack, attack-move, each given at once and queued, and a one-tile arrow |
| `battle_orders_preview` | move preview over the arrows at rest; 11 lies exactly on its attack-move arrow |
| `battle_orders_target` | attack preview over an enemy; 11 (march to its tile) and 12 (attack) under it |

ROI per arrow, 16 × 16 px inside it: `order@<unit>:shaft`, `order@<unit>:head`,
`preview@<unit>:shaft`, `preview@<unit>:head`. A head under more than one other
layer (several arrows on one tip, a move ghost) has no ROI: removing one of them
stays within the thresholds. Besides the objects, the page compares the arrow meshes in the order
three.js drew them (colour, opacity, sort point; `arrowDraw`).

Equal depth: two arrows on each other have the same sort point; three.js draws the older object
first. The tree order of the scene has the `orderPreview` group before the arrows at rest, so
the port drew the preview below a red attack-move arrow. `gpu::battle_batches` lists the
order-line batches in node creation order. Without that, in `medium` and `high`:
`battle_orders_preview` has 4 differences in `arrowDraw` and its frame (the same as with
`order-reversed`) fails the ROIs `order@11:shaft` and `preview@11:shaft` with MAE 14.67;
`battle_orders_target` fails the draw order check (2 wrong pairs).

| negative (Rust frame only) | fails by |
|---|---|
| `WEB_COMPARE_DROP_LABEL=order@<unit>` / `preview@<unit>` | both ROIs of that arrow (every arrow, one at a time) |
| `WEB_COMPARE_BATTLE=order-color` | the arrow ROIs (move and attack colours swapped) |
| `WEB_COMPARE_BATTLE=order-reversed` | `battle_orders_preview`: ROIs of unit 11 (preview made before the arrows at rest) |

With `WEB_COMPARE_BATTLE_DATA=1` each of them fails in the data comparison of the page.

## Wall towers (R-CLAUDE-R3D-D1-BITWA-WIEZE-20261231)

Towers of the city wall / palisade (`_placeSiegeTowers`, `battleScene.ts:4158`),
a broken tower (`_destroyTowerAtRow`, `:4194`) and the volley
(`_fireSiegeTowers`, `:4208`, `_fireOneTower`, `:4223`). The port takes
`TowerDestroyed` / `TowerShot` through `BattlePlayback`; the targets and stagger
slots of the volley come from the engine's rules (`engine_inputs`,
`pick_tower_target`, `TOWER_STAGGER_MS`). The page calls the methods of the
class and compares the towers (place, broken, hidden) and the projectiles
(`t0`, `from`, `to`, position) as numbers (`towerData`).

| scene | shows | ROI |
|---|---|---|
| `battle_towers_stone` | stone towers on the wall | `tower@<row>`, `shadow:tower@<row>` |
| `battle_towers_palisade` | wooden towers on the palisade | the same |
| `battle_towers_destroyed` | rows 70 and 78 broken, wall standing | the same, `gone@<row>`, `shadow:gone@<row>` |
| `battle_towers_volley` | row 66 broken, towers of rows 70 and 74 in flight at 3200 ms | towers, `shot@tower:<row>/tail\|mid\|head` |

Measured 2026-12-31 (masked frame MAE / SSIM): medium 0.36-0.37 /
0.9829-0.9831, worst ROI SSIM 0.9542 `shot@tower:70/tail`; high 0.17-0.18 /
0.9882-0.9884, worst ROI SSIM 0.9492 the same ROI.

| negative (Rust frame only) | fails |
|---|---|
| `WEB_COMPARE_DROP_LABEL=tower@<row>` | the ROIs of that tower (and of its shadow) |
| `WEB_COMPARE_BATTLE=tower-kept` (`_destroyed`) | `gone@78`, `shadow:gone@78` |
| `WEB_COMPARE_DROP_LABEL=shot@` or `shot@tower:<row>` | the three ROIs of each dropped javelin |

With `WEB_COMPARE_BATTLE_DATA=1` the same negatives fail on the data
(`towers[19] visible web true rust false`).

## Siege machines in motion (R-CLAUDE-R3D-D1-BITWA-MACHINY-20261231)

The web battle animates two machines (pin `07d2fbd72`, `battle/battleScene.ts`):

| animation | web | called by | motion |
|---|---|---|---|
| ram lunge | `_animateRam` `:7339-7361` | `_attackGate` `:7323`, from `_siegeRamTowerStep` `:8028` | the whole unit group 0.25 towards the gate tile and back, 320 ms (triangle); bars stay |
| catapult stone | `_spawnCatapultBoulder` `:7571-7605` | `_attackWallTile` `:7552`, from `_activateUnit` `:6209` | sphere 0.32, 7 x 7, 700 ms, `tileTopY + 0.8` to height 1.5, arc 3.5 |

Neither turns the unit, and the web moves no part of either model: the arm of the
catapult keeps its loaded pose while the stone flies. The port has both
(`battle/dynamics.rs` `RamAnim`, `Boulder`), driven by the `Ram` and `Boulder`
actions through `BattlePlayback`, as the window plays them.

`battle_machines_strike` (`now` 608 ms) and `battle_machines_recoil` (672 ms)
show one board: two rams (one started 64 ms later) and three catapults whose
stones left at 64, 256 and 512 ms. The rams stand at column 38, one tile further
back than the game attacks from (column 39, `_siegeRamTowerStep`): there a log
point at full reach goes into the gate and no wheel / pan position tried showed
both points in both scenes. The game's cells are compared as data only. ROIs (41 per scene): the
board, every unit, the point of each ram log (`head@`), the arm and sling of each
catapult (`arm@`), each of the three stones and each of their three ground
shadows. A ram without `head@` parts, a catapult without `arm@` parts or a stone
shadow off the frame fails the Rust test. The page calls `_attackGate` and
`_attackWallTile`.

Measured 2026-12-31 (masked MAE / BAD% / SSIM of the frame):

| scene | medium | high |
|---|---|---|
| `battle_machines_strike` | 0.30 / 0.03 / 0.9909 | 0.14 / 0.03 / 0.9945 |
| `battle_machines_recoil` | 0.30 / 0.03 / 0.9908 | 0.14 / 0.03 / 0.9945 |

Worst SSIM of a `head@` / `arm@` / `stone@` / `shadow:stone@` ROI: 0.968 medium,
0.970 high (`arm@13`).

The two moments differ on both sides alike (high, pixels over 48 between the two
frames in the ROI of both scenes joined, web / Rust: ram 11 2288 / 2296, ram 15
1834 / 1839, stone 13 25488 / 25478, static defender 0 / 0).

Negatives, run one by one for each of the two scenes in medium and in high (44
runs, all FAIL by ROIs, frame thresholds still met):

| negative | red ROIs (both scenes, both qualities) |
|---|---|
| `WEB_COMPARE_DROP_LABEL=head@11`, `head@15` | that `head@` (SSIM 0.33-0.48) |
| `WEB_COMPARE_DROP_LABEL=stone@12`, `stone@13`, `stone@14` | that `stone@` (0.53-0.69) and its `shadow:` (0.15-0.71) |
| `WEB_COMPARE_DROP_LABEL=arm@12`, `arm@13`, `arm@14` | that `arm@` (0.63-0.69) and its `unit@` |
| `WEB_COMPARE_BATTLE=other-moment` (48 ms earlier) | both `head@`, every stone and stone shadow |
| `WEB_COMPARE_BATTLE=ram-still` (rams at their tile centres) | both `head@` and ram `unit@` |
| `WEB_COMPARE_BATTLE=stone-still` (stones where they left) | every stone and stone shadow |

With `WEB_COMPARE_BATTLE_DATA=1` the unit values (`other-moment`, `ram-still`)
or the object comparison (`stone-still`) in the page fail too.

Data at more moments: `tests/battle_machines_web.rs` compares position and
quaternion of the rams and stones bit for bit with vectors of the pin methods
(`tests/battle_machines_gen.mjs`, `--check` for drift), and that no other part of
a machine moves.

## Deploy phase (R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101)

`battle_deploy*` show the deployment of `BattleScene` (`_buildDeployZone`
`battleScene.ts:12462`, `_refreshDeployGhosts` `:16750`, `_refreshDeployGhostsAt`
`:16846`, `_addSelectionRing` `:18876`). All 1920 × 1200, wheel −2050, one
horseman, one swordsman and one archer a side (the web groups two units of one
kind by itself; the group frames are another topic).

| scene | what the player does | what it adds |
|---|---|---|
| `battle_deploy` | nothing | zone of the attacker, fog of war, gold, blue and red line |
| `battle_deploy_hover` | Ctrl + click on a unit, cursor over a free cell | cyan ring, cyan disc, dashed cyan outline |
| `battle_deploy_blocked` | the same, cursor over an occupied cell | red disc, dashed outline |
| `battle_deploy_drag` | two units selected, dragged, hilly ground | discs and rings (green / gold, red / pink), solid gold outline, white anchor |
| `battle_deploy_def` | the defender deploys | the zones mirrored, the ghost on the right half |

The page sends real `pointerdown` / `pointermove` / `pointerup` events to the
canvas (`deployActs` of `battle_entry.ts`), so the overlays are made by the
listeners of the class. The port takes the same pixels through
`pick_ground_tile_at`, `handle_deploy_unit_pick` and
`update_deploy_placement_preview`. The formation layout of a drag is logic, not
renderer: the scene gives it, the page compares its own with it. The objects
(lines too: type, colour, opacity, `depthWrite`, dash sizes, `lineDistance`,
matrix) and the draw order are compared as in the other battle scenes.

**Outlines.** Until this topic the port did not draw them: they are
`THREE.Line`s, carried as placeholder nodes. `battle_line_batches`
(`gpu/battle.rs`) draws them; a dashed line is cut into the dashes of the three
`linedashed` fragment shader. `tests/battle3d_deploy_lines.rs` checks the
batches without a GPU. With the old renderer the four scenes with a ghost fail:
every edge ROI (SSIM 0.64–0.88 medium, 0.64–0.89 high) and, in the page, the
draw order (`webOnly: 1`).
The whole frame passes, so only the ROIs and the data see it.

**ROIs.** One per drawn part: `zone-light`, `zone-tiles`, `zone-enemy-dark`,
`zone-enemy-grey`, `zone-line-gold|blue|red`, `ring@<id>`, `ghost-disc@<k>`,
`ghost-ring@<k>`, `ghost-anchor@<k>`, `outline@<k>/edge<n>`. Each fails when its
part is left out (`WEB_COMPARE_DROP_LABEL`); `WEB_COMPARE_BATTLE=ghost-colour|
ghost-shift|zone-shift|edge-swap|dash-solid` fail too, and with
`WEB_COMPARE_BATTLE_DATA=1` the data comparison of the page fails.

**Window.** The `map3d` window does not show a deploy phase today: the siege
overlay clears `setup.deploy` (`gpu3d/battle.rs`, `open_siege`), and it does not
select units (`gpu3d/battle_camera.rs`), so it makes no rings, ghosts or
outlines. The renderer draws them when a deploy phase is given; the wiring is in
`src-tauri` and the engine.
