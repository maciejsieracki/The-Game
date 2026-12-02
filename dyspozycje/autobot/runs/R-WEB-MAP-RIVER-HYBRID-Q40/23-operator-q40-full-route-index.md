# Q40 M83 full-route coverage index checkpoint

**STATUS: IN PROGRESS — package screen pending**
**BASE:** `50199e70f65114da4781031811d17066fd3c2d98`

## Completed route enumeration and coverage screen

Rebuilt the complete report-17 M83 main-route DFS on the Continents 168×120 seed-42 final-mask snapshot. It enumerated all **13,753** legal routes across **59** mouths in **22,955** DFS states. No route, mouth, time, or memory cap was hit. Every route was indexed by its exact main-cell mask and the coastline coverage mask obtained by the unchanged scorer's covered-coast seeds followed by BFS through the largest coastal component to depth 7.

The coverage-superset index contained 95 distinct masks and 269,651 route-to-mask entries. It completed the full indexed pair scan in 1.58 seconds at 116 MB RSS:

| Screen stage | Pairs |
|---|---:|
| Different mouths whose coverage masks jointly cover the full coastal component | 19,193,458 |
| Also disjoint main paths | 19,193,458 |
| Also combined main length ≤27 | 18,855,762 |

The first 1,000 space-qualified pairs were checked with `worstMainRiverCoastMouthGapOnMass`; all 1,000 returned `ok`. The bitset test is equivalent to the exact scorer's radius-7 BFS coverage test. The full screen processed every pair meeting the bitset condition; it did not invoke the scorer separately on all 18.86 million pairs.

## Package-screen progress and current limit

The route-level screening is complete; it has not yet screened the 13,753 routes for solo package feasibility or the 18.86 million eligible pairs for directional package constraints. A preliminary streaming package run over a 20-route prefix was interrupted after 36 seconds when RSS reached about 722 MB before reaching the prefix end. That run had no route/package completeness and yields no negative conclusion. The next iteration will bound generation itself and keep only compact per-route results; time and RSS checks outside package generation were insufficient.

No package witness was found or ruled out in this checkpoint. No map-wide generation or production edge validation was attempted. No production behavior changed.

## Reproduction

```sh
node gra/tools/river-tree-q40-full-route-screen.cjs --route-budget=50000 --route-cap=20000 --time-budget-sec=120 --routes-out=/dev/shm/q40-m83-all-routes.json
node gra/tools/river-tree-q40-full-route-screen.cjs --screen --routes-out=/dev/shm/q40-m83-all-routes.json --pair-budget=20000000 --exact-check-budget=1000 --time-budget-sec=120
```

The generated route file is session-local in `/dev/shm`; the deterministic builder and coverage index are in the local commit. No push.
