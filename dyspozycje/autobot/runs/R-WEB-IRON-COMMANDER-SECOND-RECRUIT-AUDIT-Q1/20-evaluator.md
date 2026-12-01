# Independent evaluator — R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1

Baseline: `b6e86da1de42c81195bbaddede6d403653ea1f42` (`origin/main`, freshly fetched). Evaluated operator report: `5b6cc024080112a720ffc74086db5afad58fd36a`.

## Result: PASS WITH LIVE CASE UNMEASURED

The operator's central source-level conclusion is correct. The current cap is owner-wide and counts living plus queued Generals. `generalLimitForEra` floors the era number with a minimum of one; `canRecruitGeneral` allows recruitment while the summed alive and queued count is strictly below that limit. The current main source maps Iron to era `3`. Therefore, for Iron, cap values are 3: one alive/zero queued permits another; one alive/one queued still permits a third total; three combined alive and queued blocks the cap gate. A queued General reserves a slot.

I independently exercised the actual `gra/src/game/generals.ts` TypeScript from the pinned baseline (copied from Git to `/tmp` without editing product files) using Node `v24.22.3`. The real `generalLimitForEra`, `canRecruitGeneral`, and `attemptGeneralPurchase` functions produced:

```text
alive=1 queued=0 limit=3 allowed=true
alive=1 queued=1 limit=3 allowed=true
alive=1 queued=2 limit=3 allowed=false
purchase with alive=1 queued=1, capital and matching offer/cost: accepted=true, continuation calls=1
purchase at alive=2 queued=1: accepted=false, continuation calls unchanged=1
```

This verifies the cap and the purchase helper's cap/capital/offer checks. It is a synthetic helper-level control, not a live game reproduction. No owner save or full failure-state capture is available in this worktree/tracked tree, and the isolated scenario does not test the UI or economy/queue/spawn transaction. Thus the exact user-visible denial and the reported save remain unmeasured; the operator correctly does not claim otherwise.

## Other plausible gates in the current source

- The General offer is capital-only and depends on `bestGeneralUnitForOwner`. That derives candidates through the normal production availability path. An eligible Iron offer needs a current or immediately previous-era unit, the relevant tech, a valid civilization/replacement entry, and the capital's Barracks or an accepted Barracks upgrade. Iron General selection then narrows available candidates to mounted non-chariot units.
- The card is disabled for the source-defined cap reason, insufficient manpower, or missing required unit stock; the ordinary purchase card also applies the treasury check. These are source behaviors, not an observed message in the owner's case.
- Purchase revalidates capital/offer/cost/cap, then can reject for insufficient treasury, wrong/missing city ownership, siege, army-stack capacity, manpower, or stock. A missing eligible capital offer has its own source fallback text. No specific one of these causes can be selected without the case state and exact observed UI.

## Freshness and scope

`git fetch origin main` resolved to `b6e86da1de42c81195bbaddede6d403653ea1f42`; the report commit is one commit ahead and changes documentation only. I also fetched the intake ref; its current tip is `faf3a88f4e832770fafaa53073b2605f986192a8`, confirming the dispatch context exists while emphasizing that intake is not the evaluation baseline. No gameplay, balance, or test files were changed; no dependencies, build, browser, or push were used.

No gameplay-rule change is supported by this evidence. To finish the specific diagnosis, the missing evidence is a reproducible owner state (save or complete state capture) with era, capital/city setup, techs and Barracks/upgrades, living and queued owner-wide General counts, treasury/manpower/stock, siege and stack occupancy, plus the exact card state/message.
