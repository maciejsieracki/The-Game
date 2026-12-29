# C22/MIG15/TASK02/G30/OP/HOST-DOM-INTEGRATION/01 — RESULT / BLOCK

UTC: 2026-12-28 20:12:20 UTC

## Result

**BLOCK / HOST INTEGRATION NOT RUN**, per instruction not to run Chrome. `integration.cjs --contract-check` passed offline and verified the untouched original `probe.cjs` pin and host Playwright Core 1.56.1 package pin.

The host command runs five isolated real-browser layout cases against the original exported reader: one normal public click plus refusal with an occluding overlay, opacity-zero button, opacity-zero ancestor, and aria-hidden ancestor. The page uses real CSS layout and actual `document.elementFromPoint`; no DOM mocks are used. It creates a new fixture page through the existing host browser connection and does not navigate or mutate a game/product page. This is not P7 game evidence.

## Commands

Offline check run:

```text
node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION/integration.cjs --contract-check
```

Host command provided, not run:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION/integration.cjs --host-run
```

## Identity and artifacts

- Original input `scratch/G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs`: 33249 bytes, SHA-256 `1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6` (unchanged).
- Host Playwright package manifest: 1454 bytes, SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`, version `1.56.1`.
- Codex session ID: UNKNOWN.
- Game session ID / turn ID: UNKNOWN (fixture is not a game session).
- No Chrome was connected; no WSL or Codex/product action was performed.
