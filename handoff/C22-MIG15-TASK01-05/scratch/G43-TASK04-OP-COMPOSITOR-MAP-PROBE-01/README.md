# Compositor map probe — offline OP artifact

Task key: `C22/MIG15/TASK04/G43/OP/COMPOSITOR-MAP-PROBE/01`

This CommonJS module accepts an externally supplied, already-open Playwright `page`. It never launches a browser, navigates, clicks, sends, approves, commits, or changes turn. It takes one canvas `toDataURL` readback and exactly two independent clipped `page.screenshot` captures. The two compositor clips must be disjoint, lie over the visible canvas, and avoid detected UI/overlay rectangles; the module checks them again after capture. If it cannot prove the crop bounds safe, it returns/throws BLOCK.

## Host integration (manual, existing page only)

From the host that already owns the desired Playwright page, make the output directory first and invoke the module against that same page object:

```js
const { runCompositorMapProbe } = require('./scratch/G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01/compositor-map-probe.cjs');
const result = await runCompositorMapProbe({
  page: alreadyOpenPage,
  outputDir: './scratch/host-compositor-probe-attempt-01',
  timeoutMs: 8000,
  captureGapMs: 100,
});
```

The caller is responsible for making the output directory uniquely and safely before invocation. Do not pass a newly created page, and do not add navigation or input actions around the call. The module pins and verifies the render PNG analyzer before it proceeds. A report with `COMPOSITOR_NONEMPTY_CANVAS_READBACK_BLANK` means only that both selected compositor crops contain visible pixel variation while the canvas readback looks blank. `SAFE_MAP_CROPS_AND_CANVAS_READBACK_BLANK` means both measurements were blank. `COMPOSITOR_CROPS_MIXED` is inconclusive. None of these statuses establish that the map is correct, identify game objects, authorize a point, or permit a commit. All reports hard-code `mapStateEstablished:false`, `pointAuthorized:false`, `pointCommitAllowed:false`, `clickCount:0`, `approvalPath:false`, `workflow:STOP`, and `p8:HOLD`.

The probe captures the page URL and visible turn text before/after; any drift blocks the result. It cannot establish that the page is in the intended game state or that a cover is absent outside the two crops. The supplied host result recorded no loading overlay (`active:false`, `lastPhase:null`), with visible turn `TURA 1 · 4000 P.N.E.` stable for 44 samples; it still recorded `BLOCK_RENDER_NOT_READY / CANVAS_READBACK_BLANK_TIMEOUT` after 43 samples. That evidence does not establish map state.

## Offline regression

Run only the synthetic fake-page tests (no browser or host):

```powershell
node scratch/G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01/compositor-map-probe.test.cjs
```

Cases cover a flat empty background, HUD-only pixels excluded from both selected clips, and compositor-visible varied pixels with a blank canvas readback. Every case asserts exactly two clipped captures and no approval, point authorization, click, state change, or live qualification.
