# Host first-city to public recruitment panel adapter

This adapter uses only an already-running approved host Chrome CDP session. It does not launch Chrome, navigate a tab, call product APIs, edit game files, or submit a purchase. It requires the expected first-city name and total city count as explicit environment values; missing values block instead of being guessed.

The adapter verifies the frozen build's four pinned files and the host Playwright 1.56.1 package SHA before attach. It checks the visible city-view title against `G30_FIRST_CITY_NAME`, verifies the city-exit control is visible and is the top hit target, exits to the map through that visible button, then checks and clicks the visible Army HUD control. It requires the exact public panel `[data-mass-recruitment] #civ-empire-recruit-panel`, visible unit cards, and each card's visible `.erp-meta` with the expected total city count. It does not click any purchase control or change quantity. On success it writes `runs/<UTC>-<nonce>/handoff.json` for the existing runner.

## Offline checks

```powershell
node --check scratch\G30-TASK04-OP-HOST-FIRST-CITY-PURCHASE-PANEL\runner.cjs
node scratch\G30-TASK04-OP-HOST-FIRST-CITY-PURCHASE-PANEL\runner.cjs --contract-check
```

The contract check covers expected-city mismatch (`BLOCK_OTHER_CITY`), an occluded control (`BLOCK_OBSCURED_CONTROL`), correct/incorrect `.erp-meta` city count, and build/dependency pin declarations. These are synthetic guard checks, not runtime observations.

## Host command

On the approved host only, first hold the shared host lock. Supply the actual visible city name from an authorized capture and the intended 12 or 42 total city count; do not infer either value. Set the build path and CDP endpoint, then run:

```powershell
$env:G30_HOST_FLOCK_HELD = '1'
$env:G30_CDP_ENDPOINT = '<existing approved host Chrome CDP endpoint>'
$env:G30_FROZEN_BUILD = (Resolve-Path 'scratch/host-task14-cfbe3ae0-02').Path
$env:G30_FIRST_CITY_NAME = '<exact city name from visible UI>'
$env:G30_EXPECTED_CITY_COUNT = '12'
node scratch\G30-TASK04-OP-HOST-FIRST-CITY-PURCHASE-PANEL\runner.cjs --host-adapter
```

The adapter leaves the visible army/recruitment panel open for the existing partial-purchase runner. It reports `BLOCK` if the visible city differs, either control is obscured, the panel is missing/hidden, `.erp-meta` disagrees with the expected city count, or any pin/host precondition fails.
