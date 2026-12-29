# C22/MIG15/TASK01/G43/OP/ACTIVE-OFFER-CONTEXT/01

## RESULT

**PATCH_READY_OFFLINE.** The isolated patch adds only the missing audience context: active owner ID sourced from `ME()` and the existing current turn sourced from `turn`. The existing selected inbox row ID and the 9403 modal's exact selected-offer fields remain the source of offer identity. Inbox projection continues to filter for the open audience, current active seat, and exact recipient. Turn advance clears/hides the pending modal and rerenders the audience; hotseat switch clears/hides modal context and closes the old audience.

`git apply --check` passed against the isolated source fixture after the pinned 9403 patch. The copied seq9499 reader tests produced RED before the new context fields and GREEN after them. Coverage includes two similar offers with the exact selected ID, no selected ID, URL substitution, active-player substitution, and turn expiry. `node --check` and the test script passed.

**Limits:** the tests run the real copied reader against an offline fixture DOM whose public attributes are checked against the exact producer source. They do not execute the game, render a live page, or use a browser. No host/browser/runtime/product operation or decision action occurred. No product files were changed.

## Pins

All input, source archive, patch, test, report, and final isolated source pins are listed in `SHA256SUMS.txt`.
