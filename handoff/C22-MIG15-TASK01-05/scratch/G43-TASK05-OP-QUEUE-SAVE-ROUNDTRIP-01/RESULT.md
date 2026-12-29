# C22/MIG15/TASK05/G43/OP/QUEUE-SAVE-ROUNDTRIP/01 RESULT

## BLOCK

The requested actual two-commander save/read/produce/save/read round-trip was not run. No PASS is claimed.

The isolated frozen copy contains only `gra/src/main.ts` and `gra/src/game/production.ts` (two files total). It has no `package.json`, `tsconfig.json`, imported game modules, app assets, or runnable game harness. `main.ts` imports many absent modules and defines `buildSaveGameSnapshot`, `restoreGameFromSave`, `setCityProduction`, `ME`, and the actual production path inside the private `boot()` closure. The production save/load functions depend on the broader mutable game state and the page runtime. The `civTest` hooks also require booted game state and call the actual load path; they cannot be invoked from this source-only copy without running the app/browser.

The environment has Node v26.15.1, but no locally resolvable TypeScript package/compiler. Installing dependencies or starting a runtime/browser is outside the task. Extracting/reimplementing the functions or checking JSON serialization alone would not satisfy the requested actual-function evidence, so neither was used as a substitute.

Source inspection confirms the relevant path: `buildSaveGameSnapshot()` puts each `cityProd` entry in `SaveGame.cityProd`; `restoreGameFromSave()` restores `saved.cityProd` and later calls `setCityProduction()` for normalization; production completion creates a unit, then the pinned patch checks the completed `rec`, inserted unit, and commander, gated by `city.ownerId === ME()`. This is source tracing only. No queue identity persistence, produced-unit binding, selection independence, or owner-change leak behavior was executed end to end.

## Isolated inputs

The copy was made from the frozen source mini-repository at `scratch/G43-TASK05-OP-QUEUE-RECEIPT-PATCH-01/frozen-copy` and the exact patch from seq 9461 was copied into this task folder and applied only to the new isolated copy. `git apply --check` passed before the isolated application. The resulting isolated copy has the two intended modified files and no other edits. No real saves, product files, browser, or runtime were used.

Pinned patch: 3091 bytes, SHA-256 `F443312F44920708ABA90F22F2AA8914F96F152C488BBA775338D4B144CFF545` (matches seq 9461).

Frozen source blobs before patch: `gra/src/main.ts` `f12b03f9613eb4487666a18c196b63fa9589b14c`; `gra/src/game/production.ts` `a21648e105e7efbf09dbb7d7faf3ae04c1fa7f23`.

Retained caveat: EVAL 9292's local snapshot could not inspect later declared event rows; its result does not qualify product behavior.

## Completion criteria still blocked

A complete result requires access to a complete offline game source/build with its existing dependency tree and a supported way to invoke the actual game save/load functions without browser/product actions, or an authorized existing offline harness exposing those actual functions. Until then, the requested queue/owner round-trip evidence remains unavailable.
