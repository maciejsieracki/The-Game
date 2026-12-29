# G43 Task04 independent recruit boot check

Task key: `C22/MIG15/TASK04/G43/EVAL/RECRUIT-BOOT-CHECK/01`
Started: 2026-12-29 13:52:13 UTC. The ACK was sent immediately before the first clock read, but its delivery timestamp was not exposed; ACK UTC is UNKNOWN.

## Verdict

`BLOCK_DIAGNOSTICS_INSUFFICIENT` for the two host attempts. The evidence supports neither “the frozen build lacks the recruitment civTest hook” nor a definitive boot failure. Both host artifacts capture one immediate preflight read in which the hook members are absent. The adapter does not wait for boot/readiness before returning this diagnostic. The pinned built bytes do contain the gated recruitment hook assignment, so the recorded result cannot be attributed to missing hook code in those pinned bytes.

Workflow remains `STOP`; P8 remains `HOLD`. No product edit, browser/Chrome launch, host launch, page interaction, purchase, planner test, replay, or historical UNKNOWN was used.

## Exact evidence and pins

OP SQLite source: `scratch/C22-MIGRATION-20261227.sqlite`, `event` seq 14097–14103, key `C22/MIG15/TASK04/G43/OP/RECRUIT-PURCHASE-HOST-HARNESS/01`, thread `01a2c1ff-14fc-7420-a699-dbb8fe31e1f4`. RESULT event seq 14101 says offline-only adapter; seq 14103 records OP native completion. The OP manifest identifies frozen tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81` and source commit `0168941e3d084207402bd8fc4c21457764b3f703`.

All ten OP package files in `scratch/G43-TASK04-OP-RECRUIT-PURCHASE-HOST-HARNESS-01/MANIFEST.md` matched their recorded byte sizes and SHA-256 values on read. Principal build pins:

- `index.pinned.html`: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- `main.pinned.ts`: 3,088,749 bytes, SHA-256 `46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e`.
- `civ-test-hooks.pinned.ts`: 13,136 bytes, SHA-256 `ce1a26bd5f296d3f01c3b84fc9b60e9cdc16494cf5e841ca03a06d846e7b8aec`.
- `host-adapter.cjs`: 22,267 bytes, SHA-256 `fac3abc187af1b0f3e2e2106709bf2d4d1b085832145b68206de9b767ecc07b7`.
- OP `RESULT.json`: 2,058 bytes, SHA-256 `bd379be14830d9c9e3b9e9ca14cab462742f8d1f406b78c5985fa12c653432f1`.

Host result pins provided and independently recomputed:

- `scratch/host-14101-a/result-12.json`: 761 bytes, SHA-256 `c646d90f7d75c40e56f7a947cf68eabac6a99a55eeb58538178108d1b48a03d0`.
- `scratch/host-14101-a/result-42.json`: 761 bytes, SHA-256 `3d4868abe712ec411f3696a9788f24ed5e5522a79cc3c98dc3c9089fb6d49b67`.

Both report `BLOCK_CIVTEST_HOOK_INCOMPLETE`, same exact URL `http://127.0.0.1:49173/index.html?playtest=mapa&civTest=1`, and false for the recruitment debug hook, rows, clone, setResources, and queues. They also report no browser or host launch, no saves, and no map clicks.

In the exact pinned `index.pinned.html`, the strings `__eraTestDebug` and `__empireRecruitTestDebug` each occur once. The compiled bundle includes `Hm(window.location.search) && (window.__empireRecruitTestDebug = { rows, ... })`; its source pin exposes the recruitment fixture methods behind the civTest query gate. Thus this build contains the code path, though static bytes do not establish that it executed on either page.

The host adapter preflight at `host-adapter.cjs` does one `existingPage.evaluate()` immediately after URL validation. It does not wait for `document.readyState`, `__eraTestDebug`, world/city initialization, or the recruitment hook. By contrast, the copied official live test waits for both debug globals and nonzero world cities (up to 180 seconds) after `page.goto(..., waitUntil:'load')`. The host result therefore does not distinguish an early read from a runtime path that never installed the hook. Nor does it prove what bytes the existing page actually served; it only records the configured URL and expected frozen-build metadata.

## Non-mutating host-side probe proposal

On the already-owned disposable host page only, and only through the host integration (no direct browser launch), first have the host verify that its served `index.html` is the frozen 21,656,369-byte file with the pinned SHA. Attach a read-only readiness observer to the existing page: record the URL and main-frame navigation/page errors; poll `document.readyState === 'complete'`, then `window.__eraTestDebug` with a positive `getWorldState().citiesLen`, and finally the presence/types of `window.__empireRecruitTestDebug` plus `rows`, `cloneCityForTest`, `setResources`, and `queue`. Bound the wait to 180 seconds as the pinned live test does. Do not call any hook methods, change resources/queues, click controls, navigate, save, end a turn, or invoke the adapter. Record timestamps for each readiness transition and the final hook snapshot.

If the hook appears after the initial preflight, classify the two existing results as early-read false negatives and require a fresh independently keyed evaluation before any purchase work. If the era/world readiness signals never arrive, classify as incomplete boot or page initialization. If era/world readiness is established but the hook remains absent through timeout while exact served bytes and query are verified, block on runtime bootstrap failure; static inclusion alone cannot resolve it. If host cannot verify served bytes or observe readiness without mutating state, give exact block: `BLOCK_HOST_READINESS_OR_SERVED_BUILD_UNVERIFIED`.

This proposal itself was not executed. No runtime purchase evidence exists, and no PASS is assigned.
