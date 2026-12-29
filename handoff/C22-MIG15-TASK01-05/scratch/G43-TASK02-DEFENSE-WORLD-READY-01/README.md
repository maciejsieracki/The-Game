# C22/MIG15/TASK02/G43/DEFENSE/WORLD-READY/01

This defense layer waits after the existing PAGE-SESSION adapter reaches game start. It is separate from the PAGE-SESSION package: `adapter.cjs` and its contract remain unchanged. The caller passes the same existing Playwright `page` to `waitForWorldReady(page)` and retains ownership of it.

## Integration

```js
const { waitForWorldReady } = require('./world-ready.cjs');

const { page: livePage, report } = await waitForWorldReady(existingPage, {
  timeoutMs: 90000,
  pollMs: 250,
  stableForMs: 750,
});
if (report.status !== 'WORLD_READY') {
  // Keep the caller-owned page open. report.lastObservedPhase records the last view.
}
```

The waiter observes the frozen `.civ-map-load-overlay`, `.civ-map-load-title`, `#civ-map-load-phase`, and `#civ-map-load-elapsed` elements. The recognized “Tworzenie świata” overlay is a wait phase. Readiness is reported only after it disappears and one uncovered full-size canvas plus visible `Tura N` evidence remain stable across the configured interval. Both observations and the complete wait are bounded. The default bound is 90 seconds; accepted `timeoutMs` values are limited to 1–300,000 ms.

A visible hotseat handoff or any other visible modal/overlay blocks immediately. On timeout, the result is `BLOCK`, with the last observed generation phase or map-evidence phase in `report.lastObservedPhase`. The code only reads the page and waits. It does not dismiss an overlay, click, send, commit, advance a turn, close the page, or change product state.

## Offline verification

```powershell
node --check world-ready.cjs
node --check world-ready.test.cjs
node world-ready.test.cjs
node verify-frozen-inputs.cjs
```

The fake-page tests cover the observed 3/10 generation overlay resolving to a stable map, generation timeout, foreign overlay, hotseat handoff overlay, covered map, empty turn, changing turn evidence, bounded options, and no click/page close. They do not start a browser or host session.

The unchanged PAGE-SESSION package was rechecked separately from this directory with `node ../G43-TASK02-OP-HOTSEAT-PAGE-SESSION-01/adapter.test.cjs` and `node ../G43-TASK02-EVAL-PAGE-SESSION-CHECK-01/independent-page-session-eval.test.cjs`; its results remain offline-only.

## Provenance and qualification

The frozen source tree is `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. `verify-frozen-inputs.cjs` reads raw Git blob bytes and records the actual blob and SHA-256 for `main.ts`, `mapLoadingOverlay.ts`, `newGameFlow.ts`, and `e-start-params.json` in `source-verification.json`.

EVAL seq9422 was `PASS_OFFLINE_PACKAGE_ONLY / UI UNQUALIFIED`. Its provenance caveat is preserved: PAGE-SESSION `input-pins.json` claims `mainTsSha256` `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78`; raw bytes from the pinned tree produce `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`. The hashes differ. This defense pins the actual tree blob and does not rely on or claim the mismatched hash. Qualification remains HOLD pending explanation.

Host evidence seq9434–9435 is pinned in `host-evidence-pins.json`. It records the actual red host report and screenshot showing `Tworzenie świata`, `3/10 · Ląd i ocean`, elapsed `0:00`. Defense 9234 remains excluded/HOLD.
