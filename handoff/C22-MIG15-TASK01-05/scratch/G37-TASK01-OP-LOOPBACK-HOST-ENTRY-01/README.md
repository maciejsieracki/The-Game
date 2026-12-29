# G37 TASK01 — loopback host entry

This standalone host entry composes the pinned G32 `createPinnedServer`, `captureBeforeNavigation`, `checkBlankTarget`, and `verifyInputs` exports with the pinned G33 `runUi14FirstTurn` driver. It binds its own server to `127.0.0.1:0`, selects the assigned absolute `C22_PLAYWRIGHT_MODULE`, captures the original pinned build responses through public CDP methods, then invokes UI14 against the same page. Its host report says `OBSERVED`; it does not claim runtime PASS. It always records workflow STOP, P8 HOLD, and LIVE false.

## Host command

Run in the host's disposable build copy with the heavy-work flock already held. Set `C22_PLAYWRIGHT_MODULE` to the host-provided absolute module path. `C22_BUILD_DIR` is optional and defaults to `scratch/host-task14-cfbe3ae0-02` relative to this workspace.

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_DISPOSABLE_COPY_ID = '<host-issued-disposable-copy-id>'
$env:C22_PLAYWRIGHT_MODULE = '<host-provided-absolute-path-to-playwright-core>'
node .\scratch\G37-TASK01-OP-LOOPBACK-HOST-ENTRY-01\loopback-host-entry.cjs --host-run
```

The host wrapper must scope the lock flag to its held-lock invocation and supply the actual disposable copy ID and absolute module path. No Chrome, host command, game, or runtime was invoked for this operator task.

## Offline checks

```powershell
node --check .\scratch\G37-TASK01-OP-LOOPBACK-HOST-ENTRY-01\loopback-host-entry.cjs
node --check .\scratch\G37-TASK01-OP-LOOPBACK-HOST-ENTRY-01\loopback-host-entry.test.cjs
node --test .\scratch\G37-TASK01-OP-LOOPBACK-HOST-ENTRY-01\loopback-host-entry.test.cjs
```

Tests load the real pinned exports, verify module and export rejection paths, bind and close a real ephemeral loopback listener, check callback-result JSON serialization, and reject incomplete host preflight. They remain offline and do not test Chrome or gameplay.
