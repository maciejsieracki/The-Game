# Host runner dependency preflight

This read-only preflight checks the actual Playwright package directory provided by the approved host, its installed version, package.json SHA-256, resolved entrypoint, and the dependency path that the selected runner itself will load. It performs all checks before any browser attach. It never imports Playwright, launches Chrome, or calls CDP.

## Host command

Run in PowerShell from the migration root; these assignments point to the existing host package and runner 7770 copy:

```powershell
$env:G30_HOST_PW_DIR = (Resolve-Path 'scratch/G30-host-pw1561/node_modules/playwright-core').Path
$env:G30_RUNNER_DIR = (Resolve-Path 'scratch/G30-TASK04-OP-UI-SETUP-DEFENSE-01').Path
$env:G30_RUNNER_FILE = (Resolve-Path 'scratch/G30-TASK04-OP-UI-SETUP-DEFENSE-01/runner.cjs').Path
node scratch/G30-TASK04-OP-HOST-RUNNER-DEPENDENCY-PREFLIGHT/preflight.cjs --inspect
Remove-Item Env:G30_HOST_PW_DIR,Env:G30_RUNNER_DIR,Env:G30_RUNNER_FILE
```

`READY_BEFORE_ATTACH` is possible only when the installed package version is exactly `1.56.1`, its package.json SHA is the host pin, the runner declares the same version, and the dependency path the runner requires resolves to the same pinned host package directory. If any fact is missing or paths differ, output is `BLOCK_BEFORE_ATTACH`; the preflight does not guess or attach.

The offline contract exercises two fail-closed negatives without a host: changed dependency version and active file URL pointing to a different build. It confirms `attachAttempts: 0`.
