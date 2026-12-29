# C22/MIG15/TASK02/G30/OP/PUBLIC-CESSION-OFFER-SETUP/01

This host-only runner prepares a pending city-cession proposal through visible diplomacy UI and reads its public ID, city name, and PW price while the recipient seat is active. It deliberately stops with the offer pending. It does not invoke any offer resolution control, access balance selectors, inspect game globals, or add an observer.

## Offline checks

```powershell
node scratch/G30-TASK02-OP-PUBLIC-OFFER-SETUP/prepare.test.cjs
node scratch/G30-TASK02-OP-PUBLIC-OFFER-SETUP/prepare.cjs --contract-check
```

The contract check verifies the four exact frozen CFBE build files. The unit test uses synthetic strings and only checks public recipient/city/price preflight rules.

## Approved-host run

Run only on the approved host, while the shared flock is held, with the already-running Chrome CDP endpoint. The script never launches Chrome. Required environment values come from the disposable hotseat fixture:

- `CFBE_HOST_FLOCK_HELD=1`, `CFBE_CDP_ENDPOINT`
- `C22_SETUP_SENDER_ID`, `C22_SETUP_SENDER_NAME`
- `C22_SETUP_RECIPIENT_ID`, `C22_SETUP_RECIPIENT_NAME`
- `C22_SETUP_CITY_ID`, `C22_SETUP_CITY_NAME`
- `C22_SETUP_HANDOFF_SELECTOR` — normal visible hotseat switch control
- `C22_SETUP_ACTIVE_PLAYER_SELECTOR` — normal visible active-player label
- optionally `C22_SETUP_BUILD_DIR` if the exact pinned build is stored outside the default sibling path

The runner uses public controls `button[data-act="diplo"]`, `button[data-act="audience"]`, `button[data-aid="pokoj"]`, `.cdb-city-pick`, and `.cdb-submit`. It selects the requested city, requires a positive visible `PW` value, submits the proposal, switches to the recipient through the recorded visible hotseat control, opens the sender audience, and requires exactly one incoming public card matching the city and price. A recipient mismatch or missing/zero price is rejected before proposal submission. If setup is ambiguous or a prerequisite is missing, it writes BLOCK. The unique `runs/<UTC>-<nonce>/result.json` includes the pending offer ID and the public evidence needed as a common seed reference for TASK01/02/03; each task still needs its own required fixture/observer evidence.

No host run is performed by this package. The current task environment does not provide an approved host flock receipt or CDP endpoint.
