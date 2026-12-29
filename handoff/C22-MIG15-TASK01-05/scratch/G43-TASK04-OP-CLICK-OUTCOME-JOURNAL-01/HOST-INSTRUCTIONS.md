# Host instructions — offline copy only

This file records the prepared command. The subagent did not run Chrome, the host, the game, approval, or a click. No host instructions authorize execution. If a separate authorized host operation is later issued, first provide the same flock-held state, disposable-copy ID, absolute Playwright module, and exact frozen build directory required by the G42 host. From the migration-C22 workspace root, use the isolated entry point:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_DISPOSABLE_COPY_ID = '<host-issued disposable copy id>'
$env:C22_PLAYWRIGHT_MODULE = '<absolute host path to playwright-core/index.js>'
$env:C22_BUILD_DIR = '<absolute host path to the exact pinned build>'
$env:C22_POINT_TIMEOUT_MS = '60000'
node scratch\G43-TASK04-OP-CLICK-OUTCOME-JOURNAL-01\same-page-city-host.cjs --host-run
```

The runner creates `host-output` safely, then creates a unique attempt directory and saves map PNG diagnostics before asking for coordinates or approval. It durably writes an INTENT journal record and fsyncs it before calling `mouse.click`. A failure before invocation reports REFUSED and zero dispatches. Once invocation begins, any rejected acknowledgement or missing durable terminal record reports UNKNOWN, count 1, and must not be retried. ACKNOWLEDGED is recorded only after the click promise resolves and the journal update is durable.

Diagnostic-only command (no approval or click route):

```powershell
node scratch\G43-TASK04-OP-CLICK-OUTCOME-JOURNAL-01\same-page-city-host.cjs --host-run --diagnostic-png
```

The output remains STOP, P8 HOLD, LIVE false, runtimeQualified false. Do not interpret these offline files or tests as host/product qualification.
