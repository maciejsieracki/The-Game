# C22/MIG15/TASK05/G30/OP/PUBLIC-SAVE-READBACK/01

## Purpose

`runner.cjs` validates a host-captured public-only state trace in A-B-A order. A is the public state after the assigned unit has been produced and before save. B is a documented negative isolation snapshot with the general absent and no remaining public assignment to that general. A-after-load must match A exactly after the production load path. The full projection includes active city and per-city queue tuples, so the trace also catches active-city/queue drift.

This is a validator for observations, not a browser driver or evidence collector. It does not open Chrome, inspect private data, access WSL/product runtime, or perform save/load itself. A future host capture must use the actual rendered save/load controls and an independent read-only public-state observer. Fixture intervention may establish B only; it cannot be used to fake A or A-after-load.

## Run

From the migration root:

```powershell
node --check scratch\G30-TASK05-OP-PUBLIC-SAVE-READBACK\runner.cjs
node scratch\G30-TASK05-OP-PUBLIC-SAVE-READBACK\runner.cjs --self-test
node scratch\G30-TASK05-OP-PUBLIC-SAVE-READBACK\runner.cjs --compare <public-trace.json>
```

`--self-test` uses synthetic public IDs and only checks validator behavior. It is not game or save/load evidence. `--compare` accepts a JSON trace with this shape:

```json
{
  "taskKey": "C22/MIG15/TASK05/G30/OP/PUBLIC-SAVE-READBACK/01",
  "captureMode": "public-readonly",
  "sourceBuild": { "name": "<pinned-build-id>", "bytes": 123, "sha256": "<64 hex>" },
  "saveSlot": { "id": "<public-slot-id>", "sha256": "<saved-slot-bytes-sha256>" },
  "lostGeneralId": "<public-general-id>",
  "sequence": [
    { "label": "A-before-save", "state": { "turn": 8, "activeCityId": "<city>", "selectedGeneralId": "<general>", "generals": [{ "id": "<general>" }], "units": [{ "id": "<unit>", "cityId": "<city>", "rally": "<general>", "march": "<general>" }], "queues": [{ "id": "<queue>", "cityId": "<city>", "unitTypeId": "<type>", "quantity": 1, "progress": 0, "followGeneral": false, "rallyGeneralId": null }] } },
    { "label": "B-negative-lost-general", "state": { "turn": 8, "activeCityId": "<city>", "selectedGeneralId": "<general>", "generals": [], "units": [{ "id": "<unit>", "cityId": "<city>", "rally": null, "march": null }], "queues": [{ "id": "<queue>", "cityId": "<city>", "unitTypeId": "<type>", "quantity": 1, "progress": 0, "followGeneral": false, "rallyGeneralId": null }] } },
    { "label": "A-after-load", "state": { "turn": 8, "activeCityId": "<city>", "selectedGeneralId": "<general>", "generals": [{ "id": "<general>" }], "units": [{ "id": "<unit>", "cityId": "<city>", "rally": "<general>", "march": "<general>" }], "queues": [{ "id": "<queue>", "cityId": "<city>", "unitTypeId": "<type>", "quantity": 1, "progress": 0, "followGeneral": false, "rallyGeneralId": null }] } }
  ]
}
```

The angle-bracket strings above are placeholders; the example is not a usable trace. Public identifiers and non-private gameplay state only. The validator requires production save-slot ID and saved-byte SHA-256 provenance, pending queues from at least two cities in A, exact A/A-after equality over the declared projection, and a real lost-general negative in B. It reports `PASS` only for valid supplied data; that result still does not establish capture provenance. Missing or malformed trace data is `BLOCK`; failed comparisons or missing negative are `FAIL`.

## Current status

Offline verification: `node --check runner.cjs` and `node runner.cjs --self-test` passed. The self-test accepted a synthetic valid A-B-A trace and rejected both a missing lost-general negative and a non-restored load state.

No host capture, Chrome, product runtime, save, or load was performed. Session ID and turn ID: `UNKNOWN`. Runtime qualification remains `BLOCK` until an authorized host capture provides all three snapshots and slot provenance.
