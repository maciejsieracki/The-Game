# C22/MIG15/TASK01/G30/OP/HOTSEAT-RECIPIENT-EXECUTOR/DEFENSE-01

## Defense changes

This separate copy addresses the independent EVAL 7853 findings against `scratch/G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-01/adapter.cjs`.

- Every overlay, heading, end-turn button, Continue button, and inbox button is checked for exactly one DOM node and visible/enabled state. Hidden duplicates count as ambiguous and block. The inbox control is rechecked immediately before the click.
- Inbox headings are read from all `h3` nodes, including hidden nodes. Duplicate or hidden matches for either expected heading block the result.
- The adapter hashes the four files fetched through the exact attached tab's loopback origin. Local build pins remain a preflight only; the host run requires the served bytes to match before it clicks end turn.
- The adapter never calls `browser.close()`. It flushes its summary and exits only the Node client process after a CDP run, leaving the attached Chrome process and its tabs alone.
- The output marks predecessor 7769 as `BLOCK_NO_RUNTIME` and `integrated: false`. There is no 7769 runtime observation to ingest or replay, so this defense does not claim integration or product PASS.

The host step still changes a game turn and opens the public inter-human inbox. Run it only on a separate disposable copy with the shared host flock held. It does not create, accept, reject, or counter an offer.

## Host command

Only on the approved host, with the separate disposable copy open in the existing Chrome tab and Playwright Core 1.56.1 already installed. No browser launch or package install is part of this adapter.

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_GAME_URL = 'http://127.0.0.1:<port>/index.html'
$env:C22_DISPOSABLE_COPY_ID = '<opaque disposable copy id>'
$env:C22_EXPECTED_PREVIOUS_LABEL = '<visible previous seat label>'
$env:C22_EXPECTED_RECIPIENT_LABEL = '<visible expected recipient label>'
# Optional: absolute path to the host's already-installed Playwright Core package:
$env:C22_PLAYWRIGHT_MODULE = '<host module path>'
node .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-DEFENSE-01\adapter.cjs --host-run
```

A run writes `runs/<UTC>-<random>/observation.json`. Missing/ambiguous public UI or a handoff that does not change to the expected seat blocks before inbox open. A mismatched public inbox heading after opening is FAIL.

## Offline checks

```powershell
node --check .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-DEFENSE-01\adapter.cjs
node --check .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-DEFENSE-01\adapter.test.cjs
node --test .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-DEFENSE-01\adapter.test.cjs
node .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-DEFENSE-01\adapter.cjs --contract-check
```

The unit tests cover no seat change, missing handoff, wrong recipient, duplicate/hidden overlays and headings, served file mismatch, inbox gate failures, and the absence of a shared-browser close call. The offline contract check verifies only local build pins; it explicitly reports `servedBuildVerified: false`. None of these commands attach to Chrome or prove runtime integration with 7769.
