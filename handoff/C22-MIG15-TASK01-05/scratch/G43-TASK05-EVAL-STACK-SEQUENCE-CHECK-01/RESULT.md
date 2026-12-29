# C22/MIG15/TASK05/G43/EVAL/STACK-SEQUENCE-CHECK/01

## Verdict

**BLOCK for claiming a delivered/complete stack observation; limited static-sequence behavior confirmed.** This is an offline independent evaluation of the exact OP bytes pinned at SQLite events seq9153–9155. It is not a real-page observation and is not a product PASS.

## Exact OP pins

The read-only SQLite `event` rows and current files agree exactly:

| Seq | Artifact | Bytes | SHA-256 |
|---:|---|---:|---|
| 9153 | `scratch/G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/runner.cjs` | 7,568 | `aa4d30877e04af46711d5a4603125d9cb8a1d9de533a2afb492f57ff70124de5` |
| 9154 | `scratch/G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/test.cjs` | 4,360 | `e3e848a41b406cfc51f46d6777875c7c3f7d39a26786926a0a176a128ad01605` |
| 9155 | `scratch/G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/README.md` | 2,209 | `e62dff83ab7592079c7a30b716ca8ad71e107bdf00153531fa1942b6dcc345d2` |

## Independent checks

`node --check` succeeded and `node --test scratch/G43-TASK05-EVAL-STACK-SEQUENCE-CHECK-01/eval.cjs` passed 6/6 assertions. The harness imports the pinned runner and independently constructs source-shaped visible-DOM inputs; it does not use a page, Chrome, product runtime, or app globals.

- A singleton-shaped one-card/one-count snapshot is accepted as `OBSERVED_STABLE`.
- Four identical snapshots also return `OBSERVED_STABLE` even though the input contains no selection event, selected-unit signal, or delivery record. Thus selection-only without delivery is indistinguishable from delivery in this input contract.
- A changed visible turn, unit composition/order, commander identity, or stack title position between reads blocks.
- No visible membership card and a visible count/card mismatch block.
- A matching card count proves only agreement between the rendered count and cards. The runner does not obtain an authoritative membership list or bind each visible unit to a known selected stack. It cannot certify complete membership from count equality alone.

The OP `--build-check` succeeded against the four frozen build asset pins declared in the runner. No real page was supplied or accessed. The code cannot establish that the real page selected the intended stack, that a selection was delivered, or that its visible cards exhaust true stack membership.

## Artifacts

`eval.cjs` is the independent harness. `eval-test.log` records its 6/6 result. `RESULT.md` is this report. `manifest.sha256` pins those three EVAL artifacts; the manifest's own bytes and SHA-256 are sent in the keyed result message to avoid a self-referential manifest entry.
