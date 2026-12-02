# Q40 M83 — matched MRV comparison in coupled package search

**STATUS: bounded diagnostic; BLOCK for witness, global infeasibility, or integration.**
**BASE:** `977cd3d0f5d63b6ec834730fd6a1bd8317c96be1`; isolated branch `codex/q40-c-small-streams`.
**REMOTE CHECK:** `https://github.com/maciejsieracki/The-Game.git`; `git ls-remote` reports Q40 branch at `977cd3d...` and `main` at `a063997827f7bed2082529a408fa369f571c8442`.

## Change

Added opt-in `--mrv` to `river-tree-q40-pair-package-search.cjs`. For each tree, it chooses the remaining anchor group with the fewest live non-overlapping package masks. Since a group is optional, it branches on each package and on skipping the group; this preserves the four-group combination space. State memoization removes equivalent selection orders. The ordinary ordered solver remains the default. MRV is used for both trees in the shared two-tree search; the second tree still receives the first tree's one-cell halo and both main paths as blocked cells.

## Matched M83 sample

Both solvers used the same route index and exact ordered route pairs from the diversified candidate set, same `--tree-node-budget=30000`, `--pair-budget=5000`, snapshot, package generation, and both route orders. Runs were sequential with `--max-old-space-size=300`. Both pairs had symmetric exact mouth gap 7.

| Route indices / mouths | Solver | elapsed | exit RSS | Total search nodes AB / BA | Bound status |
|---|---|---:|---:|---:|---|
| 11100 + 95; 25,67 / 32,66 | ordered | 2.42 s | 117 MB | 20,545 / 1,730 | both closed |
| same | MRV | 4.79 s | 121 MB | 30,000 / 2,895 | AB hit node bound |
| 3881 + 265; 32,66 / 25,68 | ordered | 1.93 s | 106 MB | 11,872 / 6,531 | both closed |
| same | MRV | 4.37 s | 118 MB | 30,000 / 30,000 | both hit node bound |

No complete two-tree plan was found. The two ordered runs closed their bounded route-specific searches; this does not generalize beyond these exact pairs. MRV reached its node budget in three of four route-order checks and was slower in both matched cases. It does not show a speedup for this coupled CSP. Exit RSS stayed below 121 MB; Node heap was capped at 300 MB. Timings are single diagnostic runs, not performance conclusions.

## Scope and gate status

The pair indices come from the report-26 shuffled diversified candidate list. They cover one alternate route variant in an existing outlet class and a second outlet class. This is a small new exact-pair sample, not the remaining 87 directional candidates, all variants in the 15 outlet classes, or the 18.86 million spatially eligible route pairs. M83 only. The 1:4:16 hierarchy, standalone-route exception for masses 8–56, gap 7, and land mask were unchanged. No witness was found, so production edge/topology/transit validators were not applicable and were not run. No production source changed; no push, merge, or deploy.

## Checks / reproduction

- `node --check gra/tools/river-tree-q40-pair-package-search.cjs` — PASS.
- `git diff --check` — PASS.
- Four matched bounded runs above exited 0; raw JSON/logs are session-local under `/dev/shm/q40-pair{2,3}-{ordered,mrv}-final.*`.

Example command (repeat with `--mrv` for the matched solver):

```sh
timeout 70s node --max-old-space-size=300 gra/tools/river-tree-q40-pair-package-search.cjs \
  --routes=/dev/shm/q40-m83-all-routes-shuf1.json \
  --candidates=/dev/shm/q40-match-pair2.json \
  --tree-node-budget=30000 --pair-budget=5000
```
