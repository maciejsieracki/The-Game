# Host preparation/context producer — defense 01

This is a new host-only wrapper for a future fresh preparation run. It is not a replay tool. When explicitly run on the product host, it requires the already-open pinned build tab and visible build stamp, records page URL and CDP target ID, runs the source-pinned existing `prepare.cjs` once, then checks the exact same page and both visible offer IDs. It writes the original preparation JSON unchanged to `preparation.json`, a contemporaneous `context.json`, and their combined `bundle.json` into a previously nonexistent output directory by staging and renaming it.

The wrapper does not switch seats, click a turn handoff, compose, accept, refuse, expire, or otherwise send offers itself. The one future invocation does run the existing preparation driver, which has its original public UI actions and ordinary turn handoff. No host/browser run was performed while authoring this producer.

## Shared CDP disconnect

The existing pinned `prepare.cjs` calls `browser.close()` in `finally`. This wrapper injects `safe-preload.cjs` into that child only. The preload replaces the connected Browser instance's `close` method with the Playwright connection's local `_connection.close()` transport disconnect. The wrapper uses that same local disconnect directly. Neither path invokes the public `Browser.close` action against the shared host browser. If the installed Playwright build does not expose a local transport close, the helper throws BLOCK before the preparation driver can act. This relies on a Playwright internal field and therefore remains fail closed and requires a host compatibility check; no host runtime was used here.

`producer-lib.cjs` requires the real UTF-8 inbox heading `Złóż nową propozycję do <sender>` and rejects the mojibake string. It also checks the report with the 7929 continuity gate. `verify-7864.cjs` accepts only an actual saved report path; a synthetic fixture does not count as the exact 7864 output.

## Future host command

Run only in the host environment with Playwright available and an already-open product tab on build `6d5853d1`. `C22_RUN_TAG`, sender and recipient must be fresh values, as required by the pinned preparation driver.

```powershell
$env:C22_CDP_ENDPOINT='<host-owned CDP endpoint>'
$env:C22_BUILD_ID='6d5853d1'
$env:C22_GAME_URL='<exact already-open game page URL>'
$env:C22_EXPECTED_SENDER='<visible current-seat label>'
$env:C22_EXPECTED_RECIPIENT='<visible next-seat label>'
$env:C22_RUN_TAG='<new unique tag>'
$runDir = "scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER-DEFENSE/run-$env:C22_RUN_TAG"
node scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER-DEFENSE/producer.cjs $runDir
node scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER-DEFENSE/gate.cjs "$runDir/bundle.json"
node scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER-DEFENSE/verify-7864.cjs "$runDir/preparation.json"
```

The producer blocks if the output folder exists, the preparation source pin changed, the page is ambiguous, the build stamp is not already visible, the post-run URL/CDP target/build marker changed, or the original output does not bind exactly one pact and one audience ID to its sender and run tag. `gate.cjs` checks a saved bundle offline and never connects to the browser. `preparation.json` and `context.json` can be passed to the existing later continuity capture as its two input files; do not run that refusal step unless separately intended.

## Offline validation

```powershell
node --test scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER-DEFENSE/producer.test.cjs
node --check scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER-DEFENSE/producer.cjs
```
