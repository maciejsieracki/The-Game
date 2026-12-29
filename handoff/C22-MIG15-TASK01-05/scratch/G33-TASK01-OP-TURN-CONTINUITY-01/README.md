# C22/MIG15/TASK01/G33/OP/TURN-CONTINUITY/01

This host-only scenario composes the pinned G32 CDP-BUFFER adapter with a new reusable UI14 driver on the same Playwright page target. The buffer captures the original pinned build responses once. The UI14 driver follows the existing new-game setup through the first-turn city-placement prompt. The continuity harness samples the main-frame identity before and after that transition and requires the same target ID, frame ID, and loader ID. Any observed cross-document frame navigation is BLOCK. It does not replay 7978.

## Host invocation

Run only through the host's approved isolated headless Chrome invocation while the shared flock is held. The host must provide `C22_HOST_FLOCK_HELD=1` and a disposable copy ID. The bundled UI14 driver and referenced CDP-BUFFER adapter have fixed SHA-256 pins checked before execution. Optional `C22_UI14_DRIVER_MODULE` and `C22_UI14_DRIVER_SHA256` overrides must be provided together. `C22_BUILD_DIR` and `C22_PLAYWRIGHT_MODULE` may be overridden by the host.

```powershell
node .\scratch\G33-TASK01-OP-TURN-CONTINUITY-01\launcher.cjs --host-run
```

This task did not run Chrome. No real UI14 transition has been shown to preserve the document; the host run is still required. Offline tests do not establish P7 or host runtime.

## Offline tests

```powershell
node --check .\scratch\G33-TASK01-OP-TURN-CONTINUITY-01\launcher.cjs
node --check .\scratch\G33-TASK01-OP-TURN-CONTINUITY-01\ui14-driver.cjs
node --check .\scratch\G33-TASK01-OP-TURN-CONTINUITY-01\launcher.test.cjs
node --test .\scratch\G33-TASK01-OP-TURN-CONTINUITY-01\launcher.test.cjs
```

Tests exercise stable identity, loader replacement, cross-document navigation events, missing host lock/driver conditions, and incomplete frame identity using mocks only.
