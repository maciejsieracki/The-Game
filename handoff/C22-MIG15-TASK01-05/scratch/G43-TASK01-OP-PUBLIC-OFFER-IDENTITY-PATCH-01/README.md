# C22/MIG15/TASK01/G43/OP/PUBLIC-OFFER-IDENTITY-PATCH/01

## Scope

Minimal proposed diff for the `diplo-truce-end-*` public inbox offer path only. The patch passes the existing selected record's inbox ID, exact sender/recipient, active owner, payer, typed amount/currency, offer turn, and terms revision into the already-open modal. It exposes only that selected offer's identity as modal `data-*` fields.

Before a choice is resolved, the callback re-finds the same inbox ID and compares the live sender, recipient/current seat, payer, amount, currency, turn, and revision against the modal snapshot. A changed active owner, stale/replaced/expired record, or changed terms returns without resolving. Existing modal tokens remain in place as an additional stale-callback guard. No IDs are constructed, and no unrelated inbox rows or parties are passed to the modal.

Other inbox kinds keep their existing modal path because the frozen source does not give all of them typed offer-turn and price fields. This is a source patch proposal, not product qualification. The EVAL's page-substitution gap is covered at the active-game-seat level through `ME()` and the exact recipient check; this does not add browser URL/origin identity.

## Frozen source

Source files were extracted by path from the frozen Git tree object `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`, not from HEAD, into `frozen-copy/`. `after-copy/` is an isolated proposed result used for regression checks. Neither `The-Game` nor the built artifact was edited.

## Offline validation

```powershell
node --check scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01/regression-tests.cjs
node scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01/regression-tests.cjs
git apply --check --directory=scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01/frozen-copy scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01/public-offer-identity.patch
```

The before/after regression is structural and offline. It verifies the frozen modal has no shared identity fields, checks the patch's rendered fields and live resolver guards, and confirms the patch applies cleanly to the frozen copy. The patch was not applied to product.

Exact sizes and SHA-256 values for the patch, frozen source inputs, isolated after-copy, tests, and report are in `SHA256SUMS.txt`.
