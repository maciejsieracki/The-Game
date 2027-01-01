# Battle order arrows: reference vectors (R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231)

`orders.json` is read by `tests/battle_order_arrows.rs`. It comes from **running the web code**
of pin `07d2fbd72` (`gra/src/battle/battleScene.ts`, unchanged but for the appended `export`
line of `../fixtures/battle3d/build_units.mjs`) with `three@0.169.0` and `esbuild@0.24.0`:
`_refreshQueuedOrderVisuals` and `_updateOrderPreview`, and the draw order of the arrow meshes
sorted by the `WebGLRenderLists` of three.js (equal depths: creation order).

## Regeneration (outside the repository only)

```bash
S=<scratch dir>
mkdir -p $S/ref $S/websrc $S/refscript $S/out
(cd $S/ref && npm init -y && npm install --ignore-scripts three@0.169.0 esbuild@0.24.0 && node node_modules/esbuild/install.js)
git archive 07d2fbd72 gra/src gra/data | tar -x -C $S/websrc
T=rust-port/renderer/tests
cp $T/order_arrows_fixtures/gen_orders.ts $T/fixtures/battle3d/{build_units.mjs,dom_stub.ts,three_shim.ts} $S/refscript/
ln -s $S/ref/node_modules $S/refscript/node_modules
(cd $S/refscript && node build_units.mjs gen_orders && node gen_orders.mjs $S/out)
sha256sum $S/out/orders.json                              # = MANIFEST.sha256
(cd $T/order_arrows_fixtures && sha256sum -c MANIFEST.sha256)
```

## Cases

| id | calls |
|---|---|
| `rest` | arrows at rest: move, attack, attack-move, the same three queued, one tile; no arrow for a dead target, a zero-length order, a routed unit, `hold` or the other side |
| `move-preview` | arrows at rest, then the preview over a tile; three preview arrows lie exactly on arrows at rest (move, attack-move, queued move) |
| `attack-preview` | arrows at rest, then the preview over an enemy |
| `rest-after-*` | the same, then the arrows at rest made again (a unit finishes a move while the pointer rests): the preview is now the older one and lies below |
| `preview-moved` | arrows at rest, then the preview over a tile, then over an enemy: only the second preview stays (`_clearOrderPreview`) |
