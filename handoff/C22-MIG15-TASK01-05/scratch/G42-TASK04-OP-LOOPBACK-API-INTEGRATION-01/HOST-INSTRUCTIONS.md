# Host instructions

This package is an offline integration for frozen build `cfbe3ae0`. It composes the pinned G32 transport, the UI14 first-turn driver, and the public city-list probe. The host command is opt-in. It requires the authorized host to hold the existing shared flock and provide a disposable copy identifier and absolute Playwright module path.

Exact command, from the migration-C22 workspace root:

```powershell
$env:C22_HOST_FLOCK_HELD = '1' # set only while the host actually holds the shared flock
$env:C22_DISPOSABLE_COPY_ID = '<host-issued disposable copy id>'
$env:C22_PLAYWRIGHT_MODULE = '<absolute host path to playwright-core/index.js>'
node scratch/G42-TASK04-OP-LOOPBACK-API-INTEGRATION-01/loopback-api-integration.cjs --host-run
```

The host may set `C22_BUILD_DIR` to its disposable copy of the exact `cfbe3ae0` build. Otherwise the command uses `scratch/host-task14-cfbe3ae0-02`. The entry verifies all four build payloads before listening. It binds a dynamic `127.0.0.1` port, uses the pinned CDP response-capture adapter, drives the setup only to the first-turn city-placement prompt, then calls the preserved `runCityListStep(page)`. That step reads the public city list and returns to the map. It does not click the map, city row, or turn control.

The output reports `runtimeQualified: false` even after a successful observation. STOP remains in force, P8 remains HOLD, and no LIVE action is included. This package did not invoke the host command or launch Chrome.
