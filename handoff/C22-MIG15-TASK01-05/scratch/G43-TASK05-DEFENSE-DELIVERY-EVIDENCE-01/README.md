# C22/MIG15/TASK05/G43/DEFENSE/DELIVERY-EVIDENCE/01

## Base and preserved verdict

This defense is based on OP artifacts pinned at SQLite events seq 9153–9155 and the independent EVAL BLOCK at seq 9214–9216, with EVAL artifact pins seq 9210–9213. No prior artifact was edited. EVAL found the original runner can return `OBSERVED_STABLE` for identical rendered snapshots with no selection-delivery record or authoritative membership list; card-count equality cannot fill either gap.

The original result remains BLOCK for delivered/complete observation. This folder adds an offline validator and regression tests; it does not change or supersede that verdict.

## Defense rule

`inspectStableView` treats the four-read sequence only as a stable visible snapshot. `validateDeliveryEvidence` independently requires:

- exact ordered authoritative membership IDs, stack identity, turn, position, source reference, and observation time;
- a selection-delivery receipt, the same view fingerprint, and visible active-unit readback for the selected member;
- exactly one explicit commander candidate for every stack member, with a binding to a commander card visible in the stable view.

Missing delivery, membership, or binding evidence returns `BLOCK`. Matching card count is checked only as view consistency and never supplies authoritative membership. The returned status `CONTRACT_EVIDENCE_VALID` means only that supplied evidence matches this schema; `productVerdict` remains `UNVERIFIED` because this offline task cannot authenticate or collect a real-page receipt.

## Offline regression checks

Run from the migration root:

```powershell
node --check scratch\G43-TASK05-DEFENSE-DELIVERY-EVIDENCE-01\defense.cjs
node --check scratch\G43-TASK05-DEFENSE-DELIVERY-EVIDENCE-01\test.cjs
node --test scratch\G43-TASK05-DEFENSE-DELIVERY-EVIDENCE-01\test.cjs
```

The BEFORE test preserves the original behavior as a regression witness: the OP returns `OBSERVED_STABLE` without delivery or authoritative membership fields. AFTER tests require BLOCK for missing delivery, count-only membership, ambiguous commander candidates, and incomplete bindings. The synthetic complete-contract test is schema-only and explicitly leaves the product verdict unverified.

No runtime, host, browser, or product action is part of this defense.
