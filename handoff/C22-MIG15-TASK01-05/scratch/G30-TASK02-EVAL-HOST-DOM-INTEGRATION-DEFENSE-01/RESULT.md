C22/MIG15/TASK02/G30/EVAL/HOST-DOM-INTEGRATION/DEFENSE-01 RESULT/BLOCK 2026-12-28 20:28:25 UTC

## Pins and offline checks

The assigned defense input matches its pin: `scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION-DEFENSE-01/defense.cjs`, 12,982 bytes, SHA-256 `0b3c491321768759681f40c37cb80718a8d9bda6c8e7f9b8b7e385fa18b31f95`. Its contract check independently completed `OFFLINE_CONTRACT_OK` with Chrome not launched. It verified all five declared inputs, including the original reader/validator copy `G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs` (33,249 bytes, SHA-256 `1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6`) and Playwright Core 1.56.1 package manifest (1,454 bytes, SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`). `node --check defense.cjs` passed.

## Review of fixture and original logic

The host-run path `require`s the exact pinned original probe and passes its `readHostPublicSnapshot` and `validateHostPublicSnapshots` functions to the cases. The `wrapper` delegates to the original reader without replacing its behavior. Owner, balance and stale-readback assertions therefore exercise the original exported validator/reader, not a copied implementation. The fixture pages use ordinary HTML/CSS and Playwright pages; overlay refusal checks `document.elementFromPoint`, and click/selection counters check that refusals happen before a tab click.

Cases cover a wrong city rejected before clicking, wrong owner, balance delta -15 against expected -20, stale owner/readback, stale selected-but-hidden tab, normal public click, overlay, opacity-zero button and ancestor, and aria-hidden ancestor. The code creates isolated new pages in the existing browser context and never selects or navigates a product page. It closes only tracked fixture pages and the local Playwright `_connection` transport, not the browser itself.

Against seq7988, the core public selector/visibility approach is carried forward, and these defenses do call the seq7988 pinned functions for the meaningful reads and validations. The new cases are not independent game state checks: before/after states are synthetic fixture pages with manually supplied owner and balance values. They show validator behavior for those values and DOM-layout refusal behavior, not that an in-game purchase or actual state transition produced them.

## Limits and result

The only command run here was the offline contract check plus syntax validation. The `--host-run` cases were not run because Chrome/runtime are prohibited for this EVAL. The contract check validates input hashes and presence of case names/tokens; it does not execute the fixture cases or prove Playwright layout assertions at runtime. Thus the fixture's wiring to original code is verified statically, while the actual browser assertions remain unexecuted. No workflow, replay, game qualification or product interaction occurred. Overall status is BLOCK for host integration evidence; the source and offline contract pins pass.

Evaluator session/turn IDs: UNKNOWN in this worker context.