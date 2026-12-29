# C22/MIG15/TASK05/G43/OP/QUEUE-RECEIPT-PATCH/01

## Frozen source and basis

The patch is a minimal diff against frozen The-Game tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. The isolated `frozen-copy/` contains only the two source files changed by the diff; its baseline commit is `1e2410e7d3150b63de3ec1c8bcfbe453e338dfcc`. `apply-check-copy/` is a separate clean copy of the exact same frozen file bytes.

The queue path is `main.ts`'s empire recruitment panel calling `purchaseRecruitmentUnit(..., { origin: 'army', rallyGeneralId: rallyId })`; that function enqueues each paid `ProductionItem`. During the turn tick, `advanceRecruitmentGated` returns actual completed queue objects in `recResult.completed`; the loop creates a unit carrying that queue object's `rallyGeneralId` and pushes it into `units`.

## Patch behavior

The patch adds a deterministic `queueReceiptId` to each current-owner queue entry that has an explicit rally commander. It uses the frozen tree’s existing gameIdSuffix helper and current city queue position, so it does not advance the global deterministic-ID counter. After spawn, it reads the exact new unit by `newUnitId` and the target commander by the completed queue item's `rallyGeneralId`. It displays an owner-only public confirmation only when owner, unit type, queue target, produced-unit target, and living commander all match. The confirmation text includes the queue entry ID, produced unit ID, and commander ID. It does not read current selection or infer delivery from selection.

The optional queue field is kept by the existing queue object copies and `cityProdSave` stores the production object directly, so it remains attached to that queue entry through save/load.

## Offline regression and patch checks

From the migration root:

```powershell
node --check scratch\G43-TASK05-OP-QUEUE-RECEIPT-PATCH-01\test-queue-receipt.cjs
node --test scratch\G43-TASK05-OP-QUEUE-RECEIPT-PATCH-01\test-queue-receipt.cjs
git -C scratch\G43-TASK05-OP-QUEUE-RECEIPT-PATCH-01\apply-check-copy apply --check ..\queue-receipt.patch
```

Tests cover before-source absence, after-source queue/spawn/read correlation, changed commander, stale current selection, wrong unit/type/owner, dead/non-general target, and missing receipt identity. `git apply --check` succeeded on the separate frozen copy. The patch was not applied to that check copy, `The-Game`, or the frozen build.

## Preserved qualification limit

The TASK05 delivery-defense EVAL at reservation seq 9292 returned `PASS_WITH_NOTES` for its offline evidence gate only. Its report says its local `audit-civ6/CIV6.sqlite` snapshot ended at seq 4872, so it could not inspect the later declared event rows; no product qualification was established. This follow-up adds no runtime or product qualification.
