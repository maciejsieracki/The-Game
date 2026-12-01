# RIVVAR — independent evaluator note (2026-12-01)

**Role and boundary:** independent review of the committed serial timing evidence and correctness claims for Q40. This note records evidence and tradeoffs only. It makes no product choice, acceptance, integration, or deploy decision for the owner. No new timing or map-generation run was performed in this review; the workspace owner reported that SAVEMAT work had resumed, so the exclusive performance slot was unavailable.

## Evidence reviewed

- Timing report: [`RIVVAR-serial-timing-2026-12-01.md`](RIVVAR-serial-timing-2026-12-01.md).
- Raw timing log: [`evidence/RIVVAR-serial-timings-2026-12-01.txt`](evidence/RIVVAR-serial-timings-2026-12-01.txt).
- Correctness checkpoint: [`RIVVAR-2026-11-30.md`](RIVVAR-2026-11-30.md).
- Candidate source and tree contract test at RIVERTREE2 `9d24304172fda3450910fe6550bc5a48343d8d2f`; RIVERS3B source at `74b0ceaa913cbcda49957d90bec3edbe13db6666`; baseline snapshot `2f2b1a52bca38e976260a27bb4c1d537e4972097`.

## Serial timing audit

The raw file contains 12 start/end blocks. Their timestamps are ordered, with each next start at or after the previous end. Pass one is baseline → RIVERTREE2 → RIVERS3B for continents s42 and Pangea s7; pass two reverses candidate order. Each of the three snapshots has two samples per map. The logged commit SHAs match the report. This supports serial, non-overlapping runs as recorded. The raw log itself cannot independently establish that no unrelated CPU workload was active; exclusivity and no-browser-process status are stated in the method report, not captured as process telemetry in the raw file.

Recalculation from the displayed whole-millisecond sample values agrees with the reported results to the shown precision:

| Map | Snapshot | Samples (ms) | Two-sample mean (ms) | Relative to baseline |
|---|---|---:|---:|---:|
| Continents s42 | Baseline | 61,360; 38,128 | 49,744 | — |
| Continents s42 | RIVERTREE2 | 9,576; 6,371 | 7,973.5 | −84.0% |
| Continents s42 | RIVERS3B | 37,685; 47,377 | 42,531 | −14.5% |
| Pangea s7 | Baseline | 14,571; 13,418 | 13,994.5 | — |
| Pangea s7 | RIVERTREE2 | 18,298; 14,581 | 16,439.5 | +17.5% |
| Pangea s7 | RIVERS3B | 13,514; 14,086 | 13,800 | −1.4% |

The report rounds to seconds at two decimals. Since two samples have a mean as their median, the numbers are internally consistent; exact half-millisecond rounding explains values such as 13.99 s. The major qualification remains the sample size and variability: continents spans 38.13–61.36 s for baseline and 37.69–47.38 s for RIVERS3B; tree-mode Pangea is slower in both samples. These are whole-map results from divergent snapshots, so they do not isolate the river algorithm's causal cost. They cover only two 84×60 maps at medium river density.

## Correctness and contract audit

The reported path-kind counts can be checked against each timing log's generated JSON and are consistent with the correctness checkpoint for the same map/snapshot pairs. The checkpoint also reports adjacency, grid coverage, coastline mouth gaps, and river-land share from its earlier map-generation checks. I did not regenerate those map summaries here, so those metrics remain evidence reported by the checkpoint rather than fresh reproduction in this review.

Code inspection confirms an important limitation in `river-tree-proportion-test.cjs`: it checks aggregate `medium >= 4 × main` and `tributary >= 4 × medium` totals, plus that each child root touches some parent-kind path. It does not count children per individual parent. Its test therefore cannot establish the contract “at least four mediums for every main and at least four tributaries for every medium.” The checkpoint's coordinate-based parent inference for the two sampled tree maps reports tributary counts of 1–8 per medium, so some parents miss that stricter rule. The map result stores kinds and coordinates, but no explicit parent IDs; coordinate root matching remains an inference.

The report's correctness evidence is narrow: two maps, one size and one density tier. The snapshot comparisons include substantial unrelated drift from baseline, so they should not be read as a clean causal patch comparison. Existing documented coverage/mouth guards remain failing for tree mode, and the RIVMOUTH+tree combination has not been measured. RIVERS3B's sampled mouth/coverage improvements come with 0 tributaries on both rows, so it does not provide the requested 1:4:16 tree.

## Q40 options represented by the evidence

| Option | What the sampled evidence supports | Unresolved cost or acceptance question |
|---|---|---|
| Keep current baseline | Reference behavior: continents coverage 1.000; Pangea coverage .772; sampled river path counts are moderate. | Baseline still has the documented 17-hex continents mouth gap and sparse Pangea coverage. It does not implement the requested tree ratio. |
| Prefer RIVERTREE2 | Much faster on continents in these two timing samples; Pangea has more river coverage and a higher river-hex share. | Pangea is +17.5% slower by two-sample mean; continents coverage falls to .636 with a 47-hex worst gap. Strict tributary-per-parent ratio is unmet in the sampled maps, and the coverage/mouth guards are still red. |
| Prefer RIVERS3B | Sampled coverage/mouth spacing is near or better than baseline; timing is near baseline on Pangea and faster on continents in this run. | Main count rises to 102 on continents while no tributaries appear on either sampled map; tree ratio is unmet. Continents samples vary by about 10 seconds, and these snapshot-level timings are not clean attribution. |
| Defer a choice pending a constrained hybrid/evidence pass | Preserves the ability to define acceptance gates before choosing among competing behaviors. A future evaluation could measure a combined mouth/tree candidate and assert per-parent ratios directly. | Requires more work across sizes, seeds, density tiers, visual review, downstream random-pin effects, and repeated exclusive timings. No such hybrid result exists yet. |

No option is evidenced as satisfying all three dimensions at once: strict tree structure, sampled map coverage/mouth quality, and acceptable performance across representative maps. Selection depends on which owner-defined acceptance gates take priority. This evaluator note does not select an option.
