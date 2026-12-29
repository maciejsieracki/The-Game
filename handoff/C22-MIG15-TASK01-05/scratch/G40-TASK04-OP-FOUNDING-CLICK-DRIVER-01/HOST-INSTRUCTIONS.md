# Host instructions — G40 founding canvas click

**This artifact has not run against Chrome or the game.** It is an offline-prepared host action. The first live result remains blocked until the authorized host runs it through the existing Chrome host.

## Pinned inputs

- Producer seq8432: `scratch/G39-TASK04-OP-CITY-FOUNDING-PATH-01/city-founding-path.cjs`, 2,740 bytes, SHA-256 `2ab2ddd8efe3cb507bc645685ef36f75e3efdec9b9b509e0908e29d7b1f79a23`. The driver checks this exact pin and calls the producer's `validateFounding`; it does not edit or copy the producer.
- Frozen build: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Host entry record: `scratch/host-8329-a.json`, SHA-256 `7d7aaf0e6309e8b2c647937c4f0debe7bbc5a906532b2d5e0a0ad22af322de25`.
- Frozen source reference carried from the pinned producer report: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. The local git object check could not resolve it because this checkout attempted an unavailable remote credential fetch; no HEAD-derived data is used.

## Host procedure

1. Use the existing host-launched Chrome and the intended game tab. Do not start a browser from this script. Navigate to the prepared game and reach the first city placement prompt using the normal game UI.
2. Read the visible player city-count UI. It must explicitly show zero. Find the CSS selector for that one visible count element, and visually choose a highlighted legal land site on the map. Record its viewport CSS pixel coordinates.
3. Remove any modal or overlay using its normal visible UI controls. The runner blocks if a visible dialog or overlay remains.
4. On the host, set `C22_PLAYWRIGHT_MODULE` to the host's absolute `playwright-core` module path. Run:

   ```powershell
   node .\scratch\G40-TASK04-OP-FOUNDING-CLICK-DRIVER-01\founding-click-driver.cjs `
     --host-run --endpoint http://127.0.0.1:9222 `
     --city-count-selector '#replace-with-visible-count-selector' --x 640 --y 420
   ```

   Replace the selector and coordinates with the values observed in the host UI. The count selector must resolve to exactly one visible element whose text gives an explicit city count. The point must be inside the visible canvas.
5. The script checks the canvas hit-test after overlay removal, performs exactly one real `page.mouse.click`, polls the same visible count UI, then passes the observed 0→1 increment through producer seq8432. It reports `FIRST_CITY_CONFIRMED` only for that exact increment. Any missing count, failed hit-test, overlay, or unexpected count is a block/failure and must not trigger an automatic retry.

The host action uses only the visible page and Playwright input. It does not read page globals, game objects, save data, IndexedDB, local storage, or private state. No live evidence can be claimed from this offline package or its mocked tests.
