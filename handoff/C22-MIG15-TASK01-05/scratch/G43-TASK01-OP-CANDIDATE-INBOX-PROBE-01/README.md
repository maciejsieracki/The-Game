# C22/MIG15/TASK01/G43/OP/CANDIDATE-INBOX-PROBE/01

## Scope

`probe-existing-page.cjs` is a read-only adapter for a caller-provided, already-open Playwright `Page`. It does not connect to a browser, navigate, click, dispatch events, or read private globals. The caller must pass a trusted expected URL, the authentic selected inbox row ID, a visible current-turn selector, and the requested action. It delegates to the exact seq9499 visible-DOM reader.

## Finding

**BLOCK_NO_AUTHORIZED_EXISTING_PAGE_OR_REAL_INBOX_OFFER.** The pinned candidate build contains the compiled public inbox/modal/current-turn markers, but no runtime offer ID is embedded in the static build. No authorized `existingPage` or current visible offer was supplied, so there is no real inbox offer to compare with the diplomacy modal. The adapter returns a concrete BLOCK until those caller-owned read-only inputs are available.

The shared folder contains `scratch/host-9982-a/result.json` (837 B, pinned copy at `inputs/observed-build-receipt.json`) even though the task payload described that file as absent. Its text says `BUILD_PASS_ONLY`, records `npm.cmd run build`, and explicitly has `runtimeQualified: false`. Treat it as a scratch receipt only; it does not provide an existing page or independently authenticate source command provenance.

Offline negative tests passed for no page handoff, no offer, two similar rows without selected ID, page URL substitution, missing shared modal ID, active-player substitution, turn expiry, and a disabled requested action. They exercise the copied reader with offline fixture snapshots and do not claim live behavior.

## Inputs and pins

The built `index.html`, OP candidate source, 9403/9674 patches, seq9499 reader, observed build receipt, and independent EVAL inputs are copied and pinned in `SHA256SUMS.txt`. EVAL source/native completion seq9984 remains unchanged.
