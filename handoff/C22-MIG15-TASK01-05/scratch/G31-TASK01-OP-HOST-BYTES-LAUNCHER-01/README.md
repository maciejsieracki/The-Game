# C22/MIG15/TASK01/G31/OP/HOST-BYTES-LAUNCHER/01

Host-only measurement launcher for the original CDP loaded response bytes. It is read-only with respect to the product: it serves the four pinned files from `scratch/host-task14-cfbe3ae0-02`, starts a fresh headless Chrome with audio muted, and captures the four original responses from Chrome's CDP `Network.getResponseBody` before any other navigation. It does not hand off a turn, click product UI, save game state, or refetch asset URLs.

The launcher has to run on the host while the shared C22 heavy-work flock is already held. The host invocation must set `C22_HOST_FLOCK_HELD=1` only inside that lock scope and provide a nonsecret `C22_DISPOSABLE_COPY_ID`. The launcher refuses a missing lock marker and always owns the Chrome process it starts. Chrome uses a fresh Playwright profile and one context/page; before navigation it checks that Chrome exposes exactly one page target and exactly one mapped `about:blank` page. The loopback server binds to `127.0.0.1` with port `0`, so the operating system assigns a fresh port. Browser routing aborts requests outside that exact loopback origin.

The G30 producer input is SHA-pinned to `5c63c4d1d3e1a4c2155404f2cc74936dd626e5587e9f40dce001e6053ba56503`. The launcher also verifies all four local build assets against the pinned byte lengths and SHA-256 values before starting Chrome. The producer's CDP response capture is reused as a library; the old G30 bridge is not invoked.

## Host invocation

Run only in the host environment, under the established `/workspace/scratch/c22-heavy.lock` flock wrapper. Set `C22_DISPOSABLE_COPY_ID` and, if needed, `C22_PLAYWRIGHT_MODULE` to the host's installed Playwright Core module. Do not start Chrome from the sandbox. The only command passed to the launcher is:

```powershell
node .\scratch\G31-TASK01-OP-HOST-BYTES-LAUNCHER-01\launcher.cjs --host-run
```

Successful and blocked reports are printed as JSON. A successful capture means only that the original page responses matched the four build pins; it does not qualify UI, game behavior, persistence, or any subsequent task.

## Offline checks

```powershell
node --check .\scratch\G31-TASK01-OP-HOST-BYTES-LAUNCHER-01\launcher.cjs
node --check .\scratch\G31-TASK01-OP-HOST-BYTES-LAUNCHER-01\launcher.test.cjs
node --test .\scratch\G31-TASK01-OP-HOST-BYTES-LAUNCHER-01\launcher.test.cjs
```

The tests cover flock-marker refusal, refusal of a foreign or extra page target, strict one-blank-target inventory, cleanup after an error, and the local input pins. They do not launch Chrome.
