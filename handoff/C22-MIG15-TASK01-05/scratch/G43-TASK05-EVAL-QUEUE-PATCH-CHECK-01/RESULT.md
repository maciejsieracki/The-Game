# C22/MIG15/TASK05/G43/EVAL/QUEUE-PATCH-CHECK/01 — OFFLINE PASS

**Scope:** independent EVAL of the isolated Task05 queue receipt patch against frozen The-Game tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. No OP bytes or product files were changed, and no browser or runtime was used.

## Patch and exact source checks

`git apply --check` passed against the separate clean `apply-check-copy`. The isolated post-patch files in `frozen-copy/` were independently compared with the exact proposed patch: `git diff --binary HEAD` is byte-identical to `queue-receipt.patch`. The clean source files were also compared to the named frozen Git tree.

The queue receipt identity is added to the actual `enqueueRecruitment` object only when `city.ownerId === ME()` and a target commander ID was explicitly provided. The receipt expression includes a deterministic order key and next queue position. The production type includes the optional `queueReceiptId` field. The exact `enqueueRecruitment` function was isolated and executed with that queue item; the identity survived enqueue unchanged. The production loop moves the original queue item into `recResult.completed`.

The production source's exact post-production receipt block was extracted and executed in offline fixtures. Source ordering confirms it is inside `recResult.completed`, after creation/insertion of the unit carrying that queue item's target. The block re-reads the exact produced unit by `newUnitId`, checks its owner, unit type, and stored target against the completed queue item, and finds the named living commander owned by the city. It shows the receipt only for the current owner. It does not read current selection.

## Independent negative regressions

The exact production block passed the valid owner receipt case and blocked 14 false-receipt cases: selection-only with no produced unit; non-active city owner; missing/wrong-ID/wrong-owner/wrong-type/wrong-target produced unit; wrong-owner/non-general/removed/routed/dead/zero-HP commander; missing queue receipt ID; and missing queue target.

Commander-change coverage: changing current selection to another general leaves the queued target as the receipt target; queue-target change before unit readback and spawned-unit target change after queue capture both block; missing/dead target commander after production blocks. No data for another player's queue, units, or commander is passed to the owner hint. The receipt is bound to `{ cityId, ownerId }` and contains only the exact queue receipt ID, produced unit ID, and target commander ID.

The OP's four dedicated output files (README, RESULT, patch, test) were independently rehashed. All source and report byte sizes/SHA-256 values are in this EVAL's `MANIFEST.sha256`.

## Preserved prior-EVAL caveat

The prior Task05 delivery-defense EVAL at reservation seq 9292 remains `PASS_WITH_NOTES` for its offline evidence gate only. Its local `audit-civ6/CIV6.sqlite` snapshot ended at seq 4872 and could not inspect the later declared event rows. This queue-patch EVAL does not turn that earlier result into product qualification or make any runtime claim.

## Test commands

`node --check scratch/G43-TASK05-EVAL-QUEUE-PATCH-CHECK-01/independent-queue-eval.cjs`

`node scratch/G43-TASK05-EVAL-QUEUE-PATCH-CHECK-01/independent-queue-eval.cjs`

Also reran the supplied offline regression: `node --test scratch/G43-TASK05-OP-QUEUE-RECEIPT-PATCH-01/test-queue-receipt.cjs` — 6/6 passed. The independent result is `OFFLINE_QUEUE_RECEIPT_GUARDS_OK; NO_PRODUCT_APPLICATION`.

This is source and offline-fixture verification only, not build, browser, runtime, or product qualification.
