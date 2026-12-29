# RESULT

**PASS — scratch-only durable receipt patch with RED/GREEN actual serializer verification.**

The RED baseline (`save.ts` SHA-256 `5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c`, matching the 9941 input) drops the receipt field on load. GREEN uses the patched actual `serializeGame`/`deserializeGame` functions and production receipt writer, war-return branch, save selector, restore helper, visibility gate, and durable-dismiss helper.

The patch persists only refusal, expiry, and war-return event cards, with a limit of eight. Repeat save/load kept each ID exactly once. Legacy omission produced no fabricated history. Malformed and unauthorized records were rejected. Only involved human seats could see cards. Dismissing refusal and war-return cards removed them from the next saved snapshot; remaining receipt survived and restored.

`git diff --check` and `git apply --check` on a clean isolated cfbe+9537 baseline passed. No product files changed. No IndexedDB/browser persistence was claimed or tested; P8 remains HOLD and workflow STOP.

Run: `node scratch/G43-TASK03-OP-SAVE-RECEIPT-PATCH-01/save-receipt-regression.cjs`

Patch artifact: `save-receipt-persistence.patch`. Pins: `SHA256SUMS.txt`.
