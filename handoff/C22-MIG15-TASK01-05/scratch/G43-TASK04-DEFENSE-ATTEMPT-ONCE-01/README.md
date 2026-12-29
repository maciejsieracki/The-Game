# C22/MIG15/TASK04/G43/DEFENSE/ATTEMPT-ONCE/01

This isolated defense copy builds on the exact seq9159 OP source and preserves the original seq9227–9230 EVAL BLOCK. It does not change those upstream artifacts or upgrade the verdict.

## Defense behavior

- `click-outcome.jsonl` starts with a durable INTENT created with exclusive `wx`; a prior journal makes replay fail before dispatch, including after process restart.
- A durable `.click-dispatch-active` claim in the host-output parent serializes dispatch across different attempt directories. It remains in place on UNKNOWN or storage uncertainty. It is removed only after the terminal ACKNOWLEDGED journal record is fsynced.
- Host startup scans prior attempt journals before launching Chrome. Any INTENT without a safe terminal record, UNKNOWN, malformed journal, or active claim blocks a new run.
- A journal or claim create/write/fsync failure blocks before the call. A failed click acknowledgement stays UNKNOWN and is never retried. A prior REFUSED attempt remains consumed for that attempt ID and directory.
- The existing PNG, full human approval tuple, same-page checks, STOP and P8 HOLD remain present.

## Durability boundary

The file descriptors for INTENT, terminal journal records, and dispatch claims are fsynced before their state is relied on. On this Windows host, `fsync` on directory handles returned EPERM. Therefore this package claims file-level persistence across ordinary process restart and atomic exclusive-create behavior on the local filesystem; it does not claim full sudden-power-loss durability of directory entries. If file write/fsync or exclusive creation returns an error, the code blocks before dispatch. If the persistent active claim survives an UNKNOWN, recovery requires manual evidence review; this package never removes or resets it automatically.

## Offline verification

```powershell
node --check scratch/G43-TASK04-DEFENSE-ATTEMPT-ONCE-01/same-page-city-host.cjs
node scratch/G43-TASK04-DEFENSE-ATTEMPT-ONCE-01/same-page-city-host.test.cjs
node scratch/G43-TASK04-DEFENSE-ATTEMPT-ONCE-01/click-outcome-journal.test.cjs
node scratch/G43-TASK04-DEFENSE-ATTEMPT-ONCE-01/attempt-once-defense.test.cjs
```

The defense suite covers same attempt ID and directory replay, restart after UNKNOWN, a new attempt after UNKNOWN, concurrent same-attempt invocations, injected fsync failure and restart refusal, and the host-start journal scan. These are local offline doubles and filesystem checks, not browser or product qualification.

## Provenance

Original reservation: seq9112. OP deliverables: seq9159–9168; exact source at seq9159 is 21,306 bytes, SHA-256 `57a23e498530d223b906e63327b29a2971fa2302233bbf2d250f84f55ba1a2ed`. Independent journal EVAL BLOCK: seq9227, based on input pins seq9224–9226; exact EVAL source/result/manifest records remain unchanged in `scratch/G43-TASK04-EVAL-JOURNAL-CHECK-01/`. The preserved result text is copied to `UPSTREAM-EVAL-BLOCK.md` for review. The previous POINT-GATE-CHECK BLOCK remains unchanged as well.

No Chrome, host, WSL, product, approval, or real click was run. No runtime/product qualification or P8 authorization is granted.
