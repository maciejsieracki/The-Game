# Result — offline OP patch

**Verdict: PATCH_READY_OFFLINE.** Proposed patch gives offer parties a public event entry after an actual truce-end offer refusal or automatic expiry. It was not applied to product source, built, or product-qualified.

## Receipt contents and timing

- Refusal receipt is recorded only in the existing `accept === false` path for the exact truce-end inbox ID, after `truceEndToWar` has run.
- Expiry receipt is recorded only after the existing `truceEndTickPair` runs and the same offer ID is no longer live after its actual expiry turn.
- The persistent side-panel event includes the actual offer ID, the stored `fromOwnerId` and `toOwnerId` rendered as party labels, current turn, distinct cause (`Odmowa` / `Wygasniecie`), and the actual post-operation relation status read from those same owners.
- No price, offer terms, reason string, or non-party details are exposed. No state transition, acceptance, price, or turn rule changes.

## Regression

`node --check scratch/G43-TASK03-OP-REFUSAL-RECEIPT-PATCH-01/regression-tests.cjs` passed. `node scratch/G43-TASK03-OP-REFUSAL-RECEIPT-PATCH-01/regression-tests.cjs` returned `BEFORE_AFTER_REGRESSION_PASS`; the script checks the pristine source pin, refusal and expiry hook ordering, receipt fields and data exclusions, and confirms only `gra/src/main.ts` is in the diff. Its `git apply --check` subprocess passed against the isolated cfbe source copy.

## TASK01 source overlap

TASK01/9325 artifacts were available and inspected. Its patch changes `gra/src/main.ts` and `gra/src/ui/diplomacyPendingHud.ts`. This patch changes `gra/src/main.ts` only. The main.ts patches are stored separately and neither was applied over the other or to product source.

Exact file sizes and SHA-256 values are in `SHA256SUMS.txt`.
