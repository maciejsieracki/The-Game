# C22/MIG15/TASK01/G40/OP/SERIALIZED-CLICK/01

## Result

**OFFLINE PATCH READY.** The isolated copy reproduces the G40 TASK01 EVAL failure through the actual `clickFresh` wrapper. Before editing, a Page.evaluate-shaped boundary invoked only the callback's first optional argument. The wrapper passed `(expected, buttonSelector)`, so the callback received only `expected`, then returned `BLOCK: target button missing, ambiguous, or disabled` with `count: 0`; observed click count was zero.

The fix uses one serializable object at the boundary: `page.evaluate(clickFreshOfferButton, { expected, buttonSelector })`. The callback unpacks `input.expected` and `input.buttonSelector`, then retains the existing fresh row, active player, turn, detail, uniqueness, and enabled-button checks.

## Verification

- `node producer-offline-test.cjs` — passed the pinned build-template checks and existing offline identity/freshness cases.
- `node wrapper-regression.cjs` — passed through the `clickFresh` wrapper and one-argument serialization harness: exact fresh target clicked exactly once; changed player blocked; substituted visible offer ID blocked; substituted selector blocked; no blocked case added a click.
- No browser, Chrome, WSL, Codex, runtime, or product files were used or edited. This is offline harness evidence only, not host/runtime evidence.

## Inputs and provenance

The four G39 producer artifacts were copied into this isolated directory before edits. Source module and source offline test pins match seq8436–8439 references in the G40 EVAL report. The build fixture remains pinned to the same bytes as the producer: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

## Host instructions

See `HOST-INSTRUCTIONS.md` for the host-owned Page procedure and evidence boundary.
