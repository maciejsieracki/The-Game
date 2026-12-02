# Independent evaluation — Q40 geometry B

**Verdict: BLOCK; not ready for integration.**

- Evaluated candidate: `f6bf1ddd12d445b314b56943a330adad8a7064ac` (`codex/q40-c-small-streams`).
- Operator report: `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-HYBRID-Q40/15-operator-q40b-report.md`.
- Decision read: `2ad64e9f08c8e115014d2ea28aad91470b6653de`, ECHO Q40 geometry B in `dyspozycje/autobot/KOLEJKA-PRZEJECIA-20261130.md`.
- Evaluated read-only; no worktree edits, no push/deploy, and no long gate reruns.

## Decision and gates

Decision B calls for adapting path lengths and spacing at all levels to final land geometry and planning coverage jointly. It retains the land mask, full per-parent 1:4:16 for masses >=57, standalone streams only for 8–56, and maximum coastal mouth gap 7. It authorizes another isolated implementation/evaluation only; integration remains gated on independent evaluation, FC, and verified ROBOCZA.

## Evidence and limits

The operator reports TSC PASS and `river-tree-proportion-test.cjs --quick` 68/68 PASS. The unchanged large mouth gate is still red: Continents s42 has 11 failing masses, worst gap 112; Pangea s7 has one failing mass, gap 22. Those outcomes are not evidence that B passes.

The compact calibration is useful negative evidence for the tried route/parameter classes: no completed tree on M83/M145/M265. The M83 route search exhaustively found no legal main >=25 under the existing route rules (longest 19), but B explicitly changes geometry calibration, so that proves only the old minimum-length class infeasible. B's compact trials used a fixed main route (or bounded collected route subsets) and then searched branches; even the M265 all-mouth test used bounded expansion caps and did not enumerate all interior routes or joint multi-tree layouts. The report itself correctly labels these as non-proof. Therefore the runs do **not** establish that a shared/joint solver is necessary, nor do they establish that no compact full tree exists. They do justify testing joint search next because the decision requires joint coverage planning and the current bounded route-first approach found no solution.

The diff is diagnostic-only: compact parameters enter through an explicit test override; production defaults remain unchanged. The large gate only adds `--pangea-only` selection, leaving its default cases and thresholds intact. I found no silent change to 1:4:16, the 8–56 exception, or gap 7.

## Concrete next experiment

On the retained M83, M145, and M265 snapshots, run a deterministic, bounded joint-search prototype that chooses **all** main paths, their four medium children, and each medium's four tributaries in one backtracking plan. Enumerate legal main routes rather than fixing one route or collecting only a subset; branch and route choices must satisfy adjacency, no shared river edges/loops, and per-parent counts. Score the completed set by the unchanged exact mouth-gap function (<=7) and report whether search was exhaustive or hit its node budget. First use the M83 fixture as a small proof-of-concept; if a solution appears, replay it through unchanged production validators, then run unchanged large gates. Record nodes, candidate counts, and bound exits so a failure distinguishes geometric infeasibility from search-budget exhaustion. Do not label solver necessity unless a complete search over the explicitly stated route/branch graph proves infeasibility, or a passing joint solver demonstrates the value of the approach.

**Blockers:** no compact class passed a complete-tree fixture; large mouth gate remains red; no proof of infeasibility for B's search space; FC and verified ROBOCZA are pending. No timing/visual acceptance evidence exists for a passing candidate.
