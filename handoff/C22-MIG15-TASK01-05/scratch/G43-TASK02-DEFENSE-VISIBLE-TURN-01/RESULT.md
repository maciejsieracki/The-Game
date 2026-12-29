# C22/MIG15/TASK02/G43/DEFENSE/VISIBLE-TURN/01 RESULT

## Result

Inspected the clean frozen `hud.ts` and `bottomBarHud.ts`. The legacy HUD emits `span.turn` beside actionable HUD buttons, while the modern bottom bar emits a separate `<div class="et-turn-lbl">` directly under `.civ-bottom-bar`; its end-turn action is `button[data-end]`. The repaired wrapper now reads only `.civ-bottom-bar > .et-turn-lbl:visible`, requires one visible `DIV` with no button ancestor and no button role, and parses the turn number from the visible text dynamically. It never uses the clickable end-turn button as turn evidence.

The upstream map gate is preserved: `mapUncovered` remains mandatory, invalid/hidden/ambiguous turn evidence does not produce readiness, and the wrapper ends in `WORLD_READINESS_TIMEOUT` when stable map-plus-turn evidence does not appear. A visible world-generation overlay still ends as BLOCK with `WORLD_GENERATION_TIMEOUT` if it remains through the bounded wait.

The supplied host DOM report `scratch/host-9702-dom/result.json` was inspected and pinned separately. It reports `WORLD_READINESS_TIMEOUT` and one visible `DIV.et-turn-lbl`, direct parent class `civ-bottom-bar`, with its visible bounds and text. This matches the repaired exact selector.

## Offline verification

- `node --check existing-page.cjs`: passed.
- `node --check existing-page.test.cjs`: passed.
- `node existing-page.test.cjs`: `PASS_OFFLINE_EXISTING_PAGE_WRAPPER_TESTS`.
- `node verify-and-copy-source.cjs`: passed and wrote raw source blobs to `frozen-copy/`.
- RED/GREEN case: the old `.turn:visible` selector returns zero in the wrapper fixture; the direct child `.civ-bottom-bar > .et-turn-lbl:visible` returns dynamic turn 17 as a noninteractive DIV.
- Negative wrapper cases: hidden turn, ambiguous turn, button/interactive turn node, uncovered-map failure, and loader timeout. All remain blocked; map or turn controls are never clicked.
- No browser, Chrome, host UI, map click, turn change, or offer send was performed.

## Provenance

The source copy is pinned to tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. Exact blob IDs, sizes, and hashes for main, legacy HUD, modern bottom bar, and loading overlay are in `input-pins.json` and `source-verification.json`.

The earlier `mainTsSha256` claim `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78` remains an unresolved mismatch against the raw frozen main blob SHA-256 `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`. This package uses the raw frozen source pin and does not claim that mismatch as valid provenance.
