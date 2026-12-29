# C22/MIG15/TASK02/G30/OP/HOST-SESSION-RECEIPT-PRODUCER/01

This is a separate host-only receipt producer, not another bridge. It consumes one 7771 `PRECLICK_BOUND` receipt, reuses the pinned public reader from the 7728 `probe.cjs` through source-only interop, confirms a real visible `gameSessionId`, and binds the exact offer ID/city/recipient/PW price before one normal visible acceptance action. It records public city owner and balance plus a public PW total before and after, and requires visible acceptance confirmation. If the game-session ID is absent, it stops before clicking and records BLOCK. A per-session/offer exclusive claim prevents rerunning an acceptance after any uncertain click outcome.

## Offline validation

```powershell
node scratch/G30-TASK02-OP-HOST-SESSION-RECEIPT-PRODUCER/producer.test.cjs
node scratch/G30-TASK02-OP-HOST-SESSION-RECEIPT-PRODUCER/producer.cjs --contract-check
```

Tests are synthetic. They reject foreign or UNKNOWN session IDs, missing acceptance confirmation, wrong owner, a PW delta different from price, and wrong offer identity. They do not execute UI or claim a product result.

## Approved-host command

Run only on the approved host while holding the shared flock. Use the same still-open Chrome/game session and the successful 7771 output. Do not retry if the report says UNKNOWN_AFTER_CLICK or if the claim file already exists.

```powershell
$env:CFBE_HOST_FLOCK_HELD = '1'
$env:CFBE_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_PRODUCER_BRIDGE_RECEIPT = '<7771 PRECLICK_BOUND result.json>'
$env:C22_PRODUCER_GAME_SESSION_SELECTOR = '<public visible real gameSessionId selector>'
$env:C22_PRODUCER_ACTIVE_PLAYER_SELECTOR = '<public active-seat selector>'
$env:C22_PRODUCER_PW_SELECTOR = '<public visible PW total selector>'
$env:C22_PRODUCER_ACCEPT_SELECTOR = '<normal visible acceptance selector scoped under exact offer card>'
$env:C22_PRODUCER_CONFIRM_SELECTOR = '<public visible post-accept confirmation selector>'
$env:C22_PRODUCER_CONFIRM_TEXT = '<exact visible confirmation text>'
$env:C22_PRODUCER_EXPECTED_OWNER_TEXT = '<exact visible owner badge text for recipient>'
node scratch/G30-TASK02-OP-HOST-SESSION-RECEIPT-PRODUCER/producer.cjs --host-run
```

The host run writes one result under `runs/` and never launches Chrome. Public reader selectors for city name, owner, and treasury come from the pinned 7728 probe. The gameSessionId and PW selectors must identify real visible UI fields; no generated or synthetic session identifier is accepted. Current environment has no approved host flock/CDP receipt, so this package's host command is documented but not run here.
