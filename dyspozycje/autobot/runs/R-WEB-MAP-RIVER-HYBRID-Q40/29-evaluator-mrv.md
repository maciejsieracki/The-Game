# Independent evaluator — Q40 after report 28

Date: 2026-12-02

## Remote target

GitHub `maciejsieracki/The-Game`, branch `codex/q40-c-small-streams`: `30ec1f043af8847c84b6405c288e2ae0994d1351` (verified by `git ls-remote`). GitHub `main`: `a063997827f7bed2082529a408fa369f571c8442`. Evaluated report 28 at the requested commit.

## Verdict

**BLOCK for a complete witness, global infeasibility, or integration.** Report 28 is a useful matched negative result for MRV on two sampled M83 route pairs. On both, MRV was slower; it hit its 30,000-node cap in three of four order checks, while the ordered solver closed all four. This rejects the claim that this bounded, per-tree MRV mode improved these sampled fixed-pair package searches. It does not show that the full approved A+B search is infeasible.

**A distinct, qualified diagnostic remains; owner decision is not required before it.** Run one bounded joint-CSP experiment that branches across both trees' unresolved route/package choices, with pair-level forward checks and MRV over the live joint domains. The current `--mrv` selects a package group only after a route pair and compatible four-anchor set are fixed, then solves each tree in sequence with the other tree's main/halo blocked. It does not choose route pairs or coordinate anchor decisions jointly. Thus the proposed experiment changes the search level and directly addresses cross-tree constraint propagation; it is not another benchmark of the same four fixed pairs. This is also the qualitatively distinct next search already identified in evaluator report 27.

Keep it diagnostic and isolated to M83; retain the approved land mask, 1:4:16 hierarchy, standalone exception only for masses 8–56, gap ≤7, disjoint mains, and both route orders. Report resolved/unknown pairs and node/time bounds. Do not infer infeasibility from budget stops or from a sample. If that joint search is not tractable or produces no witness in the bounded partitions, stop and request an owner decision on further search budget/scope; do not silently loosen A+B.

## Blockers / limitations

- Four fixed-pair order checks are a small sample, not the 87 diversified candidates, all variants in the 15 outlet classes, or all spatially eligible route pairs.
- Three MRV runs hit the node bound; they are unknown, not negative proofs.
- No complete two-tree witness exists, so production edge/topology/transit validators were not applicable.
- M145/M265, boundary masses 57–59, full map-generation sampling, and performance/playability gates remain untested.

## Checks

- `git ls-remote https://github.com/maciejsieracki/The-Game.git refs/heads/codex/q40-c-small-streams refs/heads/main` — requested SHA verified.
- `node --check gra/tools/river-tree-q40-pair-package-search.cjs` — PASS (syntax only; benchmark not repeated).
- `git diff --check 30ec1f043af8847c84b6405c288e2ae0994d1351^ 30ec1f043af8847c84b6405c288e2ae0994d1351` — PASS.
- No WIP files changed; no benchmark repeated; no push, merge, or integration.
