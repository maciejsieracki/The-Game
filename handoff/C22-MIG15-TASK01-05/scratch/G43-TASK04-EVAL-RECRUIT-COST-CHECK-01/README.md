# Recruitment cost runtime regression — offline OP

Task key: `C22/MIG15/TASK04/G43/OP/RECRUIT-COST-RUNTIME/01`

This isolated regression executes original source bodies extracted from the frozen build's matching source commit, `purchaseRecruitmentUnit`, `orderEmpireRecruitment`, city-cost/input helpers, and the original pure `planEmpireRecruitment` / `executeEmpireRecruitment` functions. The source copies and frozen CFBE HTML are SHA-verified before the runtime is constructed. Only TypeScript annotations on function headers and the explicitly enumerated local annotations in the pure planner are erased so Node can execute the original bodies. All other body text is unchanged.

The VM uses in-memory cities, treasury, manpower, and recruitment queues. Only game-state dependencies needed to enter and complete the ordinary Warrior purchase path are stubbed. There is no DOM, browser, host, user save, product mutation, installed dependency, click, approval, or live UI qualification.

## Tested scenarios

Each city-count case starts from the same base cost (10 gold and 2 manpower per unit). It calls the original order path with quantity 3, then calls it again with exactly the remaining quantity. It verifies exact accepted counts, balances after each stage, total queue count, one unit in every city, and the queued unit's base cost and rally intent.

- 12 cities: first 3 accepted, then repeat-buy 9; final gold 99,880 from 100,000, manpower 11,976 from 12,000, one queued unit per city.
- 42 cities: first 3 accepted, then repeat-buy 39; final gold 99,580 from 100,000, manpower 41,916 from 42,000, one queued unit per city.

## Offline command

```powershell
node scratch/G43-TASK04-OP-RECRUIT-COST-RUNTIME-01/test.cjs
```

This PASS is limited to the extracted source-function runtime and in-memory state. UI qualification remains `NOT_TESTED`; workflow is STOP and P8 is HOLD.
