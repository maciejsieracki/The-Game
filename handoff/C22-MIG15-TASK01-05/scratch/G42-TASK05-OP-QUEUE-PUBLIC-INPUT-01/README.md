# C22/MIG15/TASK05/G42/OP/QUEUE-PUBLIC-INPUT/01

## Result

The public template exposes the selected recruiter as `button[data-erp="gen"][data-gen]` with `aria-pressed="true"`. Basket rows expose unit type IDs in `[data-unit]` and current draft quantities in `[data-erp="qty"]`. These are selection and draft inputs; a draft row is not a paid queue order.

The city recruitment queue exposes only positional `data-recruit-idx`, a rendered unit label, cost, and ETA. It does not expose a stable queued-order ID or per-order `followGeneral` / `rallyGeneralId` intent in its public template. The scope requires both order ID and intent, so the probe reports `BLOCK` when used against this template. It does not infer a queued order's target from the currently selected general: the selection may change after the order is placed.

The frozen source call path separately documents how a new empire-panel purchase stamps `followGeneral: true` and the selected `rallyGeneralId`. That source fact does not create public per-order evidence and is not treated as a successful queue extraction.

## Offline check

Run from the migration root:

```powershell
node --check scratch\G42-TASK05-OP-QUEUE-PUBLIC-INPUT-01\queue-public-input.cjs
node --check scratch\G42-TASK05-OP-QUEUE-PUBLIC-INPUT-01\test.cjs
node scratch\G42-TASK05-OP-QUEUE-PUBLIC-INPUT-01\test.cjs
```

The test verifies the four frozen `cfbe3ae0` build file sizes and SHA-256 values, source-template contract tokens from the frozen source tree, extraction of a selected leader and basket draft, and BLOCK cases for missing leader ID or queue rows. Its DOM object is a focused contract fixture; it does not claim a browser or live-game run.

## Exact host step

After the approved host owner authorizes a real-template observation, use the already-running approved Chrome instance. Open the pinned file `scratch\host-task14-cfbe3ae0-02\index.html`, enter a game state with the army recruitment section and a city recruitment queue visible, then open DevTools Console. From the migration root, run:

```powershell
node scratch\G42-TASK05-OP-QUEUE-PUBLIC-INPUT-01\queue-public-input.cjs --browser-snippet
```

Paste the printed expression into that tab's DevTools Console and press Enter. It only reads visible DOM text/attributes and returns JSON. Preserve that JSON as the host result. With the current template it is expected to return `BLOCK` for missing public queued-order ID and intent fields. No page globals, local storage, game state object, click, purchase, or turn action is used.

## Pins and limits

- Frozen build directory: `scratch\host-task14-cfbe3ae0-02`.
- Source tree object: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81` in `The-Game`.
- No browser, Chrome, WSL, network, Codex host, product write, or queue mutation was used by this task.
- This result does not verify runtime behavior, save/load, queue persistence, or any production outcome.
