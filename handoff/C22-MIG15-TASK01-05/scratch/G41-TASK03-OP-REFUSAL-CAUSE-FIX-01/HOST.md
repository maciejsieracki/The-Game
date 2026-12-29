# Host instructions — G41 TASK03 refusal cause fix

Baseline: frozen `cfbe3ae0` build at `scratch/host-task14-cfbe3ae0-02`. This `.cjs` is an offline-ready host adapter; it never launches Chrome. The host must provide its already-open Playwright `Page`.

## Refusal observation

Open the target diplomacy audience in the host, then call:

```js
const oracle = require('./refusal-cause-fix.cjs');
const result = await oracle.observeRefusal(page, {
  offerId: 'the exact visible data-negot-id',
  counterpartyLabel: 'the exact visible counterparty label',
  turn: 7
});
```

The adapter clicks only when the public view has exactly one visible target incoming offer and exactly one visible public reject control. It returns `REFUSAL` only after that click, visible row removal, unchanged turn and war display, and an exact parsed expiry turn later than the current turn. Otherwise it returns `BLOCK`. The pure `compareRefusal` function does not invent click provenance; callers must pass evidence only after the actual public click and observation.

## Turn boundary / cause classification

`classifyOutcome(before, after, expected, evidence)` returns one of `REFUSAL`, `EXPIRATION`, `WAR_RETURN`, or `BLOCK`. An expiry requires exactly one turn advance and `before.offers[0].expiresAtTurn === after.turn`. `readPublicState` derives that field only from the strict visible form `wygasa z końcem T<number>`; relative countdown text or any other wording has no exact expiry turn and blocks.

A war return requires a visible peace-to-war transition plus an explicit public marker such as `Wojna powróciła`, or a host-supplied `{ event: 'war-return' }` grounded in a public observation. A generic war-text change blocks. Do not supply the event token based on hidden state or inference.

## Offline checks

```powershell
node --check .\refusal-cause-fix.cjs
node .\refusal-cause-fix.cjs --offline-test
node .\test-refusal-cause.cjs
```

These checks use synthetic states only. They do not qualify live selectors, actual UI copy, product behavior, or backend effects. No Chrome, host runtime, WSL, network, or product files were used or changed for this task.
