# G30 TASK04 UI setup — DEFENSE-01

This separate defense copy removes the private `window.__empireRecruitTestDebug` dependency. It reads owned-city count from the public card text `miasta: capable/total`, resource limits from the visible basket, and quantity only through visible `+`/`−` controls.

## Build and active-tab binding

Before attaching to CDP, the runner requires `G30_FROZEN_BUILD` and verifies exact byte counts and SHA-256 for the four frozen CFBE files listed in `runner.cjs`. After attach, it accepts exactly one context and one already-open page, and requires that page URL to be the `file://` URL of that pinned build's `index.html`. Any absent/mismatched build, different page URL, or ambiguous page count is a concrete BLOCK before UI edits. It never navigates or launches Chrome.

## Host usage

On the approved host only, install pinned Playwright, hold the host flock, set `G30_HOST_FLOCK_HELD=1`, `G30_CDP_ENDPOINT`, and `G30_FROZEN_BUILD` to the exact pinned build directory. Then run one case:

```powershell
node scratch\G30-TASK04-OP-UI-SETUP-DEFENSE-01\runner.cjs --host-prepare 12
node scratch\G30-TASK04-OP-UI-SETUP-DEFENSE-01\runner.cjs --host-prepare 42
node scratch\G30-TASK04-OP-UI-SETUP-DEFENSE-01\runner.cjs --host-prepare 42 insufficient-cities
node scratch\G30-TASK04-OP-UI-SETUP-DEFENSE-01\runner.cjs --host-prepare 12 missing-panel
node scratch\G30-TASK04-OP-UI-SETUP-DEFENSE-01\runner.cjs --host-prepare 12 hidden-panel
```

A successful preparation reports `PREPARED_NOT_PURCHASED` only when the public UI shows exactly 12 or 42 total cities, a row is capable in all of them, and the visible resource cap is exactly N-1. The purchase control is never clicked. A mismatch after setting the draft triggers visible-control cleanup and is recorded separately in `result.json`.

`--contract-check` verifies pins, public-DOM source contract, distinct missing/hidden panel guards, the 12/42 resource-cap math, and no-navigation policy offline. It is not a game runtime test. No Chrome/WSL/product was used for this defense.
