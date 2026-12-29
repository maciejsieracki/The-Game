# Public refusal and expiry receipt patch

Key: `C22/MIG15/TASK03/G43/OP/REFUSAL-RECEIPT-PATCH/01`.

`frozen-copy/gra/` is an isolated source archive from cfbe tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. `refusal-receipt.patch` is a minimal proposed diff to `gra/src/main.ts`; it is not applied to the product tree.

After the existing actual refusal path calls `truceEndToWar`, the patch records a persistent public event for that exact inbox offer. For automatic expiry it snapshots the live offer, runs the existing `truceEndTickPair`, then records only if that exact offer expired and was cleared. The event carries the actual offer ID, both offer-party labels, current turn, a distinct `Odmowa` or `Wygasniecie` cause, and the post-operation relation status read from the same pair. It does not include offer price, terms, reason text, or other parties' data. The patch changes no transition or payment rule.

The event uses the existing `warEventLog` / side-panel event path. No new UI surface, persistence field, network call, or browser action is introduced.

Run the before/after source regression from the repository root:

```powershell
node --check .\scratch\G43-TASK03-OP-REFUSAL-RECEIPT-PATCH-01\regression-tests.cjs
node .\scratch\G43-TASK03-OP-REFUSAL-RECEIPT-PATCH-01\regression-tests.cjs
```

The regression checks the pristine source pin, the before/after hook placement and receipt fields, and runs `git apply --check` against the isolated frozen copy. It is an offline source regression, not a build or product qualification.

## TASK01 overlap

The available TASK01 patch modifies `gra/src/main.ts` and `gra/src/ui/diplomacyPendingHud.ts`. This patch modifies only `gra/src/main.ts`, so `main.ts` is the one overlapping source file. The proposed diffs are separate and neither is applied to shared product source.
