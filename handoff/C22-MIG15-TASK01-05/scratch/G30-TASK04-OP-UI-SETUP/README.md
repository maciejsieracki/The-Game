# G30 TASK04 partial-purchase UI setup

`runner.cjs` attaches only to an already-running approved host Chrome CDP endpoint. It never launches Chrome, calls `page.goto`, or clicks the purchase button. It finds an already-open isolated game page with the recruitment observer, reads actual owned-city IDs, checks panel visibility, reads the live recruit row, and enters the requested count only through visible `+` controls. It then reads the visible basket's gold, manpower, and stock requirements/availability.

A successful preparation requires an exact 12- or 42-city fixture and a live affordable cap of exactly `N-1`, leaving one requested unit unaffordable. The output is `PREPARED_NOT_PURCHASED`; it records `purchaseClicked:false`. If any precondition fails after entering a draft, the runner clears that draft with visible `−` controls and returns BLOCK. There is no buy/submit action.

## Host usage

Install the pinned dependency on the approved host. Hold the shared host lock, then set `G30_HOST_FLOCK_HELD=1` and `G30_CDP_ENDPOINT` to the existing host Chrome CDP endpoint. Use one of:

```powershell
node scratch\G30-TASK04-OP-UI-SETUP\runner.cjs --host-prepare 12
node scratch\G30-TASK04-OP-UI-SETUP\runner.cjs --host-prepare 42
node scratch\G30-TASK04-OP-UI-SETUP\runner.cjs --host-prepare 42 insufficient-cities
node scratch\G30-TASK04-OP-UI-SETUP\runner.cjs --host-prepare 12 hidden-panel
```

Negative cases must observe a real mismatch (fewer than expected cities or hidden panel). `EXPECTED_BLOCK` means the guard refused before draft edits. A negative precondition that is not present is reported as `FAIL_NEGATIVE_PRECONDITION`.

`--contract-check` verifies no-navigation/no-launch code structure and exercises the negative guard oracle offline. It is not a game/UI runtime test. No host runtime was used for this result.
