# R-WEB-MAP-RIVER-HYBRID-Q40 — decision and acceptance record

## Owner decision (Q40)

**Decision:** implement and evaluate a hybrid of solution 2 (RIVERTREE2) and solution 3 (RIVERS3B): retain a 1:4:16 main/medium/tributary hierarchy while adding the denser main-river mouths and map coverage behavior represented by RIVERS3B.

This is authorization for an isolated WIP implementation and evaluation. It is **not** authorization to integrate or deploy. Integration/deployment is gated on all of the following: an independent evaluator's review, Final Control (FC), and a verified ROBOCZA record. The owner decision is explicit; acceptance of the implementation remains pending those gates.

## Evidence considered

- RIVVAR correctness checkpoint `fda2f6ec4` (`dyspozycje/analizy/RIVVAR-2026-11-30.md`).
- RIVVAR exclusive serial timing report `38ee463dc` (`dyspozycje/analizy/RIVVAR-serial-timing-2026-12-01.md`) and its recorded raw log.
- RIVVAR independent evaluator note `95b417084` (`dyspozycje/analizy/RIVVAR-independent-evaluator-2026-12-01.md`).
- Candidate sources: RIVERTREE2 `9d24304172fda3450910fe6550bc5a48343d8d2f`; RIVERS3B `74b0ceaa913cbcda49957d90bec3edbe13db6666`; RIVMOUTH `bde050bcfbfd6a52b7f1a9878bd94a814b2e11e8`.

The evidence shows that neither candidate alone meets the combined requirement. RIVERTREE2 misses strict tributary-per-medium counts on sampled maps and has large coverage/mouth gaps; RIVERS3B has better sampled coverage/mouth spacing but generates no tributaries in the two sampled rows. Timing evidence is only two maps, one size and medium density, with substantial run-to-run variability and snapshot drift. No hybrid result is implied by those reports.

## Required checks for this WIP

- Assert at least four medium children for **each** main and at least four tributary children for **each** medium; aggregate totals or inferred loose ancestry do not pass.
- Preserve/check river grid coverage and coastline mouth spacing against the agreed existing operator guards; report pre-existing failures separately and do not weaken thresholds to make the candidate green.
- Measure the hybrid on representative map types, sizes, seeds, and density tiers, including exclusive repeated timings after the shared performance slot is released. Report the measured costs and uncertainty without claiming causal attribution beyond the controlled comparisons.
- Record any genuine capacity conflicts (for example, parent ratio versus spacing, mouths, or performance) as failures/tradeoffs. Do not silently relax ratios, spacing, coverage, mouth limits, or timing gates.
- Keep this branch isolated. No merge, cherry-pick to main, integration, or deployment before independent evaluator, FC, and verified ROBOCZA.

## Base

Implementation starts from latest fetched `origin/main` `380e9de7fd90b08b5da1567a97d28d935e5765d0`, which is newer than the baseline snapshot in the RIVVAR reports. Candidate source snapshots are historical and diverged; their differences must be adapted deliberately rather than wholesale cherry-picked.
