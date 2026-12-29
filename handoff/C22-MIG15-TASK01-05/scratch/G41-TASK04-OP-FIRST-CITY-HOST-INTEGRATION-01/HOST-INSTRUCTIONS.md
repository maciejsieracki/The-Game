# G41 TASK04 — first-city host integration

The entry composes the frozen G37 dynamic loopback/CDP/UI14 chain and the G40 first-city action in one page lifecycle: capture the pinned build once, reach the first-turn placement UI, inspect public visible city-count text, and only then consider a map click. It is an executable host entry; this task did not run Chrome, the game, a host wrapper, or the live command.

## Host command

Run only through the authorized host wrapper with the required heavy-work flock already held. The wrapper must set `C22_HOST_FLOCK_HELD=1`, a host-issued `C22_DISPOSABLE_COPY_ID`, and an absolute `C22_PLAYWRIGHT_MODULE` path. The default build is `scratch/host-task14-cfbe3ae0-02` and is SHA-pinned by the G32 adapter.

First run without coordinates to stop safely at the first-turn map and emit `first-city-map-diagnostic.png` plus JSON. Inspect the screenshot in the host and use the public on-screen placement affordance to choose one legal point. Provide viewport CSS pixels with `--point-reviewed` only after that human visual review; without this explicit acknowledgment the script only writes diagnostics:

```powershell
node .\scratch\G41-TASK04-OP-FIRST-CITY-HOST-INTEGRATION-01\first-city-host-integration.cjs --host-run
node .\scratch\G41-TASK04-OP-FIRST-CITY-HOST-INTEGRATION-01\first-city-host-integration.cjs --host-run --point-reviewed --map-sha256 <64-hex-reviewed-screenshot-SHA256> --x 640 --y 420
```

The second command is a separate fresh disposable host run. Replace `640,420` with the reviewed point and replace the digest with `screenshotSha256` from the reviewed diagnostic JSON. The new page screenshot must match exactly or it blocks without a click. The script refuses to click if the visible text does not resolve to exactly one explicit count of zero, if coordinates are missing/non-finite, screenshot digest is missing or differs from the current map, if a modal blocks canvas, or if the point does not hit the visible canvas. It never guesses a point, auto-retries, or invokes hidden application/game state. On a valid reviewed point it performs one click and checks the public UI count for 0→1 through pinned action 8525's validator.

## Public screen clues

At the first-turn boundary, the UI14 driver sees the visible `ZAŁÓŻ MIASTO` prompt and a canvas-centered map. The game help text in the frozen page describes founding through the public **Budowa → Załóż miasto** affordance; where that mode is not already active, the host operator must use the visible UI first. Count discovery reads rendered body text for labels such as `Miasta gracza: 0`, `Miasta: 0`, or `0 miasto`. The driver does not assume a CSS selector because none is pinned in the previous action. The diagnostics JSON records visible buttons, status/ARIA labels, canvas bounds, and their displayed text; if count is missing/ambiguous or no map point is supplied, the screenshot is written before cleanup and no click occurs.

## Offline checks

```powershell
node --check .\scratch\G41-TASK04-OP-FIRST-CITY-HOST-INTEGRATION-01\first-city-host-integration.cjs
node --check .\scratch\G41-TASK04-OP-FIRST-CITY-HOST-INTEGRATION-01\first-city-host-integration.test.cjs
node --test .\scratch\G41-TASK04-OP-FIRST-CITY-HOST-INTEGRATION-01\first-city-host-integration.test.cjs
```

These checks are offline and use mocked page calls plus actual pinned module bytes. They do not qualify Chrome, the host, or gameplay. `OBSERVED` from a future host report remains distinct from runtime PASS; workflow remains STOP, P8 HOLD, LIVE false.


