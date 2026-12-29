# C22/MIG15/TASK01/G43/DEFENSE/MODAL-SUBSTITUTIONS/01

## Scope

Independent offline defense for the two substitutions recorded by the pinned G43 EVAL: (1) changing the party in both visible row and modal title, and (2) changing the lone scalar turn. Prior OP and EVAL artifacts are read-only and were not edited.

The EVAL's `offline-eval.json` records that its party and scalar-turn negative cases returned `PASS_READ_ONLY_BINDING` against synthetic shared-ID controls. This follow-up does not replay those controls and does not create, supply, or claim a modal ID. The real frozen modal still has no public shared ID, structured amount field, or turn field, so the overall result remains BLOCK.

## After guards

`modal-substitution-guard.cjs` requires an independent party anchor to detect a paired row/title party substitution. It requires the visible, selected-entry, and modal turn observations to agree to detect a scalar-turn substitution. Missing anchors themselves BLOCK. Even if party/turn text is consistent, these functions never qualify the modal: the pinned template must expose a public shared inbox ID, structured amount field, and turn field, and it does not.

## Offline commands

From the migration root:

```powershell
node --check scratch/G43-TASK01-DEFENSE-MODAL-SUBSTITUTIONS-01/modal-substitution-guard.cjs
node --check scratch/G43-TASK01-DEFENSE-MODAL-SUBSTITUTIONS-01/negative-tests.cjs
node scratch/G43-TASK01-DEFENSE-MODAL-SUBSTITUTIONS-01/negative-tests.cjs
```

The test checks the prior EVAL report as the “before” record without replaying its synthetic shared-ID controls. The “after” cases BLOCK paired party substitution, missing party anchor, missing independent turn anchors, a scalar turn change against independent anchors, and the actual frozen template. No browser, host, runtime, or product action is used.

## Input pins

The exact inputs from the OP and EVAL are pinned and rechecked by the test. The build is 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`. The OP and EVAL input file pins are listed in `offline-check.json` and `SHA256SUMS.txt`.
