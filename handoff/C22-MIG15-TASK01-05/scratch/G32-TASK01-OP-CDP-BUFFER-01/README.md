# C22/MIG15/TASK01/G32/OP/CDP-BUFFER/01

Offline implementation of a host adapter for retaining the four original CDP response bodies. It starts an isolated, muted, headless Chrome only in the host invocation, serves the four unchanged pinned build files on dynamic loopback, enables CDP `Network` with explicit response buffers before its single navigation, and reads those original response bodies through `Network.getResponseBody`. It does not refetch the URLs.

The budgets are 64 MiB per response and 128 MiB total. The four pinned resources total 96,015,467 bytes; the largest is 39,999,512 bytes. The local build byte counts and SHA-256 values are validated before Chrome starts.

## Host invocation

Run only in the authorized host environment while the shared C22 heavy-work flock is held. The host wrapper must set `C22_HOST_FLOCK_HELD=1` only inside that lock scope and provide a nonsecret `C22_DISPOSABLE_COPY_ID`. Optionally set `C22_BUILD_DIR` or `C22_PLAYWRIGHT_MODULE` when the host locations differ. The adapter chooses a dynamic loopback port and rejects a `C22_GAME_URL` override.

```powershell
node .\scratch\G32-TASK01-OP-CDP-BUFFER-01\launcher.cjs --host-run
```

No host run was performed for this offline task. The eviction recorded by `scratch/host-8097-a.json` cannot be repaired retroactively; this adapter captures a fresh original response set in its own disposable copy. It does not change or replace any pins.

## Offline checks

```powershell
node --check .\scratch\G32-TASK01-OP-CDP-BUFFER-01\launcher.cjs
node --check .\scratch\G32-TASK01-OP-CDP-BUFFER-01\launcher.test.cjs
node --test .\scratch\G32-TASK01-OP-CDP-BUFFER-01\launcher.test.cjs
```

The tests cover `Network.enable` options and ordering before the one navigation, the body-eviction failure path, duplicate URL/refetch rejection, pin validation, and host preflight. They use synthetic small bodies and do not launch Chrome or qualify the pinned large responses.
