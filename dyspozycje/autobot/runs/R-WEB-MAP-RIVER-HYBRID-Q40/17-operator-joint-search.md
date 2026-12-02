# Q40 B — joint main route and full tree search

**STATUS: BLOCK**  
**DOMAIN: GAME**  
**TEMAT: R-WEB-MAP-RIVER-HYBRID-Q40**  
**GOAL:** preserve the final land mask, full per-parent 1:4:16 for masses ≥57, standalone outlet streams only for masses 8–56, and the existing coastal mouth gap ≤7.  
**BASE:** evaluator checkpoint `937773373a502799467235b978102caa8bc8f8aa`; local follow-up checkpoint `18fcab0fe6fb683792328dd2430b61ccd8313438`.  
**DECISION:** B remains authorized, via owner record `2ad64e9f08c8e115014d2ea28aad91470b6653de`.  
**RESULT:** bounded deterministic joint-search prototype produced no complete tree on the tested candidates. This is not a proof of geometric impossibility. No production generation parameters, land mask, exception, or gate threshold changed.

## Prototype

The test harness enumerates mouth-to-inland main-route paths under the existing legal-step model: start `seaDist` 1–2; subsequent land cells `seaDist` ≥2; no relief traversal; no repeated cells; adjacent steps; hard meander for the first eight steps, relaxed only when no strict next step exists; and the existing turn-window bound. It enumerates route prefixes up to 25 hexes and confirms each route terminates at the same open-sea mouth.

Every retained main route is immediately submitted to the complete-subtree backtracker. A route is accepted only when all four medium branches and all four tributaries per medium are built. Branches retain adjacency, occupied-cell, ring/loop, and foreign-tree separation rules. The experimental compact class is intentionally extreme: main length 3–25, medium net length 3, tributary net length 1, medium anchor `seaDist` ≥1, medium same/opposite anchor gaps 2/0, tributary gaps 1/0 and tributary anchor `seaDist` ≥1. The parent ratio remains exact.

Candidates are ranked using the unchanged exact `worstMainRiverCoastMouthGapOnMass` scorer for a single main path; completed multi-tree plans would be evaluated with that same exact scorer. This uses mouth-gap quality to prioritize route candidates. Route diversity is bounded to the best retained variants per mouth by coastal tail coverage/anchor count. The finite bounds are reported below.

## Results

All runs used the rebuilt Continents 168×120 seed 42 final-mask snapshot in `/dev/shm/q40-map-snapshot.json`. It contains final masses 83, 145, and 265. Snapshot generation took about 85 seconds. Search was deterministic for fixed inputs and class.

| Mass | Route enumeration | Branch search | Outcome |
|---:|---|---|---|
| 83 | Exhaustive: 22,955 DFS states; 13,753 legal main routes across 59 mouths; no route-node or route-candidate cap. Retained the top 20 variants on each of 26 mouths (492 routes). | 99,155 / 100,000 expansions; 15 per-main caps; 492 routes tried. | 0 complete trees. Best single-main exact gap 12. No complete-plan gap available. |
| 145 | 23,729 / 100,000 route states; 4,037 routes from 48 mouths. Forty mouths hit the local 1,000-node/100-route cap. Retained 3 variants per mouth (144 routes). | 7,517 / 8,000 expansions; 83 per-main 64-expansion caps; 144 routes tried. | 0 complete trees. Best single-main exact gap 19. Route enumeration and branch search are bounded. |
| 265 | 5,119 / 200,000 route states; 5,000-route cap reached across 50 mouths. Forty-nine mouths hit the local 1,000-node/100-route cap. Retained 3 variants per mouth (150 routes). | 9,444 / 12,000 expansions; 137 per-main 64-expansion caps; 150 routes tried. | 0 complete trees. Best single-main exact gap 35. Route enumeration and branch search are bounded. |

M83 is exhaustive only for the stated main-route graph and depth. It is **not** exhaustive over branch placements: among all 13,753 legal main routes, only 492 selected variants received branch searches, and 15 reached their per-main cap. Thus the result does not prove that no full tree exists. The same caution applies more strongly to M145 and M265, where both route enumeration and branch search stopped at explicit local/global limits.

No case reached a complete tree, so the exact coverage scorer never evaluated a complete 1:4:16 plan. The current results neither pass nor disprove B. They identify the next search work precisely: branch-plan evaluation must cover more than the retained 20/3 route variants per mouth or establish a valid dominance rule that makes pruning complete.

## Gates and existing status

- `npx tsc --noEmit`: **PASS**.
- This commit adds test-only search controls, a deterministic snapshot builder, and the bounded joint-search harness. Defaults used by production map generation remain unchanged.
- The previous report’s unchanged mouth gates remain red: Continents s42 had 11 failing masses / worst gap 112; Pangea s7 had one failing mass / worst gap 22. Those gates were not rerun in this diagnostic-only round and are not claimed as passing.
- The 8–56 exception and the 7-hex gap were not altered. The prior small boundary test result remains 68/68, including masses 57 and 59 rejected by the short-stream exception.

## Reproduction

```sh
node gra/tools/river-tree-q40-snapshot.cjs
node gra/tools/river-tree-joint-search.cjs --mass=83 --route-budget=50000 --route-candidates=100000 --tree-budget=100000 --per-main=512 --variants-per-mouth=20 --min-main=3 --max-main=25
node gra/tools/river-tree-joint-search.cjs --mass=145 --route-budget=100000 --route-candidates=5000 --tree-budget=8000 --per-main=64 --variants-per-mouth=3 --per-mouth-nodes=1000 --per-mouth-routes=100 --min-main=3 --max-main=25
node gra/tools/river-tree-joint-search.cjs --mass=265 --route-budget=200000 --route-candidates=5000 --tree-budget=12000 --per-main=64 --variants-per-mouth=3 --per-mouth-nodes=1000 --per-mouth-routes=100 --min-main=3 --max-main=25
```

## Next step

Keep the compact 1:4:16 contract and original mouth-gap scorer. Improve branch-route search or prove a safe dominance rule, then rerun the same masks with reported bounds. If a complete plan is found, validate it through unchanged production hierarchy/topology and outlet gates before any map-wide run. Do not interpret a search cap as infeasibility or expand the short-stream exception.

**CHANGES/COMMIT:** test-only solver and fixture controls plus this report; local commit recorded by the operator.  
**TESTS:** TSC PASS; search results above.  
**BLOCKERS:** no completed tree; M83 branch plans are pruned to a bounded subset; M145/M265 route/branch budgets remain incomplete; large mouth gate remains red.  
**DEPLOY/PUSH:** NOT DONE.
