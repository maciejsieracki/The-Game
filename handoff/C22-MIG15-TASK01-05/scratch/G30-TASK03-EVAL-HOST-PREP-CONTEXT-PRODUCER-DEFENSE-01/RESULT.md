C22/MIG15/TASK03/G30/EVAL/HOST-PREP-CONTEXT-PRODUCER/DEFENSE-01 RESULT/BLOCK 2026-12-28 20:24 UTC

## Scope and pins

Independently reviewed the seq7991 OP folder without modifying it. The submitted OP result hash matches: `scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER-DEFENSE/RESULT.md` SHA-256 `b473036c773c3ad3ea43a1d065afcceb4a00f039be983d59b11a7bd8d75fa232`.

Input-side pins verified:
- 7864 `prepare.cjs`: `44770cc24797e71e6e845b8ce95f6a04fd012f065c416a52713b836ce7d81426`.
- 7929 `continuity-lib.cjs`: `E62E579DEB1C43DB86CBBDC4C458ABFD92EECCAD3B619830FE69E6B99383E423` (SHA-256 as emitted by Get-FileHash; see corrected exact value below).

The 7864 source, producer validator and 7929 gate all contain the real UTF-8 heading `Złóż nową propozycję do`; checked the source bytes with Node `fs.readFileSync(..., 'utf8')`, not the PowerShell console rendering. The producer's fixture uses the same real phrase. Its negative fixture is a corrupted/mojibake string and is rejected by both producer and 7929. Thus the specific heading correction and gate compatibility are supported by source and offline tests.

## Offline checks

Ran syntax checks for `producer.cjs`, `producer-lib.cjs`, `safe-disconnect.cjs`, `safe-preload.cjs`, and `verify-7864.cjs`: all passed. Ran `node --test .../producer.test.cjs`: 10 passed, 0 failed. Tests cover a valid synthetic report accepted by producer and 7929, malformed heading rejection, context continuity, target/URL/ID changes, and fake-object disconnect behavior. Ran `verify-7864.cjs` with no argument; it returned the expected BLOCK demanding the exact saved report path.

The 7864 directory has no saved preparation JSON. Therefore the exact 7864-output verifier has not established that an actual report is accepted by 7929. Synthetic shape fixtures establish only validator compatibility, not a real host report or game run. No Chrome, product, WSL, Codex or replay was used.

## Shared-CDP disconnect review

The wrapper first verifies the build and pinned preparation-source hash, then loads Playwright and connects through `connectOverCDPSafe`. That helper calls `protectBrowser` immediately after attach and before any page lookup/capture or child spawn. It requires `browser._connection.close` and replaces that Browser instance's public `close` method with the local transport close. On missing hook or failed replacement, it throws before the wrapper's preparation child can run. Wrapper cleanup calls the same local transport close.

The child receives a `NODE_OPTIONS --require` preload. For the pinned child source, its `require('playwright')` (with `playwright-core` fallback) is interposed: the preload wraps `chromium.connectOverCDP`, and protects the returned Browser immediately, before `prepare.cjs` reaches its first page interaction. The pinned child finally block's `browser.close()` therefore resolves to local connection close. A missing hook or failed replacement rejects the connect call before the child's UI actions; the child's `finally` cannot call the unsafe public close because `browser` assignment did not complete. This ordering is sound by static inspection, but actual Node preload/Playwright behavior on the host was not exercised.

The approach relies on private Playwright `_connection` and monkeypatching `Module._load` / `chromium.connectOverCDP`; the fake-object test does not prove compatibility with the host's exact Playwright package or failure behavior of a live CDP connection. Keep host runtime BLOCK until host compatibility and a fresh run are evidenced.

## Result

The correction is supported at source level: real UTF-8 heading matches 7864 and 7929, mojibake fixture is rejected, and both wrapper and child path fail closed before prep actions when the local transport hook is absent. However the required exact 7864 report is absent and no host runtime was performed. Overall EVAL is BLOCK for exact-report and runtime evidence; this is not a claim that the source checks failed.

Session/turn: evaluator session and turn IDs were not exposed in this worker context. OP author metadata is not substituted for evaluator metadata.

## Report integrity

This report is the only file written by this EVAL. Its SHA-256 is recorded in the keyed completion message.