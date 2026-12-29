# C22/MIG15/TASK01/G43/OP/OFFER-PAGE-BINDING/01

## RESULT / BLOCK

**BLOCK_REAL_PAGE_BINDING_UNAVAILABLE_ON_UNMODIFIED_BUILD.** Delivered an executable, caller-injected Playwright DOM reader and offline negative tests. The adapter can check exact caller-supplied URL equality, visible row/modal identity, active owner, turn/freshness, parties/amount, and the requested enabled decision button without clicking it. Tests block page substitution and ambiguous similar offers when no authentic row ID is supplied.

The frozen public build has a visible authentic inbox row ID and row-open ID but no shared ID on the modal. Its `.da-card.you` exposes no stable active-owner ID; the view also exposes no current-turn attribute or typed party/price/turn tuple. The proposed patch adds modal fields, yet the source contract still has no public active-owner key on the view. Therefore this task cannot establish full page/offer/active-player binding or claim a pass. No ID was synthesized.

No existing player page was available to this offline task. No navigation, click, dispatch, write, decision, host/browser/runtime access, or product modification occurred. The caller must provide an existing Playwright `Page` and independently trusted `expectedPageUrl`, authentic selected-row ID, current-turn selector, and requested action. The script only observes; it does not resolve an offer.

## Verification

`node --check` passed for the reader and test file. `node negative-tests.cjs` passed all three negative cases and pin checks. `offline-check.json` contains exact machine-readable results and input pins. `SHA256SUMS.txt` pins delivered artifacts and copied inputs.
