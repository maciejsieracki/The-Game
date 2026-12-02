# Independent evaluation — Q40 M83 diversified package search

Date: 2026-12-02

## Remote target

`git ls-remote https://github.com/maciejsieracki/The-Game.git refs/heads/codex/q40-c-small-streams refs/heads/RIVVAR-wip/hybrid-q40 refs/heads/codex/rivvar-origin-main` resolves the requested branch to `b3f909352af666e673924fe8825b8aa2900a6997`. The other refs are `098484ff3d4014e467bc88eee9a0b501d480487a` and `95b4170848efee8512aa3684edadbb4b8dbfe8ac`. The evaluator clone at `/dev/shm/The-Game-q40` is at the requested SHA. `/workspace/The-Game` is a different working checkout and its `origin` is local; it was not treated as the GitHub target.

## Verdict

**BLOCK for a complete two-tree witness, global infeasibility, or integration.** Report 26 is a useful, bounded diagnostic advance. It preserves the approved land mask, 1:4:16 hierarchy, standalone exception only for masses 8–56, and maximum coastal mouth gap 7. It changes no production generator behavior. Its negative results apply only to the route pairs and package plans actually resolved.

The initial M83 route index contains all 13,753 legal main routes. The solo screen fully classified those routes: 11,928 had at least one four-package tree under the relaxed package model and 1,825 did not, with no solo-screen unknowns. This is a valid pruning result for that M83 fixture/model; solo feasibility is not pair feasibility.

The shuffled directional scan examined 66,752 pairs / 133,504 orders and stopped on its 100-second/time-or-RSS bound. It found 87 first-tree-screen candidates across 15 outlet pairs, but 111 order checks remained unknown (72 during package generation). This is only a small fraction of the previously reported 18.86 million spatially qualified pairs; most of that subset remains unsearched. The 25 route-pair set for coupled package checks is a sample, not the full 87 candidates or all variants for those 15 outlet pairs.

For those coupled checks, 15 representative route pairs were run in both orders with closed bounds: no pair plan across 85,928 completed first trees. The expanded set of 25 route pairs had four of 50 orders hit its node budget; no plan was found in the other resolved orders, across 192,553 completed first trees. The budget-hit orders are unknown, not rejections. Neither set tests all route variants within the outlet-pair classes. These results establish neither a feasible pair nor a proof that none exists.

## MRV assessment

The new `--mrv` mode chooses the remaining package group with the fewest live bitset options after a compatible set of four anchor groups has already been selected. That is a sound local branching heuristic and can prune a fixed anchor-set CSP earlier. The recorded smoke (one route, 386 total nodes) establishes that it runs, but it does not demonstrate a speedup: there is no matched default-vs-MRV benchmark or expansion/time comparison. It was not used for the shuffled directional screen or the full pair-plan runs. In particular, it does not yet order route pairs, choose anchors jointly across both trees, or solve the full route/package CSP. The report therefore provides no evidence yet that MRV makes the complete approved A+B search tractable.

## Qualified next search

A further isolated M83 search is justified as bounded exploration, not as evidence of infeasibility. Useful concrete partitions are:

1. Resume/partition the remaining spatially qualified route pairs by outlet-pair class and route length; require exact gap ≤7 and disjoint mains, and retain both orders. The 15 outlet-pair classes found so far need all viable route variants, not one representative plus selected short/long variants.
2. Resolve or separately rerun the 111 unknown directional orders, especially the 72 whose package generation was interrupted. Report each partition's route-pair coverage, unknowns, and bounds so a stop is not conflated with a negative result.
3. For survivors, benchmark matched fixed-anchor package CSP with and without MRV; then apply MRV to joint two-tree assignments with pair-level forward checks. Preserve bitset disjointness and the gap-7 / 1:4:16 rules. A completed witness must still pass unchanged production edge, topology, transit, and outlet validators.

Before integration, the work still needs a complete witness and unchanged validation on the relevant masks. M145, M265, the mass boundary 57–59, full map-generation sampling, and performance/playability gates remain untested here. Do not interpret finite sampling, a time cap, or MRV smoke as a proof.

## Checks

- `git ls-remote` verified the exact requested GitHub branch SHA.
- `node --check gra/tools/river-tree-q40-full-package-screen.cjs`: passed.
- `git diff --check HEAD^ HEAD`: passed.
- No WIP files were changed; no push, merge, or integration was performed.
