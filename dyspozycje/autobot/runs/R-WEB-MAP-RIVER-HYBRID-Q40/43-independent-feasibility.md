# Q40=C independent scope review (2026-12-02)

**Reviewed ref:** `codex/q40-c-small-streams`, HEAD `e2814637253f345b29d8eee6ecb2e5443ff5006c` (clean worktree at review time).

## Evidence and gate definition

Read `11-operator-q40c-report.md`, `12-operator-q40c-evaluator-response.md`, `13-operator-q40c-backtracking-prototype.md`, `gra/tools/river-mouth-gap-enforce-test.cjs`, and the coastal-gap functions in `gra/src/map/gen-helpers.ts`.

The unchanged acceptance test checks each final land mass of at least 8 hexes. `worstMainRiverCoastMouthGapOnMass` takes the largest connected component of ocean-facing coastal land hexes, computes coast vertices covered by the final five path hexes of eligible `main` rivers (and, only on masses 8–56, eligible `short` rivers), including coast vertices within axial distance 1, then BFSes on the induced coastal adjacency graph. Every coast vertex must be within graph distance 7 of this covered set. The gate is thus a radius-7 coverage condition, not a literal requirement that consecutive outlet centers be at most 7 apart.

## What the evidence establishes

- Small 84×60 sampled maps, synthetic 7/8/56/57/59/60 boundaries, and the large hierarchy diagnostic pass their recorded per-parent 1:4:16 and short-stream checks. This demonstrates feasibility on those tested masks, not universal feasibility.
- Full acceptance remains red on both large acceptance maps. Q40=C r4 reports Continents seed 42: 11 failing eligible masses, worst gap 112 (largest coast 199); Pangea seed 7: one failing mass, gap 22 (coast 313). The old unchanged test is 2 pass / 2 fail.
- The 12/24×12 randomized tree attempts and the 2,048-extension DFS found zero complete trees for the tested mass-265 mask. On mass 145, exhaustive outlet ranking found just two main routes of length 25 and neither produced a medium; on mass 83, all 59 tested outlets produced raw paths below the unchanged minLen 25.

These are failures of the tested builders/search budgets on specific final masks. They do **not** prove geometric impossibility: the DFS prototype enumerates one route per anchor/side in deterministic order, not all legal branch path geometries. Nor do the 145/83 outlet scans enumerate alternate main path shapes. Do not describe the result as a mathematical impossibility theorem.

## Outlet lower bound

A coast-graph-only count of river mouths cannot be safely inferred from `coast` and `worstGap` alone: one river contributes a set of covered coast vertices from up to five tail hexes, and the gate measures distance to that set. A shortcut such as `ceil(coast/15)` would count idealized point centers on a path/ring and is not justified for this gate's induced hex-coast graph or multi-vertex footprint.

A defensible *relaxed* lower bound can be computed from the actual final coast graph by modeling all feasible tail footprints as candidate sets and solving the radius-7 set-cover problem; relax tree feasibility only in ways that enlarge the candidate set, so the resulting optimum is a lower bound on required actual rivers. The reports do not retain the per-mass coast graph / all-candidate footprint data needed to calculate that value, and I did not regenerate maps. Until that is done, no nontrivial numeric mouth-count lower bound is substantiated. The only unconditional count lower bound from current evidence is 1 for a failing connected coast component, which is not useful for capacity decisions.

## Remaining authorized direction / blockers

Within isolated WIP evaluation (not integration), the viable next experiment is a bounded **complete-tree placement search**: retain multiple main and branch geometries; search/rollback whole 1:4:16 subtrees; place only complete trees; optimize the exact gate's coast coverage over final masks. Keep main minimum length 25, branch lengths/separation, small exception 8–56, eligibility floor 8, and gap 7 unchanged. A useful budget must be explicit, measured, and allowed to return “not found”; a timeout or exhausted bounded search is not an impossibility proof.

The mass-83 case is an upstream blocker: no tested legal main currently exists at minLen 25. Within this scope, only a new main-path geometry search or changes to final map geometry could address it while preserving the gate. If that cannot be solved inside river generation, changing land geometry or minLen/exception/gate scope requires an owner decision. Large-map exclusive repeated performance and representative seed/tier coverage are still pending and should wait until an algorithm passes the unchanged large gate; no integration/deploy is authorized by the Q40 decision.

**Code/checkpoint hashes:** HEAD `e2814637253f345b29d8eee6ecb2e5443ff5006c`; gate script SHA-256 `6054397ae46dfe98fed7c923889ffe242aaa182a25237ae1ec7f7563a714bdaa`; `gen-helpers.ts` SHA-256 `14e728f147da872a78caee3065fbd8f51166fa4550664d6af20122628ae846f5`.
