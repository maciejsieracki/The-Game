# C22/MIG15/TASK02/G43/OP/WIZARD-TO-DIPLOMACY/01 RESULT

## Result

Created an executable module accepting an already-open caller-owned Playwright page. It guides through the frozen two-human hotseat wizard, waits for map generation to finish, verifies a stable uncovered map and visible turn text, then opens the interhuman diplomacy view. The same page is returned on success or block and is never closed.

Controls are found by visible text or stable frozen selectors. Each actual action is preceded by a unique visible/enabled-control check and a Playwright trial hit test. The start CTA advances directly into era choice; one next control moves to civ choice. The module explicitly selects Greek human seat 1 and Roman human seat 2 by card label, enables hotseat, picks `Blisko`, checks no AI card is selected, and confirms the first seat is unavailable in seat 2.

After game start, the module waits within the configured maximum for the loading overlay to disappear and for one uncovered full-size canvas with visible `Tura N` evidence to remain stable. Foreign and hotseat handoff overlays block. It then hit-tests and clicks the frozen interhuman toolbar control. The proposal submit control is visible/enabled and receives a trial-only hit test; the real offer click is never issued. No map click, send, commit, turn change, or page close is performed.

## Offline verification

- `node --check existing-page.cjs`: passed.
- `node --check existing-page.test.cjs`: passed.
- `node existing-page.test.cjs`: `PASS_OFFLINE_EXISTING_PAGE_WRAPPER_TESTS`.
- `node verify-frozen-source.cjs`: raw source checks passed, including the expected `main.ts` hash.
- Tests use fake pages only. No Chrome, host, browser, dependency installation, or save access was used.

## Frozen source and provenance

Source review and raw Git blob verification use clean tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. `gra/src/main.ts` is raw blob `f12b03f9613eb4487666a18c196b63fa9589b14c`, SHA-256 `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`. Exact input pins and related wizard/loading/diplomacy source pins are in `input-pins.json` and `source-verification.json`.

The previous `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78` `mainTsSha256` claim remains a documented mismatch against the raw frozen blob. This package uses the raw cfbe source pin and does not resolve or omit that caveat. Offline tests do not qualify host or product UI.
