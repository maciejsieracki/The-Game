# CITY-LIST host integration / 01

This is an offline integration package for the frozen Task14 build. It composes a local copy of the SHA-pinned G32 loopback/CDP adapter with `runCityListStep(page)` from CITY-COUNT-UI/01. The entry retains the already-held `C22_HOST_FLOCK_HELD=1` gate, host-provided Playwright module requirement, sandboxed headless Chrome launch, `--mute-audio`, and hardware WebGL-preserving launch flags. It adds before/after DOM diagnostics and screenshots; a BLOCK result also captures a screenshot when a page exists. It never clicks the map, city row, or turn control.

Do not invoke `--host-run` from this task workspace. Only the authorized host may run Chrome. An authorized host invocation is:

```powershell
$env:C22_HOST_FLOCK_HELD = '1' # only while the host actually holds the shared flock
$env:C22_DISPOSABLE_COPY_ID = 'host-provided-copy-id'
$env:C22_PLAYWRIGHT_MODULE = 'C:\absolute\host\path\to\playwright-core\index.js'
node scratch/G41-TASK04-OP-CITY-LIST-HOST-01/city-list-host-entry.cjs --host-run
```

`C22_BUILD_DIR` can point at an authorized local copy of the frozen build; if omitted the entry uses `scratch/host-task14-cfbe3ae0-02`. The entry verifies all four build file hashes before serving. Host outputs are written under this package's `host-output` directory and include `result.json` plus screenshot hashes. The integration and runtime remain **not qualified** until the authorized host performs and independently reviews a host run; no host run was performed for this package.

Offline verification:

```powershell
node --check scratch/G41-TASK04-OP-CITY-LIST-HOST-01/city-list-host-entry.cjs
node --test scratch/G41-TASK04-OP-CITY-LIST-HOST-01/*.test.cjs
```
