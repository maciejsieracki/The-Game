# C22/MIG15/TASK05/G31/EVAL/START-CLEANUP-7998/01 — BLOCK

Audit UTC: 2026-12-28 21:05:01 UTC. Session/turn or SQLite receipt unavailable in evaluator context.

## Scope and evidence

Read-only audit of the reported seq 7998 WIP start/cleanup claim, package pin, and hanging-transport risk, using the existing host fixture evidence. I did not run Chrome, attach to CDP, enter LIVE, change product files, touch P8, or replay UNKNOWN. The seq 7998 WIP artifact and its missing ACK receipts were not present in the inspected fixture set; this report does not qualify or invent those receipts.

Read `scratch/G30-host-handoff-8005.md` (SHA-256 `EDEB3CD45B532ED71DBB977A7D6A53D62106F67566A8FEB81F7C8DED3110A7C4`). It explicitly characterizes TASK05 seq 7998 as WIP with missing receipts and requests independent startup-failure/cleanup review before runtime. It grants no P7/P8 credit.

## Fixture audit

| Evidence | SHA-256 | Observation |
|---|---|---|
| `scratch/G30-host-fixture02-a.cjs` | `1EE0AEDB986E11A3348A7902F906545F70F9B60F3FC38492900874A09D13A88C` | Launches isolated host Chrome, then `spawnSync` runs the pinned defense script with 60s timeout. `finally` awaits close of the owned persistent context. Its child times out; report records null status and `ETIMEDOUT`. |
| `scratch/G30-host-fixture02-a.cjs.json` | `F2E4A8F6B2F2A1BC72E404A9F5E5D2CF5EE86FD1A4DEBA23E976113525770282` | Captures timed-out invocation plus a second report: imported probe consumes `--host-run`; expected city is missing. This is a startup/argv collision, not product evidence. |
| `scratch/G30-host-fixture02-b.cjs` | `1DA076BE5BF42421598FFF0B4464F1140A6C72FA2B8D1C30CC2503B3A46AAA3F` | Attempts preload sequencing but still uses synchronous child execution with 20s timeout; owned context close is in `finally`. |
| `scratch/G30-host-fixture02-b.cjs.json` | `1C280BA5D8565D30738AF55E87556AF36E51C1274AA18105EB8B8B52CD2547CD` | Invocation again timed out (`ETIMEDOUT`); no child success/cleanup receipt. |
| `scratch/G30-host-fixture02-c.cjs` | `254D6A1DEFA9CFB34DE97B33758EE41BF0A991B35FA3461B73EDE2D362A2C1CB` | Uses async `spawn`, and closes only the Chrome context it owns in `finally`. It requests child `timeout: 20000`, but `child_process.spawn` does not enforce the `spawnSync` timeout option; its parent awaits `close` without an independent deadline. A nonterminating child can therefore leave this fixture waiting and the owned browser context open. The `endedUtc` stdout trigger closes Chrome only after the child has emitted its final report. |
| `scratch/G30-host-fixture02-c.cjs.json` | `1438CB09F1C1E6B3E4426646A71BC8245BB7C85180B7615434ACB1CB047E8EFE` | One isolated run ended status 0 at 20:32:52.733Z with ten DOM rejection cases. It is not game/runtime proof and does not exercise a child that hangs after startup or before final JSON. |

The fixture sequence supports the diagnosis that A/B failure cleanup was bounded by the synchronous timeout and outer `finally`; C demonstrates one successful isolated completion. It does **not** establish bounded cleanup for every error path: C’s asynchronous child wait has no effective timeout, and the final-report event is a prerequisite for its Chrome close. A hang before that event leaves the parent waiting. A/B and C are separate proof files; they are not receipts for seq 7998.

## Package pin and conclusion

The locally referenced `scratch/G30-host-pw1561/node_modules/playwright-core/package.json` identifies version 1.56.1, 1,454 bytes, SHA-256 `428ba2490bb4eec3a9bf62838207D35318ECFB6677801AE770445BFA52007C27`. This matches the package pin independently stated in TASK05 DEFENSE-06/07 evidence. The fixtures load this local package by path; the fixture outputs show the package pin, but the launchers themselves do not assert package bytes before launching. Treat the known pin as corroborated metadata for these fixture runs, not as an enforced pre-launch guard for seq 7998.

**Verdict: BLOCK for seq 7998 WIP start/cleanup qualification.** Static evidence identifies an argument/import startup failure in A, timeout failures in A/B, a successful isolated C case, and an unresolved hang path in C. Exact WIP bytes, package-enforcement behavior, and sequence-linked ACK/START/cleanup receipts are unavailable here. No missing ACK is inferred, synthesized, or promoted. No runtime or P8 credit.

