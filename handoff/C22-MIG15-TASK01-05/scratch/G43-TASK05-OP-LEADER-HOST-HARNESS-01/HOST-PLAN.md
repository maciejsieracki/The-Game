C22/MIG15/TASK05/G43/OP/LEADER-HOST-HARNESS/01 — HOST PLAN

Offline preparation only. Do not execute this adapter here. It accepts a host-owned already-open page and never launches or closes a browser. P8 remains HOLD.

Pins/base
- Frozen cfbe3ae0d762634ad423cfb641ab46e4d3675f81 `gra/src/main.ts`: 3118332 B, SHA-256 `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`.
- Local candidate `gra/tools/army-auto-recruit-general-live-test.cjs`: 8132 B, SHA-256 `2a04a41cd72a7e40942808f0387901b006e2fe48c9f88ae376b6825b19f7692c`. The same candidate bytes were found in multiple prior scratch copies with an exact cfbe main.ts. The tool path is not in the supplied `complete-frozen/gra` copy; `git show cfbe:gra/tools/...` reports the path absent, although the partial clone also failed its lazy fetch/config access. Its commit provenance therefore remains unresolved. It is copied only as a pinned reference; do not run it.
- New adapter: `adapter/leader-host-adapter.cjs`, 13763 B, SHA-256 `0fb6d73019ca828eb41bc595d10ff489603657adfaaada53883f3cbf7642d11e`.
- This copied official harness directly launches Playwright Chromium, builds to `/dev/shm`, and uses fixed slot `arg-live-slot`; that invocation is unsuitable for this no-Chrome/no-user-save task.
- Hook surface from frozen `main.ts:32552–32612`: real `order`, `queueIntents`, `rallyUnits`, `ensureAndSelectGeneral`, `selectGeneral`, `killGeneral`, `quickSave`, and `loadSlot`. It is installed only by the `civTest=1` boot path. Actual completion loop is `main.ts:48145+`; queued leader intent is copied to the spawned unit at `main.ts:48171`.

Host lock/profile prerequisites
1. Parent obtains the exclusive coordinator flock lease for this key before build/profile startup; keep it until the profile is discarded and the result is pinned. Stop if that lease is not held.
2. Use an isolated build from the exact frozen source and a fresh disposable browser profile. Supply an already-open page at `?playtest=mapa&civTest=1` that was built from the pinned main.ts. Record the built index/bundle hashes in the host result; this adapter can pin source files but cannot prove the loaded bundle's provenance.
3. Call `runExistingPage(page, {profileMode:'disposable-scratch', discardProfileAfterRun:true, runId:'<unique-8-to-32-chars>'})`. It refuses missing page, wrong profile URL, missing hooks, unpinned local inputs, and absent disposable-profile declaration. It does not own/close the page.
4. The adapter writes an actual game save to `g43_lhd_<runId>` through `quickSave` and reads it through `loadSlot`. The hook has no delete-slot method. Discard the whole disposable profile after capturing the report, never a user profile/save.

Prepared real-flow checks
- Ensure two distinct real leader IDs, pick the farther leader, select it, place exactly one real order, and require exactly one queue intent bound to it.
- Change selection to the alternate leader and read the queue again; target must stay bound to the first leader.
- Save/load before production and compare queue target plus changed selection.
- Advance real turns through `__eraTestDebug.endTurn`; match the single newly observed `rallyUnits` ID and its direct `rallyGeneralId` to the queued target. Save/load after production and compare that same ID/target.
- Queue to the alternate leader, remove it with the existing test hook, verify it is absent from `generals`, save/load the still-queued target and verify the leader stays absent, then run real production. If the new unit still carries the absent leader ID, adapter returns `BLOCK` (`PRODUCTION_UNIT_RETAINS_ABSENT_LEADER_ID`). A no-stale-target observation is reported as `HOST_CASES_OBSERVED_WITH_NOTES`, not product qualification.

Official-hook limits
- No API reorders the unit/stack array. A stack-order swap cannot be forced or proved by this hook.
- `order()` picks city placement internally; it cannot force two items into one city's queue for a strict same-city order test.
- `rallyUnits()` omits `typeId`, owner ID, and queue-entry ID. The adapter correlates one accepted order with one newly observed unit ID/target, not a stronger unit-to-queue receipt binding.
- No hook reads an explicit delivery-confirmation event/toast or validates commander liveness at completion. The absent-leader case can detect a stale target, but cannot prove a positive receipt to a living commander.
- `killGeneral` is a test mutator that removes the unit; it does not exercise combat death or ordinary death processing.

Prerequisite/BLOCK
- This agent did not build/open a page or run the adapter. The supplied frozen copy lacks a full top-level build tree and local dependencies; host must provide the exact frozen build and output pins. Harness commit provenance is unresolved as above. If the parent cannot attest the build/profile/lock prerequisites, do not execute.
