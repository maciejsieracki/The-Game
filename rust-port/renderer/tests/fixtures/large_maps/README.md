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
`2854ab626d6e8610200bae4b722b19f0346b873d741e130d10e922095ff43e07`.
