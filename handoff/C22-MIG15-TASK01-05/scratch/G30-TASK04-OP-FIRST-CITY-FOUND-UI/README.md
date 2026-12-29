# C22/MIG15/TASK04/G30/OP/FIRST-CITY-FOUND-UI/01

This is a new, separate host-runner copy based on the visible-state evidence in `scratch/G30-host-ui-08.json` and the diagnostic runner in `scratch/G30-host-ui-08.cjs`. It does not read or replay `07`, and neither source evidence file is modified.

## Host step

The runner attaches only to an already-running approved host browser endpoint. It never launches a browser, navigates, or calls product APIs. It requires the public UI prompt `ZAŁÓŻ MIASTO`, exactly one visible canvas as the active map field, a visually inspected highlighted hex, and an explicit `CLICK` confirmation. The entered point is rejected unless it is within the visible canvas bounds. After the click, the operator reads the city name from the UI; the runner stores a minimal capture only when that name appears in visible page text.

Run offline checks from the workspace:

```powershell
node --check scratch\G30-TASK04-OP-FIRST-CITY-FOUND-UI\runner.cjs
node scratch\G30-TASK04-OP-FIRST-CITY-FOUND-UI\runner.cjs --contract-check
```

Host command, from the approved host only, while holding the shared host lock:

```powershell
$env:G30_HOST_FLOCK_HELD='1'
$env:G30_CDP_ENDPOINT='<existing approved host CDP endpoint>'
node scratch\G30-TASK04-OP-FIRST-CITY-FOUND-UI\runner.cjs --host-step
```

The host run is not performed here. If successful, it creates `host-step-result.json` with `flag: wx` semantics (it will not overwrite a prior capture). Session and turn IDs remain `UNKNOWN` unless the host supplies them.

## Current status

Offline-only preparation. No browser was attached, no map click was made, and no city was founded in this run. The available 08 diagnostic capture establishes only the pre-action `ZAŁÓŻ MIASTO` prompt; it does not prove a city name or a successful placement. A host capture is still required for product evidence.
