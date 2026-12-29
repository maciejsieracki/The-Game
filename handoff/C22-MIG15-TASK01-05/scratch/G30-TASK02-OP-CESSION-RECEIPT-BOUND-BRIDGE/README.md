# C22/MIG15/TASK02/G30/OP/CESSION-RECEIPT-BOUND-BRIDGE/01

The bridge consumes the keyed result written by `PUBLIC-CESSION-OFFER-SETUP/01` and verifies that the exact public incoming cession card and its enabled acceptance control belong to the same pinned build, page URL, recipient, city, and PW price. It is pre-click only: the bridge never invokes the acceptance control. `PUBLIC-BALANCE-OWNER-PROBE/01` is pinned as the intended acceptance/readback control input. Neither input file is changed.

## Offline validation

```powershell
node scratch/G30-TASK02-OP-CESSION-RECEIPT-BOUND-BRIDGE/bridge.test.cjs
node scratch/G30-TASK02-OP-CESSION-RECEIPT-BOUND-BRIDGE/bridge.cjs --contract-check
```

The positive case is synthetic/offline. Negative cases independently substitute offer ID, city name, and PW price. Each stops before any click callback. The `bridge.cjs --contract-check` validates exact SHA-256 and byte pins for the prepare runner and TASK02 acceptance/readback probe.

## Approved-host pre-click check

Run only against the existing approved host Chrome, with the shared flock held. The setup receipt must be the result JSON from the successful prepare run. The same setup page URL must still be uniquely open in this attached Chrome context.

Required environment:

- `CFBE_HOST_FLOCK_HELD=1`
- `CFBE_CDP_ENDPOINT` for the already-running approved host Chrome
- `C22_BRIDGE_PREPARE_RESULT` path to the prepare result JSON
- `C22_BRIDGE_ACTIVE_PLAYER_SELECTOR` public visible label for the active hotseat seat
- `C22_BRIDGE_ACCEPT_SELECTOR` public selector for the normal acceptance control inside the exact offer card
- optional `C22_BRIDGE_RESULT_PATH` for the output JSON path

Run `node scratch/G30-TASK02-OP-CESSION-RECEIPT-BOUND-BRIDGE/bridge.cjs --host-run`. It records the setup receipt hash, pinned source hashes, exact page URL, offer ID, city, PW value, recipient, and visible/enabled control state. A mismatch returns BLOCK before any click. It does not replay a prior unknown run. The browser's native Chrome/CDP session ID and game turn ID are not exposed in these inputs; the check binds to the same uniquely matching page URL and records those two IDs as UNKNOWN.
