# Seed city fixture check

Task key: `C22/MIG15/TASK04/G43/OP/SEED-CITY-FIXTURE-CHECK/01`

## Finding

`COMPATIBLE_OFFICIAL_ONE_CITY_SCENARIO_WITH_HOST_READINESS_PREREQUISITE`.

The exact frozen build contains the official `?playtest=mapa&civTest=1` one-city scenario contract. The pinned official live test waits for both `window.__eraTestDebug.getWorldState().citiesLen > 0` and `window.__empireRecruitTestDebug` before it reads `playerCityIds`; it then clones the first owned city to its test city count. The pinned host adapter supports the same clone path, but its own preflight only checks the recruitment hook and immediately reads `playerCityIds`.

The specified host records are hash-valid. Boot reports completion at 521 ms, with era and recruitment hooks true. Both post-ready host results are `BLOCK_ISOLATED_CITY_FIXTURE_REQUIRED`, with `observedCityIds: []` for 12 and 42. The first missing prerequisite in those attempts is a ready one-city scenario state at the host handoff; the presence of the recruitment hook alone is not the official scenario readiness barrier.

## Host-ready input

Use a fresh disposable host page backed by the pinned `index.html` and exact query `?playtest=mapa&civTest=1`. Before invoking the adapter, wait on that same page until:

```js
await page.waitForFunction(() =>
  window.__eraTestDebug?.getWorldState?.().citiesLen > 0 &&
  !!window.__empireRecruitTestDebug,
  null,
  { timeout: 180000 }
);
```

Then verify on that page that `playerCityIds()` returns exactly one owned city before the adapter. If it returns zero or more than one, stop before adapter invocation and return a BLOCK with the observed IDs. For the existing adapter invocation, use a fresh page object for each count:

```js
const { runRecruitPurchaseRetry } = require(
  './scratch/G43-TASK04-OP-RECRUIT-PURCHASE-HOST-HARNESS-01/host-adapter.cjs'
);
const outcome12 = await runRecruitPurchaseRetry({ existingPage: page12, cityCount: 12 });
// Separate fresh disposable page after the 12-city scenario is finished:
const outcome42 = await runRecruitPurchaseRetry({ existingPage: page42, cityCount: 42 });
```

The host must verify the exact pinned index hash before page opening as required by the harness. No call was made in this task. No purchase, map click, point consent, save, Chrome launch, or product edit occurred. Runtime remains unclaimed; workflow `STOP`, P8 `HOLD`.

## Evidence pins

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `scratch/host-14128-boot/result.json` | 202 | `827170b1f77f2186614ac604d18933f590cd6b5dafe346607ecf1b6f161652eb` |
| `scratch/host-14128-ready/result-12.json` | 388 | `21f5629f5d9df15475c5053da313dca9aabf98c1dfaca72c09aa12095d493e12` |
| `scratch/host-14128-ready/result-42.json` | 388 | `d0695028261f1041ed6cb12084588d4466cdd04fb0762865884b32b612dc09c1` |
| `scratch/G43-TASK04-OP-RECRUIT-PURCHASE-HOST-HARNESS-01/index.pinned.html` | 21656369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `scratch/G43-TASK04-OP-RECRUIT-PURCHASE-HOST-HARNESS-01/host-adapter.cjs` | 22267 | `fac3abc187af1b0f3e2e2106709bf2d4d1b085832145b68206de9b767ecc07b7` |
| `scratch/G43-TASK04-OP-RECRUIT-PURCHASE-HOST-HARNESS-01/empire-recruit-all-live-test.pinned.cjs` | 14978 | `cfbcde9132f5667e2bcfbc9cfa7cf86e6977fa7afa16c7e3a1699236a3cc5cdc` |
| `scratch/G43-TASK04-OP-RECRUIT-PURCHASE-HOST-HARNESS-01/civ-test-hooks.pinned.ts` | 13136 | `ce1a26bd5f296d3f01c3b84fc9b60e9cdc16494cf5e841ca03a06d846e7b8aec` |

Source: exact frozen harness package `scratch/G43-TASK04-OP-RECRUIT-PURCHASE-HOST-HARNESS-01`, including its `MANIFEST.md`, `README.md`, and `RESULT.json`. Hashes above were recomputed from current bytes.
