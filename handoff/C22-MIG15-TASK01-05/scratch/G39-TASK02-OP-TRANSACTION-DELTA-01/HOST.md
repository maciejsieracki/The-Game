# Host instructions — G39 TASK02 transaction delta

The adapter is offline-only WIP. It does not launch a browser or connect to a game. The existing pinned build `scratch/host-task14-cfbe3ae0-02/index.html` (21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`) has none of the adapter-required structured row attributes: `data-negot-direction`, `data-player-id`, `data-player-label`, `data-recipient-id`, `data-recipient-label`, and `data-deal-terms`. Therefore the current product page is expected to return BLOCK before clicking. Do not interpret that as a settlement failure or a product test result.

## Offline regression

From the repository root:

```powershell
node --check scratch/G39-TASK02-OP-TRANSACTION-DELTA-01/transaction-delta.cjs
node scratch/G39-TASK02-OP-TRANSACTION-DELTA-01/transaction-delta-test.cjs
```

The test uses synthetic structured inputs only. It does not open Chrome, WSL, the game runtime, or a LIVE session.

## Host API

```js
const { acceptAndObserve } = require('./transaction-delta.cjs');
const result = await acceptAndObserve(alreadyOpenPlaywrightPage, expectedContract, {
  timeoutMs: 10000,
  readState: async (page, expected) => {
    // Return only state captured from visible public UI:
    // { gold: { [playerId]: integer, [recipientId]: integer },
    //   cityOwners: { [cityId]: ownerId },
    //   tradeLedger: [{ resourceId, quantity, schedule, turns, from, to }] }
  }
});
```

`expectedContract` requires `offerId`, distinct `playerId`/`playerLabel` and `recipientId`/`recipientLabel`, and a nonempty `terms` array. Terms use `type: 'gold' | 'city' | 'trade'`, explicit `direction: 'player-to-recipient' | 'recipient-to-player'`, and complete type-specific fields. The visible incoming offer row must expose the same party, direction, and JSON terms via the attributes listed above. The page must also expose a complete visible transaction state through `readState`.

The adapter compares exact pre/post balances, city owner, and trade ledger, then performs a third read and requires it to match the post-state. Pending-row disappearance only gates the timing of the post-read; it cannot establish success. Missing structured UI or ledger evidence returns BLOCK. The current build lacks these row attributes and does not provide a public visible ledger contract, so no successful host invocation is claimed. Product source changes or a future build exposing equivalent structured evidence require separate authorization/review and independent regression.
