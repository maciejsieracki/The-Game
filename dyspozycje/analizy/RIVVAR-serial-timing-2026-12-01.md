# RIVVAR — exclusive serial timing (2026-12-01)

This supplements [the correctness checkpoint](RIVVAR-2026-11-30.md). Timings were run after the exclusive slot was available and were not interleaved with browser work.

## Method

- Exact snapshots: baseline `2f2b1a52bca38e976260a27bb4c1d537e4972097` (the `origin/main` snapshot recorded in the checkpoint), RIVERTREE2 `9d24304172fda3450910fe6550bc5a48343d8d2f`, and RIVERS3B `74b0ceaa913cbcda49957d90bec3edbe13db6666`.
- Each timing used a fresh Node process and one `generateMap(84, 60, seed, type, options)` call, measuring only that call with `performance.now()`. All density tiers were `medium`, and the menu label was `Standardowy`.
- The two fixed cases match the checkpoint: continents seed 42 and Pangea seed 7. Two samples per snapshot and map were run serially. Pass one used baseline → tree → RIVERS3B; pass two reversed the order. The exact timestamps, output counts, and timings are in [the raw log](evidence/RIVVAR-serial-timings-2026-12-01.txt).
- The same lightweight esbuild harness and shared installed esbuild package were used for every snapshot. No browser processes were active. A sparse temporary worktree held only `gra/src` and `gra/data` to keep disk use down; it was removed after timing.

## Results

Numbers are milliseconds from `generateMap`; medians use the two samples. Percent change is against the median of the baseline snapshot for that map.

| Map | Snapshot | Samples (s) | Median (s) | vs baseline | River paths: main / medium / tributary |
|---|---|---:|---:|---:|---:|
| Continents s42 | Baseline | 61.36, 38.13 | 49.74 | — | 45 / 16 / 12 |
| Continents s42 | RIVERTREE2 | 9.58, 6.37 | 7.97 | −84.0% | 4 / 16 / 70 |
| Continents s42 | RIVERS3B | 37.69, 47.38 | 42.53 | −14.5% | 102 / 13 / 0 |
| Pangea s7 | Baseline | 14.57, 13.42 | 13.99 | — | 23 / 11 / 0 |
| Pangea s7 | RIVERTREE2 | 18.30, 14.58 | 16.44 | +17.5% | 7 / 40 / 217 |
| Pangea s7 | RIVERS3B | 13.51, 14.09 | 13.80 | −1.4% | 21 / 14 / 0 |

## Reading the result

RIVERTREE2 is clearly faster on the sampled continents case, while its Pangea median is 17.5% slower; one of its two Pangea samples is 31% slower than the baseline median. This small sample does not settle the existing Pangea performance concern. RIVERS3B is close to baseline on Pangea and somewhat faster on continents in this run, but its paired samples vary by roughly 10 seconds on continents.

The large timing swings between repeats, especially for continents, limit confidence in fine differences. These are two fixed seeds at one size and one density tier. Path counts differ substantially between snapshots, so the times describe each whole snapshot's result, not an isolated algorithm change. The candidate snapshots also diverge from the baseline; this is not a controlled patch attribution.

These timings do not resolve the tradeoffs in the correctness checkpoint: RIVERTREE2's sampled sparse coverage and large mouth gaps, and RIVERS3B's missing tributaries. No product choice or integration is implied.
