# Wonder ruin reference data (R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230)

`ruins.json` holds what the web draws for the 19 wonders of `wonders.json` `cuda` at the pin
`07d2fbd72`, before and after they turn into ruins. Written by running the web code: the real
`WonderRenderer.sync` (`render/wonderRenderer.ts:71-112`) with `getWonderById` /
`getWonderAbsolutEpoka` (the two calls of `wonderIsRuin`, `main.ts:4199-4203`) and
`civColorForOwner` (`civColorFn`, `main.ts:4049-4051`). Read by
`ruins_are_bit_identical_to_web` in `tests/wonders_web_parity.rs`.

- `owners`: `{id, civ, color}`, one per civilisation of `civs.json`;
- `hexes`: `[q, r, terrain]` of every wonder (six land terrains in turn);
- `cuda`: the wonder ids;
- `frames`: era 3, then era 7 on the same renderer. `placed` is the input of `sync`
  (`ruin` from the web), `children` the wonder groups in scene order: keys, position, scale and
  the model as `dumpModel` of `gen.ts` (nodes with world matrices and shadow flags, geometry
  parameters and hashes, all material properties).

## Regeneration

```bash
rust-port/renderer/tools/web_compare/build-web.sh <work dir outside the repository>
node rust-port/renderer/tests/fixtures/wonder_ruins/build.mjs <work dir> \
  rust-port/renderer/tests/fixtures/wonder_ruins/ruins.json
```
