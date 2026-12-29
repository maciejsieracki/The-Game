# C22/MIG15/TASK04/G43/EVAL/JOURNAL-CHECK/01 — BLOCK

**Scope:** independent offline EVAL of the seq 9159–9165 journal OP bytes. STOP; P8 HOLD. No Chrome, host, WSL, product/runtime, approval, click, or external browser action was performed. No OP bytes were edited.

## Exact inputs checked

Opened the SQLite ledger read-only and recomputed each seq 9159–9165 artifact size and SHA-256 from the bytes at its recorded path. All seven matched the ledger. In particular, seq 9159 source is 21,306 bytes, SHA-256 `57a23e498530d223b906e63327b29a2971fa2302233bbf2d250f84f55ba1a2ed`. The preserved upstream `scratch/G43-TASK04-EVAL-POINT-GATE-CHECK-01/RESULT.md` remains the POINT-GATE-CHECK BLOCK (5,044 bytes, SHA-256 `4441b9c3568be7f75c03b5cb9a7c3cbd0ae61e2eda54be668806db523f70d3d0`). The upstream `DEFENSE_ABSENT` boundary is preserved; no defense claim is made.

## Independent checks

`independent-journal-eval.cjs` passed nine offline scenarios against the exact OP source:

- A rejected click promise after invocation records INTENT then UNKNOWN, reports count 1, and invokes click once.
- Missing click method and failed INTENT write refuse before dispatch with count 0.
- A failed terminal journal write after a resolved click reports UNKNOWN/count 1 and does not retry in that invocation.
- Timed-out or absent approval blocks before journal intent and dispatch.
- The actual append writer fsyncs the journal file descriptor. Source inspection confirms the runner recursively creates `host-output`, then creates an attempt subdirectory with non-recursive mkdir; its generated attempt ID includes 64 random bits.
- **Failure reproduced:** calling `runPageSequence` again with the same attempt ID and journal directory, after a fresh matching approval, records a second INTENT/ACKNOWLEDGED pair and dispatches a second click. The code does not read or reject a prior INTENT, UNKNOWN, or ACKNOWLEDGED record. `runHost` creates a new random attempt ID on each invocation, but it does not scan earlier journals or block a new attempt after a prior UNKNOWN. Therefore the no-retry property is scoped to one invocation and is not enforced across repeated invocations.

## Verdict

**BLOCK.** The within-call click outcome accounting, pre-dispatch intent failure behavior, and file fsync behavior passed the tested cases. The repeated-invocation path can dispatch again despite the no-retry requirement, including when a prior invocation left an UNKNOWN outcome. The runner also does not fsync the parent directory after creating the attempt directory, so the evidence supports an fsynced journal file but not a full power-loss durability claim for the directory entry. No runtime or product claim is made.

The full upstream POINT-GATE-CHECK BLOCK is preserved verbatim in its original file. This EVAL does not replace it or qualify any host/browser behavior.

## Test command

`node --check scratch/G43-TASK04-EVAL-JOURNAL-CHECK-01/independent-journal-eval.cjs`

`node scratch/G43-TASK04-EVAL-JOURNAL-CHECK-01/independent-journal-eval.cjs`

Observed result: `PASS_OFFLINE_JOURNAL_EVAL: 9 scenarios; REPRODUCED duplicate dispatch on repeated same-attempt invocation`.

## Pins

Exact byte sizes and SHA-256 values for this EVAL test, this report, exact OP source/manifest, and preserved upstream BLOCK are in `MANIFEST.sha256` (self-excluded).
