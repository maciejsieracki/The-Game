# Host preparation/context producer

This is a new host-only wrapper for a future fresh preparation run. It is not a replay tool. When explicitly run on the product host, it requires the already-open pinned build tab and visible build stamp, records page URL and CDP target ID, runs the source-pinned existing `prepare.cjs` once, then checks the exact same page and both visible offer IDs. It writes the original preparation JSON unchanged to `preparation.json`, a contemporaneous `context.json`, and their combined `bundle.json` into a previously nonexistent output directory by staging and renaming it.

The wrapper does not switch seats, click a turn handoff, compose, accept, refuse, expire, or otherwise send offers itself. The one future invocation does run the existing preparation driver, which has its original public UI actions and ordinary turn handoff. No host/browser run was performed while authoring this producer.

## Future host command

Run only in the host environment with Playwright available and an already-open product tab on build `6d5853d1`. `C22_RUN_TAG`, sender and recipient must be fresh values, as required by the pinned preparation driver.

```powershell
$env:C22_CDP_ENDPOINT='<host-owned CDP endpoint>'
$env:C22_BUILD_ID='6d5853d1'
$env:C22_GAME_URL='<exact already-open game page URL>'
$env:C22_EXPECTED_SENDER='<visible current-seat label>'
$env:C22_EXPECTED_RECIPIENT='<visible next-seat label>'
$env:C22_RUN_TAG='<new unique tag>'
$runDir = "scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER/run-$env:C22_RUN_TAG"
node scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER/producer.cjs $runDir
node scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER/gate.cjs "$runDir/bundle.json"
```

The producer blocks if the output folder exists, the preparation source pin changed, the page is ambiguous, the build stamp is not already visible, the post-run URL/CDP target/build marker changed, or the original output does not bind exactly one pact and one audience ID to its sender and run tag. `gate.cjs` checks a saved bundle offline and never connects to the browser. `preparation.json` and `context.json` can be passed to the existing later continuity capture as its two input files; do not run that refusal step unless separately intended.

## Offline validation

```powershell
node --test scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER/producer.test.cjs
node --check scratch/G30-TASK03-OP-HOST-PREP-CONTEXT-PRODUCER/producer.cjs
```
