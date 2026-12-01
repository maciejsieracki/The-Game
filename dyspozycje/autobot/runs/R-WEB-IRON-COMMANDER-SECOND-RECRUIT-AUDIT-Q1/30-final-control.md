# Final Control — R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1

STATUS: PASS-WITH-NOTES for the bounded source/helper diagnostic; BLOCK / NIE_ODTWORZONO for the owner's reported live case.
BASE: `b6e86da1de42c81195bbaddede6d403653ea1f42` (`origin/main`, freshly fetched).
REVIEWED: operator `5b6cc024080112a720ffc74086db5afad58fd36a`; evaluator `d11fe28dc03cb7e9a093c161e05b2c0cd92266e2`.

## Independent checks

- Fresh `git fetch origin --prune`: completed; `origin/main` remains `b6e86da1d`. The two reviewed commits are documentation-only and the worktree was clean before this report.
- `git diff --check 5b6cc0240^ 5b6cc0240` and `git diff --check d11fe28dc^ d11fe28dc`: pass.
- Extracted `gra/src/game/generals.ts` from pinned `b6e86da1d` to `/tmp` and ran its actual exports under Node v24.22.3 with `--experimental-strip-types`. `generalLimitForEra(3)` returns 3; `canRecruitGeneral(3, {alive:1, queued:0})` and `{alive:1, queued:1}` return true; `{alive:1, queued:2}` and `{alive:0, queued:3}` return false. `attemptGeneralPurchase` accepts a matching capital offer below the cap (callback once) and rejects at cap before invoking the callback (callback count remains one).
- Source trace in `gra/src/main.ts` maps Iron (`zelazo`) to era 3. Main computes alive and queued Generals across all cities belonging to the owner; the offer is capital-only. The ordinary purchase path has later gates for treasury, ownership, siege, stack capacity, unit availability, manpower, and stock. These corroborate the operator/evaluator account but do not identify which gate, if any, blocked the user's case.

## Verdict and limits

The control verifies that the Iron-age cap itself permits a second General with one alive and no queued, and permits a third with one alive and one queued. It rejects the cap only when alive plus queued reaches three. This is a synthetic helper-level control, not a save reproduction or full UI/economy/queue/spawn flow. The report's live user case remains unmeasured; no gameplay change is justified by this diagnostic.

No Chromium or full focused harness was run. The current checkout is sparse (`gra/package.json` only; no `gra/src` or `gra/node_modules` materialized), and the evaluator/operator did not claim live runtime validation. Browser verification would not substitute for the missing case state.

## Exact condition to resume

Resume the user's case only after obtaining either the save from immediately before the failed purchase or a complete state capture containing: owner era; all owned cities and capital identity; capital Barracks/upgrades and relevant techs (including Sztuka wojenna); all living owner-wide `isGeneral` units and queued General orders in every owned city; treasury, manpower, and required unit stock; siege state and stack occupancy at the capital; plus the exact visible card state/disabled message and steps that produced it. Replay that same state and compare the reported rejection against the cap, offer, and downstream purchase gates. Until then, retain `NIE_ODTWORZONO`; do not change the cap or present the synthetic control as proof of the user's case.

DEPLOY/PUSH: NOT PERFORMED.
