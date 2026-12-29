# G40 TASK01 serialized click patch: host procedure

## Scope and artifact

Use the delivered `inbox-diplomacy-pair.cjs` from this isolated directory as the replacement operator module. The patch changes only the serialized argument boundary: `clickFresh` now calls `page.evaluate(callback, { expected, buttonSelector })`, and the page callback reads both fields from that one serializable object. Keep a host-owned already-open Playwright `Page`; this module does not launch or connect to a browser.

## Host procedure

1. Load the module in the authorized host process and use the exact current visible offer snapshot returned by `inspect(page, expected)`. Preserve the same ID, turn, player label, and both rendered detail strings.
2. Before action, call `clickFresh(page, { ...expected, inboxDetail, diplomacyDetail }, '<row-scoped selector>')` once. The helper rechecks active player, visible inbox/diplomacy rows, exact ID uniqueness, details, turn freshness, and the scoped button.
3. Record the returned status and visible page evidence. `CLICKED` means the serialized callback invoked the matched button's `.click()` once; it is not evidence that the game accepted or completed the action. `BLOCK` means stop and capture the current visible state; do not retry against a substitute.
4. Do not treat this offline patch result as host/runtime evidence. No live page or Chrome was used for this work.

## Offline verification

Run `node producer-offline-test.cjs` and `node wrapper-regression.cjs` from this directory. The first retains the producer's pinned build-template checks and direct freshness guards. The second runs the actual `clickFresh` wrapper through a Page.evaluate-shaped one-argument serialization boundary: exact fresh target clicks once; changed player, substituted visible ID, and substituted selector add no clicks.
