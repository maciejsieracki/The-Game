# Recruitment UI binding — offline OP

Task key: `C22/MIG15/TASK04/G43/OP/RECRUIT-UI-BINDING/01`

The exact frozen CFBE build and matching source commit were verified. The public multi-city controls are present, and source wiring is consistent end to end:

1. `empireRecruitPanel.ts` renders the public quantity input, selected and queued counters, per-unit cost/capable-city line, basket gold/manpower summary, and `Rekrutuj wszystkie` submit control.
2. The public all-submit event calls `orderAll`; it calls the configured `onOrder` callback, uses the returned `accepted` count, and retains `requested - accepted` in the draft for retry.
3. `main.ts` configures `onOrder: orderEmpireRecruitment`. That callback calls the shared `executeEmpireRecruitment` planner and passes its purchase callback to the original `purchaseRecruitmentUnit` function.
4. The pinned read-only fixture hook exposes `rows`, `cityInputs`, `playerCityIds`, and `gold`. The adapter only reads these methods and never calls `order`.

No product patch is indicated by the source binding check. This is static source/build verification and offline adapter testing only; runtime UI qualification remains untested. The v165 map block remains in force.

## Existing-page read-only adapter

Host-side integration, for a page the host already owns:

```js
const { readExistingPage } = require('./scratch/G43-TASK04-OP-RECRUIT-UI-BINDING-01/read-only-adapter.cjs');
const observation = await readExistingPage({
  existingPage: page,
  expectedUrl: page.url(),
  unitId: 'Warrior',
});
```

It reads the mounted public panel without navigation, input, clicks, purchase, or approval. It reports selected quantity, capable/total cities, visible gold/manpower basket totals, purchase button availability, visible partial-result message, retained draft, and retry city IDs when the read-only debug hook is available. If that hook is unavailable, retry city IDs are `null`; it does not infer a city list from aggregate counts. Missing controls, URL change, or public/debug disagreement blocks.

## Offline regression

```powershell
node scratch/G43-TASK04-OP-RECRUIT-UI-BINDING-01/test.cjs
```

Cases cover source binding, 12-city 3+9 and 42-city 3+39 partial-result/retry observations, selected/queued snapshot disagreements, a foreign retry-city ID, gold/manpower basket contradictions, selected-basket disagreement, missing controls, public/debug mismatch, UI-only fallback, same-page read, and URL substitution. Every BLOCK returns `pointCommitAllowed=false`, `workflow='STOP'`, and `p8='HOLD'`. No browser or host is involved.
