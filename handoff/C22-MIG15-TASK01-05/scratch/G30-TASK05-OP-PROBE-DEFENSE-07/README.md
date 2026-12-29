# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-07

## Scope and retained behavior

This copy retains the exact closure-free `readPublicCityPanel` callback and its active-city gate. The host browser fixture still checks viewport and ancestor overflow clipping, including hidden, off-screen, fully clipped, partial, and nested scroll cases. No Chrome or product runtime was used in this task.

## CDP initialization and teardown

Both host paths use `connectHostPage`: it performs `connectOverCDP`, validates the context, and opens the owned page. If a browser handle exists but context/page creation fails, the helper detaches the local Playwright connection before propagating the original error. If `connectOverCDP` rejects before yielding a handle, it propagates without calling any remote browser close. Later host-path cleanup closes the owned page and locally detaches. `browser.close()` is absent.

`--cdp-teardown-test` is offline. It tests a simulated `connectOverCDP` rejection before handle return (0 local and 0 remote closes), a `newPage` rejection (1 local, 0 remote), and successful helper return plus detach (2 local total, 0 remote). It also statically checks both host paths and absence of `browser.close()`.

The local private hook is guarded by exact byte and SHA-256 pins, not just package version. Pins cover `package.json`, `lib/client/Browser.js`, `lib/client/connection.js`, `lib/client/browserType.js`, and `lib/client/channelOwner.js`, which define the attach result, `_connection` ownership, and close behavior used by this probe. A mismatch blocks before loading Playwright.

## Offline checks

```powershell
node --check scratch\G30-TASK05-OP-PROBE-DEFENSE-07\probe.cjs
node scratch\G30-TASK05-OP-PROBE-DEFENSE-07\probe.cjs --cdp-teardown-test
node scratch\G30-TASK05-OP-PROBE-DEFENSE-07\probe.cjs --callback-test
node scratch\G30-TASK05-OP-PROBE-DEFENSE-07\probe.cjs --contract-check
```

## Host commands (not run)

```powershell
node scratch\G30-TASK05-OP-PROBE-DEFENSE-07\probe.cjs --visibility-host-test
node scratch\G30-TASK05-OP-PROBE-DEFENSE-07\probe.cjs --host-run
```

These require the approved host lock and existing host Chrome CDP endpoint. `--host-run` also requires the pinned build and A/B fixture environment values. Live CDP behavior and pinned-build DOM/game results remain BLOCK under the task restriction.
