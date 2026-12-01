# Operator checkpoint — 2026-12-01

## Strict per-parent hierarchy

Ran `node tools/river-tree-proportion-test.cjs --quick` after strengthening it to count children for each path parent. It completed **37 pass / 0 fail**: five 84×60 continents seeds (1, 7, 42, 99, 2026), 84×60 Pangea seed 7, plus the red mutation with tree mode off. Every retained main had at least four medium children; every retained medium had at least four tributaries; all branch roots touched a parent path; no `short` paths; path adjacency held.

| Map | Main / medium / tributary | Test elapsed (ms) |
|---|---:|---:|
| Continents s1 | 2 / 9 / 47 | 9,729 |
| Continents s7 | 2 / 10 / 43 | 11,553 |
| Continents s42 | 1 / 5 / 28 | 9,858 |
| Continents s99 | 2 / 8 / 36 | 10,068 |
| Continents s2026 | 1 / 4 / 18 | 10,629 |
| Pangea s7 | 6 / 26 / 178 | 18,653 |

The table reports the tuned builder (12 branch trials × 6 tree-build attempts). Durations include full `generateMap` and were not run as an exclusive benchmark. An exploratory configuration at 24 × 12 took 13–76 seconds per map; it was reduced before the recorded matrix. The tuned run is faster, but its map counts are sparse on continents. These are not accepted timing evidence; the owner-defined representative timing pass remains pending an exclusive slot.

## Coverage and mouth checks

Ran `node tools/river-mouth-gap-enforce-test.cjs` with the tuned 12 × 6 builder. It completed **2 pass / 2 fail** on two 168×120 maps. Both maps pass the long water-tail check; both fail the existing unchanged mouth-gap gate:

| Map | Bad land masses | Worst mouth gap | Limit | `generateMap` total |
|---|---:|---:|---:|---:|
| Continents s42 | 20 | 112 | 7 | 147,645 ms |
| Pangea s7 | 1 | 28 | 7 | 82,257 ms |

The 147,645 ms continents run spent 50,560 ms in `riversMain` and 87,952 ms in `riversFill`; Pangea spent 60,908 ms and 8,440 ms respectively. These are harness telemetry, not exclusive timing results. No thresholds were changed. Final tree enforcement removes the unparented paths produced by generic coverage/mouth top-ups, so strict hierarchy and dense mouth spacing do not currently coexist.

`river-density-test.cjs` completed **2 pass / 0 fail** on 168×120 continents seed 4242: 287 paths, 1,711 river-marked hexes, above the existing 120-path / 600-hex thresholds. Its `generateMap` telemetry was 123,124 ms (riversMain 33,944 ms; riversFill 79,594 ms); this is not exclusive performance evidence. High/low river tiers, other large-map seeds, and visual review remain outstanding.

`tsc --noEmit -p tsconfig.json` passes.

## Result

The strict parent contract is implementable on the sampled 84×60 maps, but surviving path counts are sparse and map-generation duration is high. The current WIP does not yet demonstrate simultaneous acceptance of 1:4:16, coverage, mouth spacing, and performance. No deployment or integration was performed.
