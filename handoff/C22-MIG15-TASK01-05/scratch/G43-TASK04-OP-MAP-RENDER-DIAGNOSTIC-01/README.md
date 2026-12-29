# C22/MIG15/TASK04/G43/OP/MAP-RENDER-DIAGNOSTIC/01

This isolated OP WIP adds an attach-only `--diagnostic-only` reader. It observes one already-open browser page at an exact caller-supplied URL through a host-supplied CDP WebSocket. It does not navigate, launch a browser, invoke UI14, open or close app panels, click, submit, send, commit, advance turns, request approval, or retry an action. It cannot establish that the current page is the intended game map; every result records `mapStateEstablished: false` and `turnChanged: NOT_OBSERVED`.

## What the read-only diagnostic records

- It inspects visible canvas elements and selects the largest visible canvas by area. Canvas candidates and separate visible HUD controls/text are reported independently.
- It captures the actual canvas element bitmap with `HTMLCanvasElement.toDataURL('image/png')` and a separate full-page compositor screenshot. HUD text cannot make the canvas backing-bitmap sample appear nonempty.
- It samples at 250 ms intervals by default, requiring two identical, nonempty canvas PNG hashes. The timeout is bounded to 1–60 seconds; default is 12 seconds.
- It records loading overlay text and the last visible progress phase (for example `Tworzenie świata` and `3/10 - Ląd i ocean`) plus bounded turn-text observations and whether those text observations were stable.
- It records console errors and uncaught exceptions emitted while attached.
- It probes WebGL2/WebGL on a detached, temporary canvas and records that the game canvas context was not touched.
- A stable canvas with a visible loading overlay stays blocked. A blank backing readback is reported as `CANVAS_READBACK_BLANK_TIMEOUT` with both PNGs and HUD evidence.

WebGL with `preserveDrawingBuffer=false` can yield a blank `toDataURL` readback even if the compositor displayed a frame. The report states this caveat and does not qualify game rendering or product behavior. A canvas readback error also blocks.

## Host integration command (not run here)

The host supplies a CDP WebSocket for its already-open browser and the exact current page URL. The diagnostic attaches to the unique matching page, samples only that target, detaches its CDP session, and leaves the external browser/page open.

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_DISPOSABLE_COPY_ID = '<host-issued disposable copy id>'
$env:C22_DIAGNOSTIC_CDP_WS = '<host-supplied ws:// or wss:// browser endpoint>'
$env:C22_DIAGNOSTIC_TARGET_URL = '<exact current URL of the already-open page>'
$env:C22_RENDER_TIMEOUT_MS = '12000'
node scratch\G43-TASK04-OP-MAP-RENDER-DIAGNOSTIC-01\same-page-city-host.cjs --host-run --diagnostic-only
```

The command writes `result.json`, `render-canvas.png`, and `render-full-page.png` under a unique `host-output/<attemptId>` directory. It does not require the Playwright module or start a separate browser. Do not pass an endpoint or URL for a page you do not intend to observe.

## Offline regression

```powershell
node --check scratch/G43-TASK04-OP-MAP-RENDER-DIAGNOSTIC-01/same-page-city-host.cjs
node --check scratch/G43-TASK04-OP-MAP-RENDER-DIAGNOSTIC-01/render-readiness.cjs
node scratch/G43-TASK04-OP-MAP-RENDER-DIAGNOSTIC-01/render-readiness.test.cjs
```

The regression uses a synthetic blank canvas backing bitmap, a stable nonempty bitmap, a HUD-rich historical full-page screenshot, and the v137 loading-overlay observation. A fake CDP transport verifies the reader does not issue page navigation, input, target close, or browser close commands. This is offline logic coverage only; this turn did not connect to a browser or run a host.

## Provenance and boundaries

- Reservation: seq9375. Completed independent defense EVAL reservation: seq9300; positive offline defense result/pins: seq9366–9371. The original journal EVAL BLOCK seq9227–9230 remains in force and is copied unchanged as `UPSTREAM-JOURNAL-BLOCK.md`.
- Defense base source: `scratch/G43-TASK04-DEFENSE-ATTEMPT-ONCE-01/same-page-city-host.cjs`, 24,731 bytes, SHA-256 `1e990f1ef5b164b898bf2cfc436355e9736ac5846f5e4fee9e62e6d0f1a7db65`. Original OP seq9159: 21,306 bytes, SHA-256 `57a23e498530d223b906e63327b29a2971fa2302233bbf2d250f84f55ba1a2ed`; original reservation seq9112 and outputs seq9159–9168 are unchanged.
- Historical `host-same42-b.json` and its PNG are copied under `fixtures/`. The prior JSON says `DIAGNOSTIC_PNG_ONLY`, stable screenshot hashes, `chromeLaunched: true`, and no click. It is historical host evidence, not an action from this task.
- Historical v137 `host-9376-a/result.json` and `screen.png` are also copied under `fixtures/`. The result records `BLOCK`, `MAP_COVERED_OR_AMBIGUOUS`, one canvas, `mapUncovered: false`, empty turn text, and false map/turn click flags. The screen visibly shows the `Tworzenie świata` overlay at `3/10 - Ląd i ocean`. It is prior host evidence. This new diagnostic does not remove that overlay or claim the map state.

No Chrome, host, product, approval, click, or P8 action occurred in this sandbox. See `MANIFEST.sha256` for exact current artifact pins.
