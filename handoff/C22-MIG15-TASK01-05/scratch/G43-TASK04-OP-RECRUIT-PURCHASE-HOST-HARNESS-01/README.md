# Public recruitment purchase and retry host adapter

Task key: `C22/MIG15/TASK04/G43/OP/RECRUIT-PURCHASE-HOST-HARNESS/01`

This package prepares an attach-only Playwright adapter for the exact frozen CFBE build `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. It does not launch a browser, navigate a page, or claim a runtime purchase in this work turn. The adapter uses the `?civTest=1` hooks only for an isolated in-memory fixture and observations; both purchase dispatches go through the public quantity input and visible `Rekrutuj wszystkie` button. It never calls the debug hook's direct `order()` method.

## Frozen identity and reviewed bootstrap

The host page must use `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`. Matching source commit: `0168941e3d084207402bd8fc4c21457764b3f703`. The copied main, panel, and planner source pins are listed in `MANIFEST.md`.

The exact pinned `civ-test-hooks.pinned.ts` enables hooks only when `new URLSearchParams(search).get('civTest') === '1'`. The official live test uses `?playtest=mapa&civTest=1`, waits for `window.__eraTestDebug` and `window.__empireRecruitTestDebug`, then configures cities/resources through the recruitment test hook. This adapter uses the same bootstrap and fixture methods, and intentionally avoids that test's build, browser launch, save/load, turns, and map interactions. The copied official test source is evidence for the bootstrap contract, not a command to run here.

## Host integration

The host owns an already-open page backed by the pinned frozen build and an isolated disposable profile. The page URL must contain `playtest=mapa` and `civTest=1`. For each scenario, use a fresh page object and call the adapter once:

```js
const { runRecruitPurchaseRetry } = require(
  './scratch/G43-TASK04-OP-RECRUIT-PURCHASE-HOST-HARNESS-01/host-adapter.cjs'
);
const outcome12 = await runRecruitPurchaseRetry({ existingPage: page12, cityCount: 12 });
console.log(JSON.stringify(outcome12, null, 2));
```

For 42 cities, call once with a different fresh page object and `cityCount: 42`. The host must verify the frozen `index.html` file hash before opening either page. The adapter rejects reuse of a page object in the same process, and an uncertain dispatch returns `UNKNOWN_AFTER_PUBLIC_PANEL_DISPATCH`; discard that page and inspect its queues/resources instead of calling the adapter again.

## Scenario contract

The adapter needs one owned seed city, clones the in-memory fixture to exactly 12 or 42 owned cities, clears test queues, picks a non-super unit with positive gold and manpower costs available in every city, selects a test recruiting general, and opens the army recruitment section. The pinned `units.pinned.json` is used to exclude the engine's one-per-order super-unit cap. It also excludes rows whose declared stock costs exceed the civTest hook's 100,000 per-resource setup pool for the scenario size. It sets initial gold and manpower to exactly 3 units of that row's current costs, fills the public quantity input with the city count, then dispatches one public `go-all` click. The first result must accept 3 and leave 9 or 39 in the visible input, with three total queue entries and both balances at zero.

The adapter then sets resources to the refreshed remaining basket cost (9 or 39 times each unit cost), keeps the three existing queue entries, verifies the refreshed row/cost snapshot, fills the public input with only the retained quantity, and dispatches one more public `go-all` click. The final state must have 12 or 42 queued units, zero draft, both balances at zero, and no new entry in a city used by the first purchase.

The output includes per-city queue snapshots, selected unit and costs, visible basket messages, gold spend, initial and retry budgets, retained quantity, page errors, and explicit refusal/block reasons. The game test hook does not expose a manpower getter; manpower spend is checked through the visible public basket budget line and the expected exact budget set by the hook.

## Scope and limits

Run only in a disposable `civTest` page. The hook changes only that page's in-memory test state; the adapter never calls save/load, end turn, or map controls. The adapter may perform up to two public recruitment submissions in the supplied test page. This folder contains no actual runtime result. Workflow is `STOP`; P8 is `HOLD`.
