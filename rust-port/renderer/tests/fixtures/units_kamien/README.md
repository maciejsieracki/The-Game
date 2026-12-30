# Stone-age unit models — reference data (R-RUST-MODELE-KAMIEN-20261230)

Reference vectors for `tests/units_kamien_web_parity.rs` (first version:
R-RUSTPORT-P4-19-MOD05-UNITS-STONE-Q1 on `edb8fb56`). Every expected value was
produced by **running the web code** of `a3e12ef35`:

- `three@0.169.0` and `esbuild@0.24.0` from npm (scratch install), node
  v22.24.0 (V8 12.4);
- `gra/src/**` and `gra/data/**` from `git archive a3e12ef35 gra/src gra/data`,
  **imported unchanged and without any adaptation**: the eleven builders are
  exported by `render/kamien-bazowe-opus5.ts`, `render/kamien-inka-opus5.ts`,
  `render/kamien-lucznicy-opus5.ts`, `render/kamien-zulu-taran-opus5.ts` and
  `render/braz-rydwan-woly-opus5.ts`; `buildUnitModel` by `render/units.ts`,
  `categoryOf` by `units/setup.ts`.

No WebGL renderer: the builders return `THREE.Group` trees; the generator calls
`updateMatrixWorld(true)` and reads them. Owner colours: `OWNER_A = 0xd03030`,
`OWNER_B = 0x2a6fdb`.

## Regeneration (outside the repository only)

```bash
S=<scratch dir>
mkdir -p $S/ref $S/websrc $S/refscript $S/out
(cd $S/ref && npm init -y && npm install --ignore-scripts three@0.169.0 esbuild@0.24.0)
git archive a3e12ef35 gra/src gra/data | tar -x -C $S/websrc
cp rust-port/renderer/tests/fixtures/units_kamien/{gen.ts,build.mjs} $S/refscript/
ln -s $S/ref/node_modules $S/refscript/node_modules
cd $S/refscript
node build.mjs           # -> gen.mjs
node gen.mjs ../out      # prints: units_kamien cases=50 records=11 asin=5027
```

The output is deterministic (two runs → identical SHA-256, in
`units_kamien.json.sha256`).

## Content of `units_kamien.json`

| Key | Content |
|---|---|
| `cases` (50) | full object tree (format of `tests/fixtures/unit_core`, P4.13): per node `kind`, `name`, `parent`, `p`/`q`/`s`, `w` (`matrixWorld`), for meshes `geo` (`vtx`, `tri`, FNV-1a `hash` of position/normal/uv/index/groups; `col` = hash of the `color` attribute, `draw` = draw range, `lod` = hash of the merged LOD table, each only where present) and `mat` (`color`, linear `lin`, `metalness`, `roughness`, `transparent`, `opacity`, `flatShading`, `vertexColors`) + index in `userData['mats']`; per case `mats`, `bbox`, `meshes`, `tris`, `sig`, `celticRetint`. Ids: `fn:<export>` and `fn:<export>@B` (the 11 builders × 2 owner colours), `unit:<PL>` (`buildUnitModel(categoryOf, OWNER_A, PL)`), `unitEn:<PL>` (same with the EN name), `cat:<category>` (`buildUnitModel(category, OWNER_A)` for the six categories that use a model of the package). |
| `records` (11) | the `units.json` rows with `Epoka = Kamień` and `Rydwan (woły)`: `pl`, `en`, `category` (`categoryOf`). |
| `asin` | 5 027 samples `x` and V8 `Math.asin(x)` (`kit::js_asin`). |

Floats are stored as IEEE-754 binary64 bits (`hx()` in `gen.ts`, 16 hex digits
per number), compared in Rust with `to_bits()`.
