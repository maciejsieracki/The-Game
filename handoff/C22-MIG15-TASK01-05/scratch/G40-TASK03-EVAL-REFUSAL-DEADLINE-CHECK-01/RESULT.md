# G40 TASK03 independent EVAL — refusal/deadline check

## Verdict

**BLOCK for refusal/deadline qualification.** The pinned G39 oracle and its own offline fixture pass demonstrate fail-closed checks for offer ID, recipient, current turn, multiple rows, row removal, and a one-turn advance. They do not establish which turn is before, on, or after the offer deadline, and they do not establish that a disappearing offer was removed by expiry rather than another event. The oracle also treats a war-text change as a generic block; it has no distinct war-return outcome. `OBSERVED` is explicitly not a product PASS.

## Exact producer records and inputs

The local SQLite event index `scratch/C22-MIGRATION-20261227.sqlite` identifies seq 8427–8429 as the G39 TASK03 producer artifacts, key `C22/MIG15/TASK03/G39/OP/REFUSAL-DEADLINE-ORACLE/01` (timestamps `2026-12-29T07:20:49.590502Z`). Recomputed local pins:

| Seq | Producer artifact | Bytes | SHA-256 | Match |
|---:|---|---:|---|---|
| 8427 | `scratch/G39-TASK03-OP-REFUSAL-DEADLINE-ORACLE-01/refusal-deadline-oracle.cjs` | 9,780 | `ee1b7fcc16ea51e9cae2d4996061988a9f4d70cac75a109146a6679e6ecfbd40` | yes |
| 8428 | `scratch/G39-TASK03-OP-REFUSAL-DEADLINE-ORACLE-01/HOST.md` | 1,894 | `f28daaee3c4294078ac769297565379747240e5456acf77d59bcf9fb201ec945` | yes |
| 8429 | `scratch/G39-TASK03-OP-REFUSAL-DEADLINE-ORACLE-01/RESULT.md` | 2,814 | `1da1bb1089949ae12c5e9d741f167065c22e3cc6cb78825bc7fd03931a4a93d2` | yes |
| — | Frozen build input `scratch/host-task14-cfbe3ae0-02/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` | matches stated frozen pin |

## Independent checks

- Re-ran the producer's `node .../refusal-deadline-oracle.cjs --offline-test`: `OFFLINE_PASS`, all 10 listed synthetic checks passed, `browserUsed: false`.
- Ran `node --check` and [independent-check.cjs](independent-check.cjs). Output: `EVAL_FINDINGS_REPRODUCED`.
- The independent probes construct public-state snapshots only and call exported comparison functions; no Chrome, WSL, browser, runtime, network, or product edits were used.
- Valid synthetic refusal and one-turn disappearance still return `OBSERVED`.
- Three deadline-text states — `wygasa za 2 tury` at T7→T8, `wygasa z końcem T8` at T7→T8, and `wygasło w T6` at T7→T8 — all return the same `OBSERVED`. The first is a false-positive expiry shape because the offer text says two turns remain, yet the oracle accepts disappearance one turn later. The other two show it does not identify on-boundary versus already-past status.
- A same-turn disappearance with `wygasa teraz` returns `OBSERVED` from `compareRefusal`; its pure comparison input contains no action provenance. The live wrapper does click the public reject control, but it does not independently record a production effect or establish that a concurrent deadline event did not remove the row.
- A changed war text returns only `BLOCK: war display changed across expiry boundary`; no result distinguishes an expected war return from unrelated status change.

## Limits

This is offline evaluation of the pinned observer and its public-state comparison contract. It does not evaluate a live diplomacy UI or actual product state. The visible deadline string may not have a stable parse contract; absent an exact public deadline model, the observer must block rather than assert a boundary. This evaluation makes no runtime or product claim.

## EVAL artifacts

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `independent-check.cjs` | 3,054 | `76e8ede59979b5664fd7ffb9f880b7dc526f324284c0a77af06d296466628250` |
| `independent-output.json` | 2,296 | `84ba802d6610021e302944d461545864be73d3e6c7ddd6de4bfe8c9f69244e12` |

