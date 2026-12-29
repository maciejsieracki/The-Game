# Host instructions

This is an offline host-side adapter. It accepts an already-open Playwright `Page`; it does not launch or connect to a browser. Keep the two `.cjs` files together.

```js
const { bridgeVisibleSettlement } = require('./visible-settlement-bridge.cjs');

const result = await bridgeVisibleSettlement(page, {
  offerId: 'visible-offer-id',
  playerId: 'host-known-player-id',
  playerLabel: 'visible player label',
  recipientId: 'host-known-recipient-id',
  recipientLabel: 'visible recipient label',
  terms: [/* exact expected transaction-delta contract */],
});
console.log(result);
```

The current frozen build is expected to return `BLOCK` for attempted gold, city, or trade settlement. It does not click the pending-modal accept button. That modal shows title/reason and an accept button, but no visible offer ID or structured settlement terms. The adapter can still return the visible paired inbox/diplomacy text, treasury amount, city-screen text, and trade-basket draft items in `visibleContext` for review. The treasury number has no visible party-ID binding. City-screen text does not expose a city-owner ID. Basket rows describe a draft, not a settled ledger.

Run the bounded offline checks from the workspace root:

```powershell
node scratch\G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01\offline-test.cjs
```

Expected output: `VISIBLE_SETTLEMENT_BRIDGE_OFFLINE_OK`. This is template and adapter evidence only; it is not a product-runtime settlement result.
