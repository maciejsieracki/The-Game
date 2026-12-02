# Q40 M83: joint two-main package search

**STATUS: BLOCK**
**BASE:** `561d33821087204ef32d291c7b41fa73d6d0bc1a`
**TARGET:** exact two-main mouth gate ≤7, full per-parent `1:4:16`, branch geometry compact 3/1, actual node degree ≤4. No production default, land mask, exception, scorer, or threshold changed.

## Method

The search chooses both main paths first and runs the unchanged `worstMainRiverCoastMouthGapOnMass` scorer in both orders. It then enumerates every legal compact medium path and its four single-cell tributary leaves for each main anchor and side. Medium paths have net length 3 and tributaries net length 1; branch cells require sea distance ≥1. The enumerator checks land terrain, turn windows, no repeated cells or path wrap, eligible relief endpoints, anchor spacing 2/0 and tributary spacing 1/0.

Each medium plus its four leaves is one package. Bitsets track its seven new cells. Forward checking rejects a partial first tree if fewer than four unused anchor groups remain or fewer than 28 branch cells remain. The second main path is reserved as occupied while choosing first-tree packages, without a symmetric halo. For the second tree, branch packages are filtered against the full one-cell halo of the first tree; after every first tree, forward checking checks whether four compatible packages remain. Completed first trees and any complete pair are checked from the actual union of river edges: no ring condition and maximum incident edge count ≤4. Each accepted tree contains four medium packages, each with four tributaries.

The enumerator has no random branch choice. It tries each legal medium direction and every legal tributary direction. Search limits were 30,000 DFS nodes and 20,000 pair-plan checks per order; no evaluated order reached either limit.

## Report 20 witness

Snapshot: Continents 168×120, seed 42, final M83 mask. Witness outlets `27,63` and `26,72`, route lengths 16 and 11. The exact scorer returns gap 7 in both orders. Of eight route variants at those mouths and lengths, two pairs have overlapping mains and are rejected. The other six disjoint route pairs were tested in both orders (12 ordered runs).

| Route order | Package candidates | Main anchor groups | DFS nodes | Complete first trees | Second-tree package candidates | Pair plans |
|---|---:|---:|---:|---:|---:|---:|
| Long main first, six disjoint route pairs | 6–11 per order | 28 | 13–21 per order | 0 | Not reached | 0 |
| Short main first, six disjoint route pairs | 3–6 per order | 18 | 1 per order | 0 | Not reached | 0 |

Across these runs the enumerator expanded 1,737 medium-path nodes and 3,181 leaf assignments, yielding 76 complete packages. No DFS or pair-plan budget was hit. The short-main-first ordering is forward-pruned at the root because fewer than four compatible package anchors exist. In the long-main-first ordering, all eligible package combinations were exhausted without a four-package tree. This is a finite rejection of these six exact route pairs under the specified geometry; it does not reject other main routes.

## Additional exact-gap route probes

To check whether the obstruction was only the report-20 witness geometry, four deterministic route pairs from the retained 492-route set were also selected by short total length and exact gap. Each scorer result was rechecked in both orders.

| Route indexes | Main lengths | Exact gap both orders | AB complete first trees / pair plans | BA complete first trees / pair plans | Result |
|---|---:|---:|---:|---:|---|
| 389 / 410 | 4 + 4 | 7 | 0 / 0 | 0 / 0 | No first tree; 59 and 83 packages |
| 245 / 410 | 5 + 4 | 7 | 0 / 0 | 0 / 0 | No first tree; 86 and 83 packages |
| 244 / 249 | 5 + 5 | 5 | 0 / 0 | 0 / 0 | No first tree; 117 and 73 packages |
| 191 / 204 | 8 + 8 | 5 | 0 / 0 | 0 / 0 | No first tree; 102 and 45 packages |
| 133 / 161 | 10 + 10 | 7 | 95 / 0 | 0 / 0 | AB exhaustively finds 95 first trees, each with max node degree 4; none leaves a compatible second-tree package |

For the 10+10 pair, AB explored 3,446 DFS nodes; all 95 complete first trees were validated at actual degree ≤4. The second-tree forward check examined each plan and found zero compatible packages. BA explored 191 nodes and found no first tree. Neither order approached the 30,000-node limit.

## Conclusion and boundaries

No complete two-tree witness was found. The report-20 route class has no first tree under exhaustive package enumeration for the six disjoint pairs. For the 10+10 sample, the first tree exists, but exhaustive second-tree forward checking rejects all 95 candidates. These are route-specific finite rejections, not a proof that M83 or Q40 is globally infeasible. There remains unsearched route-pair space from the 492-route fixture; this attempt did not enumerate all 14,955 exact-gap-compatible disjoint pairs.

No full M83 pair passed, so M145/M265, boundary masses 57–59, map-wide Continents/Pangea generation, and performance gates were not rerun. No push, integration, or publication.

## Reproduction

```sh
node gra/tools/river-tree-joint-search.cjs --mass=83 --route-budget=50000 --route-candidates=100000 --tree-budget=100000 --per-main=512 --variants-per-mouth=20 --min-main=3 --max-main=25 --routes-out=/dev/shm/q40-m83-routes.json
node gra/tools/river-tree-q40-pair-package-search.cjs --tree-node-budget=30000 --pair-budget=20000
node gra/tools/river-tree-q40-pair-package-search.cjs --route-a-index=133 --route-b-index=161 --tree-node-budget=30000 --pair-budget=20000
node gra/tools/river-tree-q40-pair-package-search.cjs --route-a-index=389 --route-b-index=410 --tree-node-budget=30000 --pair-budget=20000
node gra/tools/river-tree-q40-pair-package-search.cjs --route-a-index=245 --route-b-index=410 --tree-node-budget=30000 --pair-budget=20000
node gra/tools/river-tree-q40-pair-package-search.cjs --route-a-index=244 --route-b-index=249 --tree-node-budget=30000 --pair-budget=20000
node gra/tools/river-tree-q40-pair-package-search.cjs --route-a-index=191 --route-b-index=204 --tree-node-budget=30000 --pair-budget=20000
```

Inputs: `/dev/shm/q40-map-snapshot.json` and `/dev/shm/q40-m83-routes.json`. The script is test-only and leaves production behavior untouched.

**BLOCKER:** no full pair reached gap ≤7 with the required hierarchy and node degree ≤4.
**LOCAL COMMIT:** saved with solver and report; no push.
