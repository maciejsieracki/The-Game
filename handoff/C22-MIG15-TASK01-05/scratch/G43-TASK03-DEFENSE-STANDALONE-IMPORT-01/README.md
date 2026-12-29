# Task03 standalone expiry import defense

Key: `C22/MIG15/TASK03/G43/DEFENSE/STANDALONE-IMPORT/01`.

`refusal-receipt-standalone.patch` is the corrected standalone Task03 patch, based on the Task03 refusal-receipt patch and frozen cfbe tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. It imports the existing `truceEndOfferExpired` helper under a separate local alias. This makes Task03 source-complete while allowing the pinned Task01 patch to retain its own unaliased import; the patches apply in either order without editing the same import binding.

The existing receipt writer remains singular and deduplicates by cause plus exact offer ID. Expiry is recorded only after the actual tick clears the same offer and the frozen helper says `currentTurn > offerTurn`. Refusal remains tied to the exact inbox ID. The public event includes only that ID, the two offer-party labels, current turn, distinct cause, and actual post-operation relation status.

Run the before/after and two-order offline source regression from the repository root:

```powershell
node --check .\scratch\G43-TASK03-DEFENSE-STANDALONE-IMPORT-01\defense-regression.cjs
node .\scratch\G43-TASK03-DEFENSE-STANDALONE-IMPORT-01\defense-regression.cjs
```

The regression resets two isolated copies of the frozen `gra/` source, then runs `git apply --check` and applies Task01+Task03 in both orders. It checks expiry on the exact next-turn boundary, exact offer ID continuity, one receipt writer, the post-operation relation field, and absence of offer terms or third-party fields. No product/build/runtime/browser action is performed.
