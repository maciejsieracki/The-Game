# C22/MIG15/TASK02/G43/DEFENSE/WORLD-READY/01 RESULT

## Result

Created a separate, read-only world-readiness waiter in `world-ready.cjs`. It accepts an externally supplied Playwright page and returns the identical page. It does not modify PAGE-SESSION’s `adapter.cjs` contract or close the caller’s page.

The waiter recognizes frozen `.civ-map-load-overlay` with the title `Tworzenie świata` and records `#civ-map-load-phase` and `#civ-map-load-elapsed`. It waits within a bounded interval for that overlay to disappear, then requires exactly one uncovered full-size canvas and visible `Tura N` evidence to remain stable across samples. Generation timeout returns BLOCK with the last observed generation phase. Foreign overlays and hotseat handoff overlays block immediately. It never dismisses an overlay or clicks, sends, commits, advances a turn, or performs a product action.

The pinned seq9434–9435 host evidence shows the blocked screen with `Tworzenie świata`, `3/10 · Ląd i ocean`, elapsed `0:00`; the earlier runner’s empty turn/map evidence is not treated as world readiness.

## Verification

- `node --check world-ready.cjs`: passed.
- `node --check world-ready.test.cjs`: passed.
- `node world-ready.test.cjs`: `PASS_OFFLINE_WORLD_READY_GUARDS`.
- `node verify-frozen-inputs.cjs` plus its raw-blob assertions: `PASS_FROZEN_SOURCE_RAW_BLOB_AND_MISMATCH_VERIFIED`.
- Unchanged PAGE-SESSION `node adapter.test.cjs`: `PASS_OFFLINE_NEGATIVE_TESTS`.
- Existing independent EVAL test `node independent-page-session-eval.test.cjs`: `PASS_INDEPENDENT_PAGE_SESSION_EVAL`.
- All tests use fake pages/local source. No host, browser, Chrome, or product action was used.

World-ready negative cases include generation timeout with the last phase preserved, foreign overlay, hotseat handoff overlay, covered canvas, empty turn, unstable turn text, unresponsive page observation, invalid/unbounded options, and no click/page close.

## Source provenance and qualification

Raw frozen Git blob inspection confirmed tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. `gra/src/main.ts` is blob `f12b03f9613eb4487666a18c196b63fa9589b14c`, 3,118,332 bytes, SHA-256 `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`. PAGE-SESSION `input-pins.json` recorded `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78`; it does not match the raw frozen blob hash. No line-ending normalization was applied. `source-verification.json` records the tree blobs, raw hashes, and mismatch. This defense does not claim that mismatched provenance; qualification stays HOLD pending explanation.

EVAL seq9422 remains `PASS_OFFLINE_PACKAGE_ONLY / UI UNQUALIFIED`. Defense 9234 was excluded/HOLD. Complete input references are in `input-pins.json` and `host-evidence-pins.json`.
