# Host runner with explicit Playwright dependency

This is a separate host-oriented copy of runner 7770. It keeps the frozen-build pins, public-DOM setup, no-navigation behavior, and no-purchase guard. Before any CDP attach, it reads the explicit package root `scratch/G30-host-pw1561/node_modules/playwright-core`, checks version `1.56.1`, and checks the package.json SHA-256 pin `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`. It records the resolved package root and entrypoint. Playwright is required from this exact path; it is not resolved through the runner's local node_modules.

## Offline checks

```powershell
node --check scratch\G30-TASK04-OP-HOST-RUNNER-EXPLICIT-DEPENDENCY\runner.cjs
node scratch\G30-TASK04-OP-HOST-RUNNER-EXPLICIT-DEPENDENCY\runner.cjs --contract-check
```

The contract check validates the real host package pin without connecting. It also checks changed-version and mismatched-pinned-URL negatives offline; both block with zero attach attempts.

## Host command

On the approved Chrome host only, first hold the shared host lock. Set the frozen build directory, host lock declaration, and existing CDP endpoint, then run one preparation case:

```powershell
$env:G30_FROZEN_BUILD = (Resolve-Path 'scratch/host-task14-cfbe3ae0-02').Path
$env:G30_HOST_FLOCK_HELD = '1'
$env:G30_CDP_ENDPOINT = '<existing approved host Chrome CDP endpoint>'
node scratch\G30-TASK04-OP-HOST-RUNNER-EXPLICIT-DEPENDENCY\runner.cjs --host-prepare 12
```

Replace `12` with `42` when needed. The runner checks build and dependency pins before attaching. It never navigates or clicks purchase. Missing build, lock, endpoint, dependency path/version/hash, or mismatching active file URL returns BLOCK.
