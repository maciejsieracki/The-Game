# Result — standalone import defense

**Verdict: DEFENSE_REGRESSION_PASS.** The corrected Task03 patch now resolves the frozen expiry helper in isolation and composes with the pinned Task01 patch in either order. No product/build/runtime/browser changes were made.

## EVAL finding addressed

EVAL 9531–36 found that Task03 called `truceEndOfferExpired` without importing it, while the pinned Task01 patch adds the unaliased import. The corrected patch imports the same frozen helper as `truceEndOfferExpiredForReceipt` at a source location outside Task01's import hunk. Both symbols refer to the same exported function; there is no duplicated expiry implementation or receipt logic.

## Regression results

`node --check scratch/G43-TASK03-DEFENSE-STANDALONE-IMPORT-01/defense-regression.cjs` passed. The script returned `DEFENSE_REGRESSION_PASS` on two consecutive runs. It verifies:

- pristine before/after main.ts source and the pinned Task01 patch (`8660` bytes; SHA-256 `3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c`);
- standalone `git apply --check`;
- both patch orders on separate source copies reset from frozen cfbe `gra/`;
- identical combined main.ts in both orders: `3,180,109` bytes, SHA-256 `0bb4ae34f9c752ed8fd720059d3575ece36d7a097a7eb8c183ac32d6b9dae113`;
- expiry is false before and on `offerTurn`, and true only when `currentTurn > offerTurn`;
- one receipt writer, one expiry call site, one refusal call site, exact offer ID continuity, and no offer terms or unrelated party fields.

## Scope

The new standalone diff modifies only `gra/src/main.ts`. The combined source has one receipt writer, with event-ID deduplication by cause and exact offer ID. The old OP artifact is preserved; this correction is in the new defense directory. No patch was applied to the product tree.

Exact sizes and SHA-256 pins are in `SHA256SUMS.txt`.
