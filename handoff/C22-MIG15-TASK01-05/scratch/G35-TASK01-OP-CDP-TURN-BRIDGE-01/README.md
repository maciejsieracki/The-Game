# C22/MIG15/TASK01/G35/OP/CDP-TURN-BRIDGE/01

This host-only bridge composes the pinned G32 original-response capture with the G33 UI14 driver. It observes the loaded menu state, drives UI14 through the initial-game to first-turn city-placement prompt, then records the UI state and CDP events around that boundary. The harness requires an unchanged main-frame target/frame/loader and blocks any observed main-frame cross-document navigation during the transition.

## Host invocation

Run only in the authorized host environment on the assigned disposable copy, with the shared C22 flock already held. Set `C22_HOST_FLOCK_HELD=1` only when the host confirms that lock is held. The host supplies the absolute path to its Playwright module; no Playwright installation is bundled here.

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_DISPOSABLE_COPY_ID = '<host-assigned-disposable-copy-id>'
$env:C22_PLAYWRIGHT_MODULE = '<absolute-path-to-host-playwright-core-entry>'
node .\scratch\G35-TASK01-OP-CDP-TURN-BRIDGE-01\launcher.cjs --host-run
```

The host launcher uses a local ephemeral loopback port and pinned build inputs from `scratch/host-task14-cfbe3ae0-02` by default. `C22_BUILD_DIR` may point to a host-provided equivalent pinned build. The launcher checks the G32 response-capture adapter and G33 UI14 driver hashes before requiring either module. It never replays HOST-RESPONSES.

## Offline checks

```powershell
node --check .\scratch\G35-TASK01-OP-CDP-TURN-BRIDGE-01\launcher.cjs
node --check .\scratch\G35-TASK01-OP-CDP-TURN-BRIDGE-01\launcher.test.cjs
node --test .\scratch\G35-TASK01-OP-CDP-TURN-BRIDGE-01\launcher.test.cjs
```

The tests use only mocked CDP and page objects. They cover stable identity and UI observation, loader replacement, missing first-turn UI, dynamic absolute Playwright resolution, and a cross-document navigation event emitted during the turn driver. Offline checks do not qualify Chrome behavior, host module resolution, response retention, the actual UI transition, runtime, or P7.
