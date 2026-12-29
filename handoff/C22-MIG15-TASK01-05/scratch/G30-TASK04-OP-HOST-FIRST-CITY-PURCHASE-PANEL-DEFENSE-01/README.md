# Host first-city purchase-panel adapter — DEFENSE-01

This separate defense copy responds to EVAL 7894. It does not modify the primary OP runner or product. It never clicks a purchase control.

## Build gate

`verifyBuild()` is run by `--contract-check` against the local frozen build (or `G30_FROZEN_BUILD`) and again in `--host-adapter` before CDP attach or any visible UI action. The checks verify byte count and SHA-256 for all four frozen files. A separate offline negative feeds a deliberately incorrect index hash to the same pin comparator and requires BLOCK.

## Shared CDP safety and real overlay test

The adapter does not call `browser.close()`. It exits only its local Node process after writing the result, without sending a remote Browser.close command.

Before each visible host click (`button[data-city-exit]`, then the Army HUD chip), the adapter inserts a temporary transparent DOM overlay at the control's center, confirms `document.elementFromPoint()` resolves to that overlay, and verifies the 3×3 `topHitIsTarget()` check rejects the covered control. It removes the overlay in a `finally` path, then requires the control to be topmost again before clicking. This is a real DOM-layer check in the host run; it was not run in this task because Chrome was explicitly prohibited.

## Offline checks

```powershell
node --check scratch\G30-TASK04-OP-HOST-FIRST-CITY-PURCHASE-PANEL-DEFENSE-01\runner.cjs
node scratch\G30-TASK04-OP-HOST-FIRST-CITY-PURCHASE-PANEL-DEFENSE-01\runner.cjs --contract-check
```

The contract command verifies the actual four-file build, the pinned Playwright package version/hash, the wrong-hash negative, wrong URL, city-name/metadata guards, the real overlay probe's use before both clicks, no purchase action, and absence of a remote browser close call.

## Host command

On the approved host only, first hold the shared host lock. Supply the actual visible city name and total city count from an authorized capture; do not guess either value. Set build and CDP inputs, then run:

```powershell
$env:G30_HOST_FLOCK_HELD = '1'
$env:G30_CDP_ENDPOINT = '<existing approved host Chrome CDP endpoint>'
$env:G30_FROZEN_BUILD = (Resolve-Path 'scratch/host-task14-cfbe3ae0-02').Path
$env:G30_FIRST_CITY_NAME = '<exact visible city name>'
$env:G30_EXPECTED_CITY_COUNT = '12'
node scratch\G30-TASK04-OP-HOST-FIRST-CITY-PURCHASE-PANEL-DEFENSE-01\runner.cjs --host-adapter
```

Replace `12` with `42` only when that is the verified total. A build hash mismatch stops before attach and before any click. A wrong city or obscured control blocks before its click. The runner is host-only and must not be used from WSL.
