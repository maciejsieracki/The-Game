# C22/MIG15/TASK04/OP/MIG15-R3 — #39A UI purchase probe

**Base:** `0168941e3d084207402bd8fc4c21457764b3f703`  
**Scope:** #39A empire recruitment UI, 12 and 42 player cities, exact balances and counters, partial purchase/exception retry.  
**Review mode:** source and archived evidence read only. This artifact does not edit product, Robocza, or history. It does not claim a new runtime PASS.

## Invocation and current execution state

Historical runner invocations (from the prepared WSL test environment, with its referenced `/workspace/scratch/...` roots and dependencies mounted):

```sh
cd /workspace/scratch/empire39EraR2 && node empire-era-r2-12-42-r3.cjs
cd /workspace/scratch/empire39EraR2 && node empire-era-r2-partial-exception-r6.cjs
```

Those archived scripts in this checkout are `audit-civ6/c22/restart/empire39EraR2/empire-era-r2-12-42-r3.cjs` and `.../empire-era-r2-partial-exception-r6.cjs`; each hard-codes its WSL source/dependency paths. Their archived stdout and status files are preserved alongside them. The exact native candidate smoke invocation is `cd /workspace/scratch/candidate-mig15/gra && node tools/empire-recruit-all-live-test.cjs`; that test currently exercises 3 live-browser cities, so it is supporting runtime evidence only and cannot substitute for the 12/42 matrix.

**This session:** no runner was executed. `scratch/candidate-mig15/gra/node_modules` is absent, and the WSL `/workspace` mount is not available in this environment. Therefore the archived stdout is captured historical evidence, not a fresh execution against the task base. Fresh execution is BLOCK until the host supplies the referenced dependencies/WSL paths or a separately pinned runner that targets this candidate commit.

## Read-only product review

Reviewed `scratch/candidate-mig15/gra/src/ui/empireRecruitPanel.ts` at SHA-256 `4d078ffbcd9ac73a9fa7b854aad8c0cc0c51c5c2faaaad2da15d1e263e516e7a`. In `orderAll`, rows with positive drafts are sent through `onOrder`; full accept clears that draft, partial accept retains `q-accepted`, and a rejected callback retains the quantity. On thrown callback it reads the current queued-count delta, preserves `q-delta`, or quarantines the type when the outcome cannot be established. This supports the probe assertions below; source inspection alone is not runtime evidence.

## Captured archived evidence

The archived R3 panel replay report `audit-civ6/c22/restart/empire39EraR2/empire-era-r2-report-pl-r3.md` and stdout record 12 and 42 synthetic jsdom city cases. Both runner status files are `0`; check status is `0`. It is not Chrome/full-game/save-load evidence. The R6 report `.../empire-era-r2-partial-exception-report-pl-r6.md` and stdout record 42-city partial rejection and forced second-type callback exception followed by retry; both runner/check statuses are `0`.

R3 fixtures use one recruited type at **10 gold, 1,000 MP, 2 wood per unit**, with initial totals set to support the requested quantity. Expected exact recorded balances:

| City count / event | queue | gold | MP | wood | UI accepted counter |
|---|---:|---:|---:|---:|---|
| 12 after batch | 12 | 999,880 | 0 | 11,976 | `1 of 1` types |
| 12 after one X | 11 | 999,890 | 1,000 | 11,978 | n/a |
| 42 after batch | 42 | 999,580 | 0 | 41,916 | `1 of 1` types |
| 42 after one X | 41 | 999,590 | 1,000 | 41,918 | n/a |

For both R3 cases, draft after full acceptance is `0`; refresh count after batch is `1`; one cancellation removes exactly one queue entry and refunds the recorded 10 gold, 1,000 paid MP, and 2 wood. The saved MP cost remains 1,000 even when the cancellation-time epoch's current price is 2,000. After completion, queue is empty and completed count is respectively 12/42.

R6 uses 42 cities and two types, 42 Warriors followed by 42 Archers, same per-unit costs. First pass accepts Warriors only: queue `(42,0)`, drafts `(0,42)`, balances `(999,580 gold; 0 MP; 41,916 wood)`. Retry before replenishing MP is a no-op on queue/balances and retains Archer draft 42. After restoring 42,000 MP, retry invokes **only Archers once**, ending queue `(42,42)`, drafts `(0,0)`, balances `(999,160 gold; 0 MP; 41,832 wood)`. A subsequent click makes zero callbacks and changes no state. The forced-exception case has the same final state; the first accepted Warrior batch remains intact and the Archer draft survives for retry.

Archived stdout hashes: R3 `a1315142443e33dd719e50b1094b5cb9e65bc832de998ab6fcb70a3ddb91800f`; R6 `89ecefdb5712615a471c8dea01c7bcd7de062c7892440b7919bb87a606281df5`; runner hashes: R3 `425e6da1b1579d9c374ffcc824f8ab44265ab8631af60b8f2a5ece4085545c83`; R6 `d3ccbebf46e34f972ea31e886bb954e7853c23864c1f68b71ddee50e56c01a436`. Use `Get-FileHash -Algorithm SHA256 <path>` or `sha256sum <path>` for complete output-file identity.

## Independent runtime evidence required for a new PASS

A reviewer other than this operator must run the same candidate bytes and preserve command, UTC, exit code, stdout/stderr, and SHA-256 for runner, source files, and outputs. Runtime evidence must exercise actual rendered candidate UI and production callbacks (not a reimplementation of `orderAll`) in isolated disposable game state, then independently read queue/resource state from the game/test debug API after each click.

Required cases and invariant checks:

1. 12 and 42 owned cities: select general; set one draft to city count; click `Rekrutuj wszystkie`; verify one callback/order per type, exactly N queue additions distributed over N cities, accepted count `1 of 1`, draft `0`, correct rally/general and saved MP cost, and exact totals above.
2. Single X: remove exactly one queued order, refund its stored gold/MP/wood values once, preserve all other entries and the intended general; verify cancellation-time price changes do not replace stored paid MP.
3. Partial acceptance: two drafted types. First type fully accepts; second accepts 0 (and a distinct test accepts a strict partial count). Verify accepted queues remain once, first draft clears, second draft becomes `requested-accepted`, and the UI message/counters identify outcomes without claiming full acceptance.
4. Retry: first retry with insufficient funds is state-preserving; after replenishing only the missing resource, click again. Verify only the remaining draft quantity is submitted, no prior type is duplicated, exact final balances and queue totals, then another click causes zero callbacks and zero mutations.
5. Callback exception after first type and during second: independently inspect actual queue delta. Retry only the unresolved remainder; if queue state cannot be read, the type must be quarantined and the test must stop without claiming a safe retry.
6. Repeat full 12/42 run with save/load if claiming persistence; compare pre-save and post-load queues, drafts if specified, and ledger. A synthetic jsdom replay cannot pass this criterion.

## Decision criteria

- **PASS (scoped):** independent runner on identified candidate bytes meets all listed 12/42, accounting, counters, partial, retry, no-duplicate, and post-click readback assertions. State exactly whether browser, full-game runtime, and save/load were exercised. Archived evidence alone never upgrades this to a new PASS.
- **FAIL:** reproducible mismatch in accepted count/draft, queue delta, cost/refund, resource balance, retry duplication, callback count, or UI status; preserve failing output and exact state transition. Do not repair product in this task artifact.
- **BLOCK:** runner/dependencies/target bytes unavailable; only stale-base logs exist; runtime/readback cannot distinguish committed queue from callback return; UI cannot be exercised; or an exception leaves queue delta uncertain. Report the missing prerequisite and do not infer PASS from source inspection or prior R2 evidence.

## Evidence index

- Product source reviewed: `scratch/candidate-mig15/gra/src/ui/empireRecruitPanel.ts` (SHA above).
- Historical 12/42 report and runner/log/status: `audit-civ6/c22/restart/empire39EraR2/empire-era-r2-report-pl-r3.md`, `empire-era-r2-12-42-r3.cjs`, `empire-era-r2-r3.stdout.log`, `empire-era-r2-r3.stderr.log`, `empire-era-r2-r3.status`, `empire-era-r2-r3-check.status`.
- Historical partial/retry report and runner/log/status: `audit-civ6/c22/restart/empire39EraR2/empire-era-r2-partial-exception-report-pl-r6.md`, `empire-era-r2-partial-exception-r6.cjs`, `empire-era-r2-partial-exception-r6.stdout.log`, `empire-era-r2-partial-exception-r6.stderr.log`, `empire-era-r2-partial-exception-r6.status`, `empire-era-r2-partial-exception-r6-check.status`.
- Independent scope limitation reference: `audit-civ6/c22/restart/coverage47EraR2/coverage-era-r2-independent-review-20261227T155521Z-pl.md`, which identifies the 12/42 cases as synthetic UI/jsdom, not Chrome or full-session runtime.



