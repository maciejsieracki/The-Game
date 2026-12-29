# C22/MIG15/TASK04/G40/OP/FOUNDING-CLICK-DRIVER/01

## Result

**BLOCK — live host action not run.** The offline package is ready for host review. Scope prohibited starting or attaching to Chrome/game runtime here, so no successful city founding or live UI increment is claimed.

The driver now has a host-only Playwright path that checks the pinned producer, reads one explicit visible city-count element, requires the zero-city first-placement state, blocks on visible overlays, hit-tests a host-selected map point against the visible canvas, and performs one real Playwright mouse click. It polls the same visible UI for count 1 and passes the observed 0→1 delta through producer seq8432's `validateFounding`. It refuses automatic retry and reports unexpected results as failures.

Offline negative tests passed for: missing count UI; visible overlay; failed canvas hit-test; nonzero baseline; no count increment; and an unexpected increment. The positive mock confirms the exact 0→1 path and producer integration. These tests are mocked adapter checks only.

## Pins

- `founding-click-driver.cjs` — 8,864 bytes — SHA-256 `d5c67946f36f6696fca51ad850f2946b9b85570e740843935c994c6dd67d0f86`
- `offline-test.cjs` — 3,551 bytes — SHA-256 `d762038079e36b5665d7aa6bd7039f6dfacf3a6936b7b81dd4171c03c7ca693f`
- `HOST-INSTRUCTIONS.md` — 2,922 bytes — SHA-256 `3b1c798969dbd51d887d459a0f0720f82f324290e6153fb5dd457f98e8bd0229`
- Producer seq8432 `city-founding-path.cjs` — 2,740 bytes — SHA-256 `2ab2ddd8efe3cb507bc645685ef36f75e3efdec9b9b509e0908e29d7b1f79a23`
- Frozen build `host-task14-cfbe3ae0-02/index.html` — 21,656,369 bytes — SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`
- Host entry `host-8329-a.json` — 2,672 bytes — SHA-256 `7d7aaf0e6309e8b2c647937c4f0debe7bbc5a906532b2d5e0a0ad22af322de25`
- Frozen source reference carried by the producer report: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. Local object lookup could not resolve it because git attempted an unavailable remote credential fetch; no HEAD-based pin was substituted.

## Verification

Command: `node scratch/G40-TASK04-OP-FOUNDING-CLICK-DRIVER-01/offline-test.cjs`

Output: `OFFLINE_NEGATIVE_TESTS_OK: first-city increment, missing count UI, overlay block, canvas-hit block, nonzero baseline, absent increment, unexpected increment`

