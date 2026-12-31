# City wall reference data (R-CLAUDE-R3D-D1-SCENA-MIASTA-MURY-20261230)

`walls.json` for `tests/city_walls_web_parity.rs`, written by `gen.ts` from the **web** code:

- `three@0.169.0` (the version of `gra/package-lock.json` at the pin) and `esbuild@0.28.2`;
- `git archive 07d2fbd72 gra/src gra/data`, imported unchanged: `render/cities.ts` (`CityRenderer`)
  with its own imports.

Content: 18 owners (era 1, 2, 3 x civilisation `grecja`, `rzym`, `egipt` x two colours), 540 cities
(owner x `wallKind` none / stone / palisada x level 1..10), their hexes, and per city two FNV-1a
hashes of the group built by `CityRenderer.sync`: `full` (every node with transforms and world
matrices, geometry attributes, material values) and `shape` (without the placement on the map).
Materials are hashed by value: the web renderer shares equal materials between meshes.

## Regeneration (outside the repository only)

```bash
S=<scratch dir>
mkdir -p $S/ref $S/websrc $S/refscript $S/out
(cd $S/ref && npm init -y && npm install --ignore-scripts three@0.169.0 esbuild@0.28.2 && node node_modules/esbuild/install.js)
git archive 07d2fbd72 gra/src gra/data | tar -x -C $S/websrc
cp rust-port/renderer/tests/fixtures/city_walls/gen.ts $S/refscript/walls_gen.ts
cd $S/refscript
../ref/node_modules/.bin/esbuild walls_gen.ts --bundle --platform=node --format=esm --outfile=walls_gen.mjs \
  --log-level=warning --alias:three=../ref/node_modules/three --loader:.png=dataurl --loader:.jpg=dataurl \
  --loader:.svg=text --define:import.meta.env.DEV=false
node walls_gen.mjs ../out
# node v22; prints: city walls: owners=18 cities=540 distinct shapes=156
```

156 shapes = 8 model variants x 10 levels x 2 colours, minus 4: the stone age models of levels 1 and 2
have no part in the owner colour.

```text
b5f3841a08220a6829997a5b67617880a087f375ae867e618ae1f213432d3f35  walls.json
```
