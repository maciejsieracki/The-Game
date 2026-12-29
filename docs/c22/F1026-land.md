# F1026 generator land ratio check

## Scope

This work covers generator land percentage only. Civilization count belongs to a separate operator. The product source was inspected and measured at commit `930b5478dc595ad7ca488f4a5b5d06913d061b51`.

The archived land80 identity vector was introduced in commit `8f52782089e046d58aca5fd1a542fd22f2d849f5` for a small-map Pangea configuration. This check does not replay that historical case, make a B8 replay claim, or compare generator speed across versions.

## Direct 80% measurement

One current-source run used:

- World type: continents (`kontynenty`)
- Size: standard, 168 × 120
- Seed: 99026
- Requested and resolved land fraction: 0.80
- Resource, river, desert, forest, and relief density: medium

The generated map had 20,160 hexes: 16,111 land and 4,049 sea. The actual land fraction was 79.9156746%, 0.0843254 percentage points below the target. This falls within the existing ratio-test tolerance of ±4 percentage points. The run measured 369.18 seconds total. The instrumented phase labels reported 119.663 seconds in `riversMain` and 243.661 seconds in `riversFill`. The `riversFill` timer also includes relief, coverage, and cleanup work, so it is not a pure river-only duration. These are measurements from this run only, not a performance comparison.

## Coverage and limits

The direct run exercises the generator API, not the settings UI. It establishes the 80% target for this one seed, map type, size, and density configuration. It does not establish results for other seeds, map types, sizes, density settings, or civilization counts. It does not test graphics or browser rendering.

The existing `land-sea-ratio-test.cjs` also checks default land fractions and includes separate Super Huge cases at 70% and 50%; it does not exercise 80% at Super Huge. Three default-map timing lines were observed, followed by the first Super Huge case (70%) starting. That case remained CPU-bound at stop; there is no completion marker for 70% and no evidence the suite advanced to the 50% case. I stopped only the Node process started for that run after 40 minutes 12 seconds of process CPU time and 45 minutes 56 seconds elapsed. It emitted no final assertion summary, so the suite result is incomplete and inconclusive. The partial suite output is not a full captured stream. No complete-suite verdict is claimed.
