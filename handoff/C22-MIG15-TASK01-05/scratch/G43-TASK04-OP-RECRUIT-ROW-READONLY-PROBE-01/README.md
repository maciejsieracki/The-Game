# Łucznik disabled-row read-only probe

Task key: `C22/MIG15/TASK04/G43/OP/RECRUIT-ROW-READONLY-PROBE/01`.

This separate attach-only adapter follows the exact pinned disabled-row EVAL and the prior TASK04 host harness. It expects a host-owned, already-open page on the frozen `?playtest=mapa&civTest=1` build with its disposable fixture already configured. It samples the public Łucznik row by exact `data-unit="Łucznik"`, exact quantity accessible label `Liczba Łucznik`, and exact recruit accessible label `Rekrutuj Łucznik`. It captures before and after the pinned hook's `openArmyRecruitSection` view-open/refresh boundary.

```js
const { runRecruitRowReadonlyProbe } = require(
  './scratch/G43-TASK04-OP-RECRUIT-ROW-READONLY-PROBE-01/host-adapter.cjs'
);
const observation = await runRecruitRowReadonlyProbe({ existingPage });
```

No browser is launched. The adapter does not configure resources, fill inputs, click controls, dispatch purchases, save, retry, or end a turn. It reports `workflow: STOP`, `p8: HOLD`, and `hostRuntimePass: false`. A host may use only the already-isolated fixture configuration it has independently authorized; this adapter itself cannot establish what that configuration changed.

The pinned hook exposes row costs/capability, owner treasury, and owned city IDs. It does not expose per-city manpower, the per-city resource pool, siege state, over-Manpower state, epoch/technology, or the underlying gate breakdown. Those fields are explicitly null/unavailable in the observation. The EVAL establishes an initially disabled quantity control but does not identify the runtime gate. This probe records evidence and retains that limitation; it cannot turn missing observations into a diagnosis.

The DOM selectors are drawn from `empireRecruitPanel.pinned.ts`; the only hook calls are `rows`, `gold`, `playerCityIds`, and `openArmyRecruitSection` from the exact pinned harness. Runtime use is not authorized by these offline artifacts, and no host runtime PASS is claimed.
