# C22/MIG15/TASK05/G43/OP/SEQUENTIAL-STACK-OBSERVATION/01

## Scope

Offline-built read-only observer for a caller-supplied, already-open Playwright `Page`. It makes four awaited visible-DOM reads: control-before, the two sequential stack observations, and control-after. It requires a single visible `.civ-army-stack`, its ordered child membership cards, a matching visible count, explicit commander identity labels, one visible turn label, and identical canonical snapshots across all four reads. Missing or changing evidence blocks.

The source contract was inspected at frozen The-Game tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`: `gra/src/ui/armyStackHud.ts` renders the `.civ-army-stack` root, `.ash-cards > .ash-card[data-unit]`, commander role/type/ARIA labels, and `.ash-meta`; `gra/src/ui/bottomBarHud.ts` renders `.et-turn-lbl`. `gra/src/types/army.ts` defines ordered `jednostkiIds` membership. The observer uses only rendered DOM and does not read app globals.

## Offline checks

From the migration root:

```powershell
node --check scratch\G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01\runner.cjs
node --check scratch\G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01\test.cjs
node --test scratch\G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01\test.cjs
node scratch\G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01\runner.cjs --build-check
```

These are offline contract checks. The singleton test uses a source-shaped observation fixture; it does not claim that a real host page was observed.

## Host handoff (offline instructions only)

On the approved host, pass the already-open target `Page` object directly to `observeSequentialStack(page)` from this module. Do not navigate, open or close tabs, click, save, change turns, or read private application globals. Preserve the returned JSON including all four timestamps and snapshots. Any `BLOCK` means stop and retain the evidence; do not make a substitute fixture look like a real observation. This artifact does not attach to Chrome, launch a browser, or perform host actions.

## Status

No host or product page was accessed in this task. Runtime observation against the passed page remains unperformed and must not be reported as a PASS.
