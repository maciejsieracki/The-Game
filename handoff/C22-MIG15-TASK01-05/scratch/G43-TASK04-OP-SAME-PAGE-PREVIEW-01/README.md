# Same-page full compositor preview — offline wrapper

Task key: `C22/MIG15/TASK04/G43/OP/SAME-PAGE-PREVIEW/01`

This wrapper creates an image preview for a human to inspect. It accepts a callback returning the already-open Playwright `Page` object and checks that callback returns the same object before and after every observation/capture. It never navigates, reads the map by clicking, chooses coordinates, asks for approval, sends input, or commits anything.

## Host integration

The host must already own the page and create a fresh output directory for this one attempt. Call the module with that page object:

```js
const { runExistingPagePreview } = require('./scratch/G43-TASK04-OP-SAME-PAGE-PREVIEW-01/same-page-preview.cjs');
const result = await runExistingPagePreview({
  existingPageProvider: () => existingPage,
  outputDir: './scratch/host-same-page-preview-attempt-01',
  expectedUrl: 'http://127.0.0.1:50061/index.html',
});
```

The wrapper writes an exclusive, fsynced claim before observing the page. It captures the full-page compositor PNG twice on the same Playwright object and requires byte-for-byte agreement, an unchanged canvas signature, the exact prior turn text, three agreeing turn observations, and no detected loading or overlay elements. The claim reserves the attempt ID even when later checks block; do not retry an attempt ID. On success it writes `<attemptId>-full-page.png` plus `<attemptId>-result.json`; the report contains the PNG byte count and SHA-256. A changed page object, navigation, turn, overlay, screenshot bytes, blank image, timeout, or file collision blocks the preview.

The upstream pinned host diagnostic (`host-9691-a-result.json`) recorded two nonempty compositor crops with differing crop hashes while `HTMLCanvasElement.toDataURL` was blank. That blank WebGL readback is not evidence that the map is empty. The wrapper does not use canvas readback; it requires the two full-page compositor captures and leaves map state unknown. `PREVIEW_READY_FOR_HUMAN_DECISION` means only that a stable PNG is available for human review; it does not authorize or unlock any action.

## Offline regression

```powershell
node scratch/G43-TASK04-OP-SAME-PAGE-PREVIEW-01/same-page-preview.test.cjs
```

The fake-page tests cover matching screenshots, screenshot substitution, turn substitution, page-object substitution, overlay detection, and one-shot attempt ID reuse. No Chrome or host is involved.
