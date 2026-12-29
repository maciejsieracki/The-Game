# C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-06 — BLOCK

- Result UTC: 2026-12-28 20:17:42 UTC.
- Session/turn/SQLite seq: unavailable in this evaluator workspace. No CDP attach, Chrome, WSL, product, or replay was used.
- Input probe `scratch/G30-TASK05-OP-PROBE-DEFENSE-06/probe.cjs`: 34,499 bytes, SHA-256 `651a837a0ca69ed3d9cc8fea6186dceb62db286c097d9f6fb423ad0cb896e399` (matches assignment).

## CDP teardown assessment

The probe replaces `browser.close()` with `browser._connection.close(new Error(...))`. I inspected the locally installed Playwright Core package, version 1.56.1, package.json SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`. Its `Browser` constructor sets `_shouldCloseConnectionOnClose = false` for an attached browser; public `browser.close()` therefore calls the remote browser channel close. Its client `Connection.close(cause)` instead sets a local closed error, rejects/clears local pending callbacks, and emits a local close event. The private hook does not itself send `Browser.close` or call a remote page/context close. In this installed implementation it is a local Playwright-client teardown, so it should not close Chrome or independent CDP sessions.

Both host paths close only the page they create, then call this local detach in `finally`. `visibilityHostTest` nests the page close in a `try/finally` so detach still occurs if page close rejects. `hostRun` does likewise. The fake teardown test records local close twice and remote browser close zero times. This supports the code path, but it is not live protocol evidence.

Initialization-error coverage is narrower than its label: the fake test manually throws after a fake browser already exists and calls the helper. It does not execute either host function through a failing `connectOverCDP` or failing `newPage`. In source, errors after `browser` is assigned flow through `finally` and detach; if `connectOverCDP` rejects before assigning a browser handle, the wrapper has no handle to pass to `detachOverCDP` and depends on Playwright's internal connect failure cleanup. That case is not deliberately tested. Also, `loadPlaywrightCore()` checks only `package.json.version`, not package.json hash; the examined local package does match the known hash, but another modified 1.56.1 directory could differ.

## Deliberate offline checks

- `node --check .../probe.cjs` — PASS.
- `node .../probe.cjs --cdp-teardown-test` — PASS; source has no `browser.close`, both host functions call local detach, fake success/error helper calls local close twice and remote close zero times.
- `node .../probe.cjs --callback-test` — PASS; exact closure-free callback and 17 city/visibility/queue/leader negatives.
- `node .../probe.cjs --contract-check` — PASS for all four local build pins and public queue/leader tokens; `productRuntime=NOT_RUN`.
- No `--visibility-host-test` or `--host-run` was executed. Real CDP/Chrome runtime remains BLOCK.

## Host command

The README documents:

```powershell
node scratch\G30-TASK05-OP-PROBE-DEFENSE-06\probe.cjs --visibility-host-test
node scratch\G30-TASK05-OP-PROBE-DEFENSE-06\probe.cjs --host-run
```

Both require approved host lock and existing CDP endpoint; the product command also needs A/B fixture values. The code’s local detach is safer by source inspection, but no live independent-session behavior was tested here.

## Limitations

The public callback retains viewport/overflow ancestor intersection and the offline VM cases. The reported real-browser fixture attempt in the OP result was blocked before CDP on a missing host-lock prerequisite; it did not test clipping. The exact pinned-build DOM and real callback layout behavior remain unobserved. The private `_connection` hook is intentionally version-sensitive; the code verifies version 1.56.1 at load but not a content hash.

Verdict: source-level local-detach implementation and deliberate fake teardown test PASS for this installed 1.56.1 implementation; runtime/session isolation BLOCK pending real CDP evidence. The fake initialization-error branch does not cover connection initialization failure before a browser handle is returned.
