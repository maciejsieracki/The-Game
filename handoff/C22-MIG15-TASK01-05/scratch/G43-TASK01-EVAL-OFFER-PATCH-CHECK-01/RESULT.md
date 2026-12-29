# C22/MIG15/TASK01/G43/EVAL/OFFER-PATCH-CHECK/01 — OFFLINE PASS

**Scope:** independent EVAL of isolated Task01 `PUBLIC-OFFER-IDENTITY-PATCH`. The exact proposed patch was checked against frozen source tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. No patch was applied, no OP bytes were edited, and no product, browser, or runtime action was performed.

## Result

`git apply --check --directory=scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01/frozen-copy scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01/public-offer-identity.patch` passed.

Independently recomputed the sizes and SHA-256 values for OP output artifact ledger events 9399–9404; all matched. The OP's `SHA256SUMS.txt` entries for the patch, before/after source files, and frozen-copy dependencies all recomputed successfully. The reservation for this independent EVAL was read back from SQLite as committed at seq 9408.

Verified the identity binding in the patched source: the callback begins from the exact selected inbox row `id`; the selected typed tuple is assembled from that row and its corresponding truce-end offer (`inboxId`, sender, recipient/current seat, payer, amount, currency, turn, terms revision); the same captured tuple is rendered as public modal `data-*` fields and passed into both accept and refuse callbacks. At resolution, the exact source predicate rechecks the ID, inbox sender and recipient, current `ME()`, live offer ID/parties/payer/amount/currency/turn/revision, and expiry.

Executed the exact extracted resolver predicate against controlled substitutions. All 13 negative cases blocked: inbox ID; live row ID; sender; recipient; payer; amount; currency; offer turn; expiry; active player; terms revision; missing live offer; recipient resolver. The exact frozen `truceEndOfferExpired` helper was extracted from the same Git tree and confirmed same-turn validity and later-turn expiry.

The selected modal receives scalar identity from the selected row only, plus its own name/title/detail. The other inbox rows are not passed to it; navigation receives only a boolean and a callback. The HUD source has no inbox collection or third-party party list access. This check supports absence of unrelated inbox-row payload leakage in this source path; it does not assess browser URL/origin identity or product runtime behavior.

## Frozen dependency note

The working-tree `The-Game/gra/src/game/diplomacy-peace-lock.ts` did not match the named frozen tree. The expiry helper used here was read from the exact frozen Git object, copied into this EVAL directory, and byte-compared back to that object before the test ran. This prevents a mutable working-tree version from affecting the result.

## Test command and output

`node --check scratch/G43-TASK01-EVAL-OFFER-PATCH-CHECK-01/independent-offer-eval.cjs`

`node scratch/G43-TASK01-EVAL-OFFER-PATCH-CHECK-01/independent-offer-eval.cjs`

Observed output: `OFFLINE_PUBLIC_IDENTITY_GUARDS_OK; NO_PRODUCT_APPLICATION`; patch check PASS; 13 negative cases blocked; no third-party data leak in the selected modal source path.

## Limits

This verifies patch applicability, source identity wiring, and the specified offline substitutions only. It is not a build, runtime, browser, or product qualification. Existing generic inbox kinds remain outside this typed truce-end offer patch scope.

Exact byte sizes and SHA-256 pins for the test, report, copied frozen expiry helper, exact OP patch and inputs, and isolated before/after source artifacts are in `MANIFEST.sha256` (self-excluded).
