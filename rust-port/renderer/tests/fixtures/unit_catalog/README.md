# Unit catalogue (R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230)

`unit_catalog.json` holds the model the web map builds for every row of `units.json` and for
the civilians `Osadnik` and `Robotnik`, at the pin `07d2fbd72`. Written by running the web code:
the real `UnitRenderer.sync` (`render/units.ts:6095`) with `categoryOf` of `units/setup.ts`,
stopped where the token gets its owner ring. Read by `tests/unit_catalog.rs` (data) and by the
scenes `unit_set_*` (`tests/gpu_web_compare/unit_sets.rs`, categories only).

Per unit: `pl` (type id), `category`, `epoka`, `kultura`, `culture` (`cultureFromName`), `builder`
(route and web function, from the call stack) and `models`, one per owner of `owners`
(`[owner id, colour]`):

- `mats`: `colour emissive metalness roughness transparent opacity flatShading depthWrite
  depthTest side`;
- `parts`: the meshes in traverse order, `vertices triangles geometry matrix material`. `geometry`
  is `geo_hash` (positions, normals, uv, index, groups), `matrix` the FNV-1a of the 16 `f64` of
  `matrixWorld` with the token at the origin, `material` the index in `mats`. `null` for the
  second owner: the same as for the first, only `mats` differ.

## After a change of `units.json`

`tests/unit_catalog.rs` fails until both are done:

```bash
rust-port/renderer/tools/web_compare/build-web.sh <work dir outside the repository>
node rust-port/renderer/tests/fixtures/unit_catalog/build.mjs <work dir> \
  rust-port/renderer/tests/fixtures/unit_catalog/unit_catalog.json [table.md]
```

and the unit is added to a scene in `tests/unit_catalog/mod.rs`. `table.md` is the table of
units, categories and web functions in Markdown.
