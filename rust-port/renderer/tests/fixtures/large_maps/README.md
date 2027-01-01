# Large-map simplification vectors (R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230)

The web simplifies big maps at three hex counts (`render/mapRenderStyle.ts`,
pin `07d2fbd72`):

| threshold | rule | what changes in the roblox style |
|---|---|---|
| `MAP_DETAIL_MEDIUM_HEX_THRESHOLD` = 3000 (`:50`) | `mapDetailQuality: 'medium'`: `robloxLite` when `hexCount > 3000` (`:123`) | coast layers and clouds, as below |
| `LARGE_MAP_LITE_HEX_THRESHOLD` = 8000 (`:52`) | any detail: `robloxLite` when `hexCount > 8000` (`:126`) | no `waterEdge` strips, no delta `waterTongue`, thinner pool / lagoon / sand strips (`:1490-1517, 1524-1698`), 14 clouds instead of 36 (`robloxCity.ts:278`) |
| `SCENE_BUILD_FAST_HEX_THRESHOLD` = 32000 (`:54`) | `hexCount >= 32000` (`:58`, `:63`) | rivers only: batches of 128, decimation `R * 0.10`, coast mouths of all rivers in one mesh per layer with dedup `R * 0.045`, 3 ribbon segments (`scene.ts:2905-2922`; the segments have no effect on the `sharp` ribbons) |

`vectors.json` holds what the web `buildScene` of the pin draws on six maps,
two per threshold, one hex apart: per coast layer the instance count, strip
height and a digest of the instance matrices; the number of cloud puffs; every
river mesh in scene order with a digest of its positions and indices.
`tests/large_map_simplify.rs` compares the port with it bit for bit. The same
thresholds are drawn and compared as screenshots by the `lite_*` and
`river_fast_*` scenes of `tools/web_compare`.

The data maps have `medium` side rivers, so more than 32 of them share a land
batch and the batch size of the fast path (128 instead of 32) is checked. The
scene maps have `tributary` / `short` ones, which river stage 2 does not draw.
The port side takes its render paths from `fixture::render_paths`, which only
imitates the web trail of `main` rivers (`medium` ones use
`trimMediumRenderPathAtMain` and `mediumRiverRenderPath`, `scene.ts:1312-1318`);
the six data maps match the web bit for bit with it, other maps may not.

## What no check sees

On the hex grid, consecutive points of a land ribbon are at least `0.26 R`
apart and those of a mouth chain at least `0.06 R` (measured once over every
path of 2 to 8 adjacent hexes, with and without water under it). So:

- the decimation (`R * 0.10` / `R * 0.065`) drops no point. Only the value
  returned by `scene_land_river_opts` is checked
  (`land_river_options_are_the_web_ones`), not that it reaches the ribbons;
- the mouth dedup (`R * 0.045` / `R * 0.032`, else `R * 0.02`;
  `rivers/mod.rs`, `render_coastal_mouths`) drops no point either and is not
  checked at all;
- `scene_build_fast` of `session_map/rivers.rs` only picks between those
  values, so passing `false` there changes no geometry and no test fails.

## Regeneration (outside the repository only)

```bash
S=<scratch dir>; mkdir -p $S/maps
cd rust-port/renderer
tools/web_compare/build-web.sh $S/web
LARGE_MAP_MAPS_DIR=$S/maps cargo test --test large_map_simplify every_threshold
node tests/fixtures/large_maps/gen.mjs $S/web $S/maps tests/fixtures/large_maps/vectors.json
# node v22.24.0, Chromium (SwiftShader); prints the hex count of each case
```

`gen_entry.ts` calls `buildScene` unchanged and only reads the scene graph it
returns. `sha256sum vectors.json` =
`10cce39976f66033ad85898d121033bf86b966342ef56b7c47afaef6f1ad2a5b`.
