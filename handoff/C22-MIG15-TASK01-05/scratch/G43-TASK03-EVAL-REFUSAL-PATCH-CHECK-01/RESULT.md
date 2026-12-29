C22/MIG15/TASK03/G43/EVAL/REFUSAL-PATCH-CHECK/01 RESULT — BLOCK_STANDALONE; PATCHES_COMPOSE_WITH_TASK01

## Scope and pinned inputs

Independently evaluated Task03 OP key `C22/MIG15/TASK03/G43/OP/REFUSAL-RECEIPT-PATCH/01`, events seq9437–9441, against its exact frozen `gra/src/main.ts` bytes and checked the Task01/9325 public-offer identity patch as the overlapping patch. All five Task03 OP event pins matched on disk. Task01 patch and regression-test pins also matched seq9403–9404; both Task01 and Task03 frozen `main.ts` inputs are byte-identical to cfbe3ae0.

The frozen Git tree is `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`; its `gra/src/main.ts` blob is `f12b03f9613eb4487666a18c196b63fa9589b14c`, and the copied raw file pin is 3,118,332 bytes / SHA-256 `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`. The expiry helper was read from that same tree with `git show`; it is 18,510 bytes / SHA-256 `d200e2dee64f41cf9aa99086b08c299cc9d2fb4b0513eea31e68e744813ab04d`.

## Behavior findings

- **Actual refusal:** the receipt call is in the existing false branch, after `truceEndToWar`, and requires `truceOffer.inboxId === p.id`. It uses that offer's stored ID and party IDs.
- **Automatic expiry:** the exact frozen helper returns expired only when `currentTurn > offerTurn`. The patch snapshots the offer, runs `truceEndTickPair`, then records only after expiry and after the same ID is no longer live. At the offer's own turn, no expiry receipt is emitted. `truceEndToWarCore` is the actual expiry transition before the receipt reads relation state.
- **Receipt fields:** the event uses the actual offer ID, the stored from/to party labels, the current turn, distinct refusal/expiry causes, and `getDiploRelation(fromOwnerId, toOwnerId)` after the operation. It does not include offer price, currency, payer, reason text, or other parties' data.
- **Patch dependency:** Task03's standalone after-copy references `truceEndOfferExpired` but the frozen import block does not import it. The Task01/9325 patch adds that import. Therefore Task03 alone is not source-complete; the static regression passes because it does not typecheck `main.ts`.
- **Collision/composition:** Task01 and Task03 remain separate diffs. The only common path is `gra/src/main.ts`. Applying Task01 then Task03, and Task03 then Task01, each passed `git apply --check` and apply on fresh disposable copies of the pinned cfbe source. Both orders produce the same combined main.ts: 3,179,996 bytes / SHA-256 `aca9f3f395846a837c94479c86fce0860e3df6343116a3aa12e2bcdabeef5452`. No product source was applied.

## Checks run

- Task03 `node --check regression-tests.cjs` and its before/after regression passed (`BEFORE_AFTER_REGRESSION_PASS`; isolated `git apply --check` passed).
- Task01 `node --check regression-tests.cjs` and its structural regression passed; its five negative modal identity cases remained blocked as expected.
- Independent `node --check independent.test.cjs` and `node independent.test.cjs` passed: exact OP/input pins, frozen-tree identity, expiry boundary cases, exact refusal ID/order, post-tick expiry order, receipt field/leakage checks, and both patch orders.
- No build, product apply, product runtime, browser, or Chrome action was performed. The verdict is BLOCK for Task03 as a standalone source patch; the separate Task01+Task03 composition passed offline source-application checks. P8 remains HOLD.
