# C22/MIG15/TASK01/G43/OP/PUBLIC-OFFER-IDENTITY-PATCH/01

## Result

**PATCH_READY_OFFLINE; NOT_APPLIED_TO_PRODUCT.** The minimal diff adds visible stable identity to the selected paid truce-end offer modal and revalidates the live record and active player before resolving. It checks exact inbox ID, sender, recipient/current seat, payer, amount, currency, offer turn, expiry, and terms revision. Missing/invalid typed identity refuses to open; changed player or stale/expired terms refuse the action.

Before/after structural regression checks passed. `git apply --check` passed against the isolated source copy extracted from tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. No synthetic IDs were supplied. No other offer rows or parties are passed into the modal. No browser, host, runtime, or product action was used.

The patch covers `diplo-truce-end-*` public offers. Other inbox kinds retain the existing modal path because their frozen records do not all contain typed offer amount and turn fields. Active-owner binding uses `ME()` and the exact recipient ID; browser URL/origin identity is outside this source patch.

## Artifacts and pins

`public-offer-identity.patch` is the proposed diff. `regression-tests.cjs` and `offline-check.json` record before/after results. `SHA256SUMS.txt` lists exact byte counts and SHA-256 values for delivered files and frozen/after-copy source files.
