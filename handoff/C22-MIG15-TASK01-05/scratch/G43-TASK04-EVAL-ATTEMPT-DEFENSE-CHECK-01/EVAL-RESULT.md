# C22/MIG15/TASK04/G43/EVAL/ATTEMPT-DEFENSE-CHECK/01

**Verdict: offline defense regression checks PASS; the preserved upstream seq9227–9230 EVAL BLOCK remains in force.** Reservation: seq9300. This EVAL covers only local Node doubles and filesystem behavior. No OP or product file was edited; no Chrome, host, P8, real click, product action, or approval was used.

## Pins checked

- Defense source: 24,731 bytes, SHA-256 `1e990f1ef5b164b898bf2cfc436355e9736ac5846f5e4fee9e62e6d0f1a7db65`.
- Original seq9159 OP source: 21,306 bytes, SHA-256 `57a23e498530d223b906e63327b29a2971fa2302233bbf2d250f84f55ba1a2ed`.
- Preserved journal EVAL BLOCK: 3,354 bytes, SHA-256 `7f01a064d769485769231f88991fcb316298a28961685e8e807e388e9844b5f5`.
- All supplied defense package file sizes and SHA-256 values match its included manifest and the assignment pins. The copied BLOCK is byte-identical to the original EVAL `RESULT.md`.

## Checks

- `node --check same-page-city-host.cjs` — PASS.
- `same-page-city-host.test.cjs` — `PASS_OFFLINE_STRICT_DOUBLE`.
- `click-outcome-journal.test.cjs` — `PASS_G43_CLICK_JOURNAL_NEGATIVES: 4 cases`.
- `attempt-once-defense.test.cjs` — `PASS_G43_DEFENSE_ATTEMPT_ONCE` covering same-ID/directory replay, UNKNOWN fence, new-attempt fence, concurrent invocations, injected INTENT fsync failure, and startup journal scan.
- `independent-attempt-defense-eval.cjs` launches separate Node processes. Process one persists UNKNOWN after one mocked dispatch; a fresh process startup scan blocks. A separate ACK run is followed by a fresh process repeating the same ID and directory; it is refused with zero additional dispatches. Two simultaneous child processes with distinct attempt IDs also contend on the shared claim: one mocked dispatch succeeds and the other is refused before dispatch. Result: `PASS_INDEPENDENT_PROCESS_RESTART_AND_CONCURRENCY`.

## Findings and boundary

The seq9227 repeated same-attempt dispatch finding is addressed by exclusive INTENT journal creation: after restart, replay of the same attempt and directory is refused before a second `mouse.click` call. UNKNOWN retains the active claim; a later startup scan blocks before the host prepares or launches the browser. The supplied concurrency checks observed one dispatch winner for same-attempt and distinct-attempt invocations. The injected file-fsync failure blocks before dispatch and leaves replay fenced.

The durable writes fsync file contents. The Windows host does not support directory fsync (EPERM), so this evidence supports the package's stated ordinary-process-restart and exclusive-create boundary only. It does not establish sudden-power-loss durability of parent directory entries. No host/browser page identity, real CDP click semantics, or product behavior is proven.

## Commands

```powershell
node --check scratch/G43-TASK04-EVAL-ATTEMPT-DEFENSE-CHECK-01/same-page-city-host.cjs
node scratch/G43-TASK04-EVAL-ATTEMPT-DEFENSE-CHECK-01/same-page-city-host.test.cjs
node scratch/G43-TASK04-EVAL-ATTEMPT-DEFENSE-CHECK-01/click-outcome-journal.test.cjs
node scratch/G43-TASK04-EVAL-ATTEMPT-DEFENSE-CHECK-01/attempt-once-defense.test.cjs
node scratch/G43-TASK04-EVAL-ATTEMPT-DEFENSE-CHECK-01/independent-attempt-defense-eval.cjs
```

Exact EVAL output pins are in `EVAL-MANIFEST.sha256` (self-excluded).
