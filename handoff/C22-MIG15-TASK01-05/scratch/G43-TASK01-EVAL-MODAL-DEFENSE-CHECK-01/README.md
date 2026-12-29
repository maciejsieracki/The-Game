# C22/MIG15/TASK01/G43/EVAL/MODAL-DEFENSE-CHECK/01

Independent exact-byte offline evaluation of `G43-TASK01-DEFENSE-MODAL-SUBSTITUTIONS-01`.

## Findings

The six defense inputs matched their assigned byte counts and SHA-256 values. The actual frozen modal remains unqualified because it has no shared inbox ID, structured amount field, or turn field. Party substitutions and scalar-turn substitutions block when compared with independent anchors. An absent selected ID also blocks without introducing a synthetic ID.

Page substitution is not covered: the defense API has no page identity anchor. Positive shared-ID substitution was not replayed because doing so would require a synthetic ID. These coverage limits are recorded in `independent-eval.json`.

## Offline commands

```powershell
node --check scratch/G43-TASK01-EVAL-MODAL-DEFENSE-CHECK-01/modal-substitution-guard.cjs
node --check scratch/G43-TASK01-EVAL-MODAL-DEFENSE-CHECK-01/negative-tests.cjs
node --check scratch/G43-TASK01-EVAL-MODAL-DEFENSE-CHECK-01/independent-eval.cjs
node scratch/G43-TASK01-EVAL-MODAL-DEFENSE-CHECK-01/negative-tests.cjs
node scratch/G43-TASK01-EVAL-MODAL-DEFENSE-CHECK-01/independent-eval.cjs
```

No browser, host, runtime, or product action was performed. OP and prior EVAL inputs were read only. Defense input manifest: `DEFENSE-SHA256SUMS.txt`. Evaluation artifact pins: `EVAL-SHA256SUMS.txt`.
