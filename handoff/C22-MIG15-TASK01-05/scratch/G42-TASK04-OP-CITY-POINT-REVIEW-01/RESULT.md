# RESULT — C22/MIG15/TASK04/G42/OP/CITY-POINT-REVIEW/01

**Verdict: OFFLINE HOST PATH READY; product/runtime not qualified.** The package verifies the requested `scratch/host-8811-a.json` evidence against SHA-256 `4a5010...`, confirming public city count 0, turn 1 before and after the read, return to map, and no prior map click. It also verifies `scratch/host-8595-a/result.json` against its exact SHA and checks that this diagnostic-only, no-click result pins the protected G40 point driver used here.

The explicit host path attaches to one exact already-open page, saves a PNG, and binds it to a unique attempt ID and selected `(x,y)` point. It waits for bounded human input on that same page while checking PNG bytes, URL, and top-frame navigation state. Missing or mismatched input, timeout, PNG/page change, or failed canvas hit test blocks with zero map clicks. After matching human input, it checks the map again, performs at most one map-point click, then uses the pinned G41 public city-list UI probe to reread the visible empty state/row count and return to the map. The G41 probe's toolbar open/close is read-only UI navigation; it does not target the map. No map click is retried.

No Chrome/host command ran. No approval was issued, generated, entered, or logged. STOP remains in force, P8 remains HOLD, and runtime is not qualified.

## Offline verification

- `node --check scratch/G42-TASK04-OP-CITY-POINT-REVIEW-01/point-review.cjs` — PASS.
- `node --check scratch/G42-TASK04-OP-CITY-POINT-REVIEW-01/point-review.test.cjs` — PASS.
- `node scratch/G42-TASK04-OP-CITY-POINT-REVIEW-01/point-review.test.cjs` — `PASS_OFFLINE_NEGATIVE`: mismatched input, changed PNG, navigation, and bounded timeout all abort with zero clicks. It also checks the 8811 baseline, 8595 diagnostic, G40 driver pin, and G41 public city-list step pin.
- Offline checks did not attach to a browser, launch Chrome, run game UI, or issue approval.

## Exact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `point-review.cjs` | 14,560 | `be6bc4f692652cbfc1314a1172bda7a52ea7e1a54e71e4945c82e07a0e5b0851` |
| `point-review.test.cjs` | 3,643 | `3bc2ffc9e2d0377514cfab2f3b15f6aca8b8d85113917d5785d6af5c56cd6cc1` |
| `README.md` | 3,656 | `d03121554809dd8165dfb6b0da0e8baec223939e393e38a324686241d2c4e77c` |
| upstream `scratch/host-8811-a.json` | 4,658 | `4a5010bfd86323b020df308722d6fa2c65489aa3d2d4dc31b7828beb2b31d7fa` |
| upstream `scratch/host-8595-a/result.json` | 17,115 | `6d3c2a1b243fd463d81e614bc23fc3b83404d49a16ecfd4cff8fe2c4dbffbb86` |
| upstream G40 `founding-click-driver.cjs` | 8,864 | `d5c67946f36f6696fca51ad850f2946b9b85570e740843935c994c6dd67d0f86` |
| upstream G41 `city-count-ui.cjs` | 4,815 | `9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4` |

`RESULT.md` is excluded from its own pin table.
