# C22/MIG15/TASK05/G31/OP/PREFLIGHT-PIN-TIMEOUT/01

Offline-only host preflight fixture for the TASK05 startup and process-timeout concern. It checks the SHA-256 and package identity of the existing local `playwright-core` package before invoking a mock connection callback. It then changes one byte in memory and verifies that the callback is not reached. A separate owned Node child deliberately hangs after announcing readiness; the fixture kills that child at a 400 ms deadline and requires it to exit within 2.9 seconds.

Run from the migration root with:

```powershell
node scratch/G31-TASK05-OP-PREFLIGHT-PIN-TIMEOUT-01/runner.cjs
```

This verifies the guard and child-process timeout in an offline mock. It does not import Playwright, launch or connect to Chrome, exercise host transport code, replay seq 7998, or establish any seq 7998 receipt or runtime qualification.
