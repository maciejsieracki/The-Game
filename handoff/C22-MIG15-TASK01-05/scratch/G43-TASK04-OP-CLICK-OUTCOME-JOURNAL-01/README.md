# C22/MIG15/TASK04/G43/OP/CLICK-OUTCOME-JOURNAL/01

This isolated OP WIP is based on the exact G42 seq9026 source. It preserves STOP, P8 HOLD, LIVE false, and runtimeQualified false. It has not run Chrome, the host, the product, approval, or an actual click.

## Offline checks

```powershell
node --check scratch/G43-TASK04-OP-CLICK-OUTCOME-JOURNAL-01/same-page-city-host.cjs
node scratch/G43-TASK04-OP-CLICK-OUTCOME-JOURNAL-01/same-page-city-host.test.cjs
node scratch/G43-TASK04-OP-CLICK-OUTCOME-JOURNAL-01/click-outcome-journal.test.cjs
```

The original strict-double coverage remains. The added regression cases cover a rejected click promise after invocation (UNKNOWN, count 1, no retry), a journal write failure before dispatch (REFUSED, count 0), a missing click method before invocation (REFUSED, count 0), and a journal failure after an acknowledged click (UNKNOWN, count 1, no retry).

## Change

Before invoking `mouse.click`, the runner appends an INTENT record to `host-output/<attemptId>/click-outcome.jsonl` and calls `fsync`. Failure blocks before dispatch. If the click promise rejects, the runner records UNKNOWN where possible and reports `clickCount: 1`, `clickOutcome: UNKNOWN`; it does not retry and does not report zero. A resolved promise is journaled as ACKNOWLEDGED. If that final journal write fails, the returned failure reports UNKNOWN because a durable result is missing. A missing click method is explicitly REFUSED before invocation.

The parent `host-output` path is created recursively before creating the unique attempt directory. The map PNG remains saved before point input, and normal result.json diagnostics still include map path, bytes, and SHA-256.

## Host instructions (offline preparation only)

This directory does not authorize or perform a host run. When separately authorized, preserve the existing shared flock and environment preconditions from G42 and launch the isolated entry point from the workspace root:

```powershell
node scratch\G43-TASK04-OP-CLICK-OUTCOME-JOURNAL-01\same-page-city-host.cjs --host-run
```

Diagnostic mode remains available via `--host-run --diagnostic-png` and has no click route. Do not retry any run whose journal contains INTENT without a terminal ACKNOWLEDGED record; treat it as UNKNOWN. Inspect the PNG and result.json diagnostics for the unique attempt. These instructions are offline documentation only; no host or approval action was performed.

## Pins

Base source: `scratch/G42-TASK04-OP-SAME-PAGE-CITY-HOST-01/same-page-city-host.cjs`, 18,711 bytes, SHA-256 `5f0d2c6b245408945c5b6cea89d67169c4a51575a5a545be0ed92d97c37379a8`.
The frozen G42 seq9026 author is unavailable in this closed tree; DEFENSE_ABSENT remains. The exact G43 artifact sizes and hashes are in MANIFEST.sha256 (manifest excludes itself).
