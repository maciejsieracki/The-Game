# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-SNAPSHOT-BRIDGE/01

## Scope and input identities

This new directory contains byte-identical copies of the event-7715 public DOM probe and event-7683 save/readback validator. The copies are pinned by byte count and SHA-256 in `bridge.cjs`; the original files were not edited. The bridge takes a successful public probe result plus an already prepared JSON input for the existing validator, verifies that the public A-B-A queue/leader reading agrees with the validator's lost-general identity and A states, then adds a public readback sidecar to that validator input. It does not invoke or change the validator.

The public probe reads visible city, ordered queue labels, visible selected-general label, and the public `data-gen` DOM identifier. It cannot provide save-slot bytes, turn/unit state, or the negative lost-general state required by the save/readback validator. The bridge will not synthesize those fields. A validator input with missing required fields, or with a public general ID that differs from `lostGeneralId`, is rejected. The added sidecar is evidence of this public probe's city-switch read; the existing validator still has its own save/load assertions.

## Offline commands

From the migration root:

```powershell
node --check scratch\G30-TASK05-OP-PUBLIC-QUEUE-SNAPSHOT-BRIDGE\bridge.cjs
node scratch\G30-TASK05-OP-PUBLIC-QUEUE-SNAPSHOT-BRIDGE\bridge.cjs --contract-check
node scratch\G30-TASK05-OP-PUBLIC-QUEUE-SNAPSHOT-BRIDGE\bridge.cjs --self-test
```

`--contract-check` verifies both copied source pins and the four frozen build file pins. `--self-test` accepts a synthetic compatible pair and rejects a missing public general field and a mismatched general. Neither command opens a browser, reads private state, or runs the existing validator.

## Approved-host command

Only on the approved host, with its shared lock and existing Chrome CDP endpoint, run the public probe with fixture labels from the approved fixture. Supply a separate existing-validator JSON input produced from approved public save/readback evidence. The bridge output path must be new and inside this directory.

```powershell
$env:CFBE_HOST_FLOCK_HELD = '1'
$env:CFBE_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_CITY_A_CITY_LABEL = '<fixture city A heading>'
$env:C22_CITY_A_LEADER_LABEL = '<visible selected leader in A>'
$env:C22_CITY_A_QUEUE_LABELS_JSON = '["<visible queue item A1>","<visible queue item A2>"]'
$env:C22_CITY_B_CITY_LABEL = '<fixture city B heading>'
$env:C22_CITY_B_LEADER_LABEL = '<visible selected leader in B>'
$env:C22_CITY_B_QUEUE_LABELS_JSON = '["<different visible queue item B1>","<different visible queue item B2>"]'
$publicSummary = node scratch\G30-TASK05-OP-PROBE-DEFENSE-01\probe.cjs --host-run | ConvertFrom-Json
$publicResult = Join-Path $publicSummary.outputDir 'result.json'
node scratch\G30-TASK05-OP-PUBLIC-QUEUE-SNAPSHOT-BRIDGE\bridge.cjs --combine $publicResult $env:C22_VALIDATOR_INPUT_JSON runs\joined-validator-input.json
node scratch\G30-TASK05-OP-PUBLIC-QUEUE-SNAPSHOT-BRIDGE\save-readback-validator.cjs --compare scratch\G30-TASK05-OP-PUBLIC-QUEUE-SNAPSHOT-BRIDGE\runs\joined-validator-input.json
```

The final command is shown for the future host workflow; it was not run for this task. The current public probe record is BLOCK before Chrome due to the missing host lock, so it contains no city snapshots to bridge.

## Result limits

Verified here: source copies and frozen build pins match; bridge self-tests pass. No Chrome, WSL, product runtime, private API, or existing-validator run was used. Runtime A-B-A/save/load correlation remains BLOCK pending an approved public probe result and a separate, valid existing-validator input with matching public general ID.
