# C22/MIG15/TASK05/G33/OP/QUEUE-PREFLIGHT/01 — RESULT (offline)

## Result

PASS_OFFLINE for manifest preflight, dependency substitution rejection, and timeout cleanup.

The isolated launcher combines the G32 Playwright Core content manifest with a copy of the G30 TASK05 public queue probe. It verifies all 340 files in `scratch/G30-host-pw1561/node_modules/playwright-core` against the pinned manifest before invoking the launch callback or starting the probe child. Observed content SHA-256: `167ba45d12bc0d2bf40cac487929ed19ef00a21c45abc48da03e93eac450bf47`.

The negative test changes `index.js` in a temporary synthetic package while retaining its manifest. Preflight rejects the content mismatch; the mock connection callback count remains 1 (the successful control call only), so the substituted dependency never reaches launch. The timeout test starts its own hanging Node child, observes `ready`, and kills only that spawned child after 350 ms. It closed by `SIGTERM` after 445 ms. The copied queue probe uses `browser.disconnect()` on cleanup rather than closing an attached browser.

## Test command and outcome

`node scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/selftest.cjs`

Outcome: `verdict=PASS_OFFLINE`, manifest matched 340 files, control callback called once, dependency substitution refused before callback, timeout fired, owned child closed by `SIGTERM`, elapsed 445 ms.

## Scope limits

Offline only. No Chrome, CDP, host launcher, or product runtime was started. This does not claim host runtime or P7 qualification. Timeout coverage is for the spawned probe child after synchronous manifest verification; it does not impose a deadline on file-system reads during manifest verification. The wrapper does not own or terminate an attached host browser.

## Artifact pins

All paths are relative to the repository root `C:\Users\Maciej Sieracki\C22-Recovery\migration-C22`.

| Path | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/queue-preflight-launcher.cjs` | 3847 | `34f6df67cead44a56448da66f8afa8db580d66611b97fe5368859b9e53507ffb` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/selftest.cjs` | 3106 | `e21e1a941976b926eda446a3cc279a0c1645e2b1b64a8cc234659f7fd8a2b459` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/g30-task05-queue-probe.cjs` | 11723 | `2bcde29f517e53b730dd7de4a7b1079888f1a47af67ad7f663396ffaccb85ff9` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/pw-content-manifest.cjs` | 3611 | `f6dab5238168f889f2c6dcb955553ead0509b4b208ba8bbb28c459dfef405f1a` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/playwright-core-manifest.json` | 56547 | `3bb2052683f90626cdd067067ef5ee81301da4a3939f69a04e81a34779ef633e` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/g31-runner-source.cjs` | 3396 | `19884c309d2095d3b28fa720f29594af07b41c0a723b9480b673566900cc20bf` |
