# C22/MIG15/TASK02/G30/OP/HOST-DOM-INTEGRATION/01

This integration test requires the original, unmodified `G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs` at SHA-256 `1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6`. It invokes that code's exported `readHostPublicSnapshot` against an isolated HTML fixture on a real Playwright page. Cases cover a normal public tab click and refusal before click with an overlay, opacity zero on the target, opacity zero on an ancestor, and an `aria-hidden=true` ancestor. Layout dimensions and real `document.elementFromPoint` hits are asserted; no DOM stubs or elementFromPoint mocks are used.

The host command only attaches to already-running host Chrome, creates a new isolated about:blank test page, runs the fixture, and closes that fixture page and the CDP client transport. It never navigates the product tab, opens the game, or changes product state. The fixture is a DOM integration check, not a game test or P7 qualification.

## Commands

Offline pin/token check (does not connect to Chrome):

```powershell
node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION/integration.cjs --contract-check
```

Host DOM integration (requires approved host and host Playwright Core 1.56.1 package):

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION/integration.cjs --host-run
```

No Chrome command was run in this task. The result remains BLOCK/NOT RUN until the documented host command is run by the approved host owner.
