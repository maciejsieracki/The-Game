# C22/MIG15/TASK04/G43/EVAL/COMPOSITOR-CHECK/01

**Verdict: PASS WITH NOTES — offline wrapper and synthetic crop contract.** No host, browser, Chrome, product action, map readiness, point approval, or commit was performed or inferred.

## Exact input pins

Independently recomputed and matched to the OP manifest:

| OP artifact | Bytes | SHA-256 |
|---|---:|---|
| `compositor-map-probe.cjs` | 12,467 | `637f0eb46af8762cccc3777ed1609a4e1e0518badbc8371eabeb33145b4f62ca` |
| `compositor-map-probe.test.cjs` | 4,166 | `8228f19fa7dc26cad60433a5db165022a1f117ab23f3f8c1202914659c59d12d` |
| `README.md` | 2,947 | `9354f2d613ad364f1537f2316f5a220710d413f21279ed004c9aac6351eecd4c` |
| `RESULT.json` | 1,554 | `89b591ac7e30475ceffa59e49a642d791419adbfd7d912346aa82f662099d63c` |
| `fixtures/host-9375-a-full-page.png` | 278,370 | `109e714f62781b3b47a5867afd8a0dea69797863d16feb268bc3da7cb2f395f5` |
| `fixtures/host-9375-a-result.json` | 4,032 | `d9ac206824593bbddc6fba73ae36a5f67463ff5027470767d6a9853ff0dd77ee` |
| Shared `render-readiness.cjs` | 21,247 | `22fcdaae2f34f36c2d1b5aafd840621dbd31f3cde8cd96bf389c4311d0e7929f` |
| `scratch/host-9375-a/screen.png` (diagnostic only) | 289,711 | `6ab7d4b7ba9cc30abc90910a63504e94b2644651b2d22806f6c570eab208b1bd` |

## Execution and findings

Both OP JavaScript files passed `node --check`; the OP's offline regression command passed its three synthetic cases. The new independent test runner also invoked `runCompositorMapProbe` itself against fake page objects, with no browser or host attachment. Five wrapper cases passed: empty background remains blank; HUD-only pixels are outside captured map crops; overlay-only pixels are outside captured map crops; a covering overlay yields `BLOCK_NO_TWO_SAFE_MAP_CROPS` before screenshot capture; and varied compositor crops with blank canvas readback are classified as pixel evidence only. The fake pages recorded only geometry/readback evaluations and clipped screenshots, with zero input dispatch.

The two screenshot crops are required to be disjoint, inside the visible canvas, hit-tested against it, and clear of explicit UI/overlay exclusion rectangles. Final geometry and turn text are checked for stability. This only tests the explicit synthetic exclusions; it cannot prove that arbitrary or misclassified visual overlays will always be detected.

The supplied screenshot hash matched. It was inspected as diagnostic context only. It contains visible UI including a “Załóż miasto” overlay. This does not establish map readiness or authorize a point.

## Note: early BLOCK result fields

The early `BLOCK_NO_TWO_SAFE_MAP_CROPS` return correctly dispatches no input and reports `clickCount: 0`, `approvalPath: false`, `pointAuthorized: false`, and `mapStateEstablished: false`. However, it omits `pointCommitAllowed`, `workflow`, and `p8`, while the README says all reports hard-code these fields. The independent test explicitly captured this schema mismatch. Other tested result paths included the three fields with `false`, `STOP`, and `HOLD` respectively. This is a report-contract gap, not evidence of an action or point approval.

## Reproduction

From the repository root:

```powershell
node --check scratch/G43-TASK04-EVAL-COMPOSITOR-CHECK-01/test-runner.cjs
node scratch/G43-TASK04-EVAL-COMPOSITOR-CHECK-01/test-runner.cjs
node scratch/G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01/compositor-map-probe.test.cjs
```

Only this EVAL folder was written. Wrapper captures in the synthetic tests were written under temporary directories and removed after each case.
