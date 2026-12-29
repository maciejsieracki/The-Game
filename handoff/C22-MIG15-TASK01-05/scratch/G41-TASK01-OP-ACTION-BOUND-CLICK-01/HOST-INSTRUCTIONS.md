# Host instructions

This module accepts an already-open Playwright `Page`. It does not launch Chrome, attach to a browser, or perform setup. Call `inspect(page, expected)` first and require a `READY` pair. Pass the returned pair snapshot to `clickFresh(page, pair, 'accept')` or `clickFresh(page, pair, 'decline')`. The action argument is an enum; selectors are internal to the module. Do not pass caller-selected selectors.

```js
const pair = require('./action-bound-click.cjs');
const snapshot = await pair.inspect(page, { offerId, turn, playerLabel });
if (snapshot.status !== 'READY') throw new Error('Offer pair is not ready');
const result = await pair.clickFresh(page, snapshot.pair, 'accept');
if (result.status !== 'CLICKED') throw new Error(`Action blocked: ${result.reason}`);
```

At click time, the serialized callback requires the visible active player and exactly one visible inbox row and diplomacy row matching the bound ID and details. It resolves exactly one visible, enabled action button inside that matched diplomacy row and checks the player, row, and button again immediately before the click. A block means the host should stop and inspect the current public UI; do not retry with another selector.

The contract recognizes the build's `.approve` as `accept` and `.decline` as `decline`. Offline tests use a controlled DOM double and verify the `Page.evaluate` serialization boundary. They do not establish live page behavior, actual paired offers, or game completion. Live integration must be performed only by the authorized host workflow.
