# Host instructions — diagnostic-only observation

This command is prepared for the authorized host and has not been run here. It requires an already-open page; it will not create the map state. The host supplies the browser's CDP WebSocket endpoint and the exact page URL that the observer should attach to.

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_DISPOSABLE_COPY_ID = '<host-issued disposable copy id>'
$env:C22_DIAGNOSTIC_CDP_WS = '<host-supplied ws:// or wss:// browser endpoint>'
$env:C22_DIAGNOSTIC_TARGET_URL = '<exact current URL of the already-open page>'
$env:C22_RENDER_TIMEOUT_MS = '12000'
node scratch\G43-TASK04-OP-MAP-RENDER-DIAGNOSTIC-01\same-page-city-host.cjs --host-run --diagnostic-only
```

The reader attaches to exactly one existing target URL. It uses CDP inspection and screenshots only, then detaches its DevTools session. It does not navigate, interact with page controls, create a game, send/commit, change turns, close the target/browser, or ask for approval. `mapStateEstablished` is false and `turnChanged` is `NOT_OBSERVED` in its report.

The output directory includes the separate canvas backing PNG, the full-page PNG, and JSON with visible HUD controls/text, loading overlay and last phase, turn text observations, console errors, WebGL probe status, and bounded canvas frame stability. The canvas image comes from `canvas.toDataURL`, not the page compositor, so overlay/HUD pixels do not turn a blank canvas readback into a nonempty one. Full-page capture remains useful for comparing the HUD and overlay.

If the `Tworzenie świata` overlay remains visible, the result stays blocked even if the canvas bitmap itself stabilizes. A blank readback reports `CANVAS_READBACK_BLANK_TIMEOUT`. A nonempty stable surface without the loading overlay reports `RENDER_READY_STABLE`, which means only that the observed canvas backing bitmap was stable; it does not prove that the correct map state is open or that the game is product-ready.

WebGL is probed on a detached temporary canvas. The game canvas context is not queried or altered. Some WebGL pages with `preserveDrawingBuffer=false` can return a blank canvas readback despite a visible compositor frame; the report records this limitation. Do not remove overlays or clear any block based on these diagnostics alone.
