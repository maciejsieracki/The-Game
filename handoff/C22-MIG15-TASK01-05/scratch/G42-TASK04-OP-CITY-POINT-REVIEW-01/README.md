# G42 TASK04 city point review

Offline implementation for a human-gated point attempt on an already-open host game page. The host command only attaches to the supplied existing CDP endpoint; it does not launch Chrome or navigate the page. It verifies immutable `host-8811-a.json` baseline evidence, verifies `host-8595-a/result.json` as the no-click diagnostic that pinned the G40 point driver, and verifies the G40 click-driver bytes plus the pinned G41 public city-list counter. It uses the 8811 result as a historical zero-city/turn-1 baseline, saves `host-output/<attemptId>/map-review.png`, and waits for a bounded human approval on the same page.

The attempt ID, saved PNG SHA-256, and `(x,y)` point are displayed together. The human must inspect the PNG and, only if choosing to approve, manually enter `APPROVE <attemptId> <mapSha256> <x>,<y>` with the values shown by that run. The tuple is not precreated, issued, or logged by this package. The runner rechecks the same page and PNG during the wait and just before the click, and tracks top-frame navigation. A timeout, any screenshot byte change, page navigation or URL change, stale or mismatched input, failed canvas hit test blocks with zero map clicks. Following matching approval, there is one `page.mouse.click` call maximum, then a public city-list read loop using the pinned G41 UI probe; its toolbar open/close is read-only UI navigation and never targets the map. There is no retry map click.

The path follows G40's `assertCanvasReady` canvas-only hit test and single map-point click contract. The count reread uses G41's `runCityListStep`, which reads the visible city-list empty state or rows and returns to the map. Baseline evidence `scratch/host-8811-a.json` is pinned to SHA-256 `4a5010bfd86323b020df308722d6fa2c65489aa3d2d4dc31b7828beb2b31d7fa` and must record 0 cities, turn 1 unchanged, return to map, and no prior map click. The G40 driver is pinned at `d5c67946f36f6696fca51ad850f2946b9b85570e740843935c994c6dd67d0f86`; the G41 city-list step is pinned at `9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4`.

## Offline checks

```powershell
node --check scratch/G42-TASK04-OP-CITY-POINT-REVIEW-01/point-review.cjs
node --check scratch/G42-TASK04-OP-CITY-POINT-REVIEW-01/point-review.test.cjs
node scratch/G42-TASK04-OP-CITY-POINT-REVIEW-01/point-review.test.cjs
```

The offline negative test covers mismatched input, PNG change, and timeout. Each proves the gate remains at zero clicks. No host command was invoked and no approval was entered or generated.

## Explicit host command

Run only on the authorized host after taking the shared flock. Supply the actual existing CDP endpoint, exact URL of the already-open map page, a point selected from the PNG review. This package is not qualified for a product action until the authorized human inspects the saved PNG and chooses whether to enter the exact current attempt/SHA/point tuple in the waiting terminal.

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_PLAYWRIGHT_MODULE = '<absolute host path to playwright-core/index.js>'
node scratch\G42-TASK04-OP-CITY-POINT-REVIEW-01\point-review.cjs --host-run --endpoint '<existing host CDP endpoint>' --page-url '<exact already-open game page URL>' --x '<reviewed x>' --y '<reviewed y>' --timeout-ms 60000
```

The host evidence is used as the zero-city/turn-1 baseline; after the approved point action, the G41 public city-list UI probe rereads the visible count. The timeout is bounded to 5–120 seconds. No host execution occurred for this deliverable. The workflow remains STOP, P8 remains HOLD, and runtime is not qualified.






