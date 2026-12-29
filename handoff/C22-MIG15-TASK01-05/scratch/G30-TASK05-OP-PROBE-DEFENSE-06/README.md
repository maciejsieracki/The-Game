# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-06

## Scope

This copy carries the exact serialized `readPublicCityPanel` callback and its city identity gate, including clipping by viewport and ancestor overflow containers. The host DOM test retains nine browser-layout cases: visible, hidden parent, off viewport, opacity-zero parent, full clip, partial clip, nested-scroll partial, nested scrolled in, and nested fully clipped.

## Shared Chrome teardown

Both `connectOverCDP` host paths close only the page they create, then call `detachOverCDP`. That helper calls the pinned Playwright 1.56.1 local `browser._connection.close()` hook. Playwright's public `browser.close()` sends a CDP Browser.close command on this attachment and is absent from the source. `--cdp-teardown-test` checks the whole source for that call, checks both host paths wire local detach, and exercises success/error cleanup with a fake connection that records local and remote close counts. This source-level and fake test does not claim a live CDP protocol observation.

## Checks

```powershell
node --check scratch\G30-TASK05-OP-PROBE-DEFENSE-06\probe.cjs
node scratch\G30-TASK05-OP-PROBE-DEFENSE-06\probe.cjs --cdp-teardown-test
node scratch\G30-TASK05-OP-PROBE-DEFENSE-06\probe.cjs --callback-test
node scratch\G30-TASK05-OP-PROBE-DEFENSE-06\probe.cjs --contract-check
```

## Host commands (not run in this task)

```powershell
node scratch\G30-TASK05-OP-PROBE-DEFENSE-06\probe.cjs --visibility-host-test
node scratch\G30-TASK05-OP-PROBE-DEFENSE-06\probe.cjs --host-run
```

They require the approved host lock and existing host Chrome CDP endpoint. `--host-run` also requires the pinned build and A/B fixture environment values. This task forbids Chrome, WSL, Codex, and product execution; pinned-build DOM and game outcome are therefore BLOCK. No shared browser connection was opened.
