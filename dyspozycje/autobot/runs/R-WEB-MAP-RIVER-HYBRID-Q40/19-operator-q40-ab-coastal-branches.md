# Q40 A/B: coastal branch cells and junction placement

**STATUS: BLOCK**
**BASE:** `6a62a62b54d53fa913521908a9c3e055865bf4b1`
**GOAL:** retain final land mask, per-parent `1:4:16` for masses ≥57, standalone streams only on masses 8–56, and the unchanged coastal mouth gap ≤7. No production defaults or map generation behavior changed.

## Decision and variants

Variant A uses the compact report-18 geometry unchanged: medium net 3, tributary net 1, anchor sea distance ≥1, medium anchor gaps 2/0, tributary gaps 1/0, and branch cells at sea distance ≥1. Relative to model 17, only branch-cell coastal access changes. Ratio and exact original mouth scorer remain in force.

Variant B changes a node rule, not branch lengths. The measured B run raises the test-only junction edge cap from 4 to 5, leaving A's other controls in place. A separate spacing probe changed medium anchor gaps from 2/0 to 1/0; that probe is recorded as rejected because it produced no complete tree. All controls are test-only and defaults stay unchanged.

## M83 results

Snapshot: Continents 168×120, seed 42, final mask, 83 land hexes, 34 coastal hexes, exact gate threshold 7.

| Variant | Search bounds | Complete trees | Exact result |
|---|---|---:|---|
| A, all ranked routes | 492 route variants; 206 tree attempts; 50,000/50,000 branch expansions; 172 per-route caps | 2 candidates, both at mouth `32,68` | Best gap 12; no distinct-mouth pair; fail |
| A, one best route per mouth | 26 mouths; 52 attempts; 10,748 expansions; 33 per-route caps | 1 | Mouth `28,63`, main length 15, 43 occupied cells; gap 13; fail |
| B, medium anchor gaps 1/0 | 26 mouths; 52 attempts; 10,978 expansions; 36 per-route caps | 0 | No complete tree; fail |
| B, junction edge cap 5 | 26 mouths; 52 attempts; 10,240 expansions; 25 per-route caps | 8 | Best single tree: gap 12, mouth `27,63`, main length 16, 44 occupied cells; no compatible pair; fail |

A's first run exhausted its global branch-expansion budget. The diversified A/B runs did not exhaust their global budgets but hit local per-route caps; they are bounded negative results, not proofs of infeasibility. The packer uses occupied-cell and one-cell halo bitsets, rejects repeated mouths and cross-tree adjacency, then calls the unchanged exact scorer for each compatible plan. No compatible two-tree B plan existed among the eight completed candidates.

## M145 and M265 follow-up

The route enumeration and tree backtracking were bounded; neither class found a complete tree. These are diagnostics, not impossibility proofs.

| Mass | Variant | Route candidates retained | Tree attempts / expansions | Complete trees | Best single-main gap |
|---:|---|---:|---:|---:|---:|
| 145 | A, junction cap 4 | 26 | 26 / 2,881 of 12,000 | 0 | 19 |
| 145 | B, junction cap 5 | 42 | 42 / 5,163 of 20,000 | 0 | 19 |
| 265 | A, junction cap 4 | 20 | 20 / 2,194 of 12,000 | 0 | 38 |
| 265 | B, junction cap 5 | 30 | 30 / 3,655 of 20,000 | 0 | 38 |

For these runs, route enumeration stopped at 1,000 or 2,000 legal routes and hit local per-mouth bounds. Best main-only gaps are above the unchanged threshold 7; no complete plan was available for a full exact gate check.

## Checks and blockers

- `npx tsc --noEmit`: PASS after the test-only junction control was added.
- `git diff --check`: PASS.
- The 1:4:16 hierarchy is created by the existing complete-subtree builder for each successful tree. The gate was evaluated only with `worstMainRiverCoastMouthGapOnMass`.
- No map-wide Continents/Pangea generation or 57–59 boundary rerun was performed: neither A nor B produced a gap-passing plan to take forward. The prior recorded boundary and map-gate results remain unchanged; this work makes no new claim about them.
- No production generator parameters, exception range, land mask, scorer, or threshold changed. No push, integration, or publication.

## Reproduction

```sh
node gra/tools/river-tree-joint-search.cjs --mass=83 --route-budget=50000 --route-candidates=100000 --tree-budget=100000 --per-main=512 --variants-per-mouth=20 --min-main=3 --max-main=25 --routes-out=/dev/shm/q40-m83-routes.json
node gra/tools/river-tree-q40-tree-pack-search.cjs --mass=83 --routes=/dev/shm/q40-m83-routes.json --tree-budget=50000 --per-main=256 --seeds-per-route=2 --max-trees=3 --tree-candidates=100 --medium-min=3 --small-min=1 --branch-sea-min=1
node gra/tools/river-tree-q40-tree-pack-search.cjs --mass=83 --routes=/dev/shm/q40-m83-routes.json --tree-budget=30000 --per-main=256 --seeds-per-route=2 --medium-min=3 --small-min=1 --branch-sea-min=1 --spread-mouths --max-junction-edges=5
```

For M145/M265, rerun `river-tree-joint-search.cjs` with the mass, route, and tree budgets listed in `/dev/shm/q40-m145-{A,B}.json` and `/dev/shm/q40-m265-{A,B}.json`; those machine outputs are retained in `/dev/shm` for this session.

**BLOCKER:** neither A nor the measured node-rule B produced a plan satisfying gap ≤7 on M83; M145/M265 produced no complete tree within the recorded budgets. The tested search space does not establish impossibility.
**LOCAL COMMIT:** recorded with this report and test-only solver controls; no push.
