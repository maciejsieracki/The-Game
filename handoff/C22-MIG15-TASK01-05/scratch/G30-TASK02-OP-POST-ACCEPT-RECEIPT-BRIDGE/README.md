# C22/MIG15/TASK02/G30/OP/POST-ACCEPT-RECEIPT-BRIDGE/01

This separate post-accept bridge consumes the pre-click receipt from bridge 7771 and the accepted result from the existing 7728 probe. It does not alter either input, does not call the offer resolver, and reuses 7728's pinned public `visibleText` reader through source-only interop rather than duplicating its DOM reader. It reads the current public city name, owner badge, and treasury with that reader, plus a fixture-provided visible PW total needed for the requested price-delta check.

## Offline checks

```powershell
node scratch/G30-TASK02-OP-POST-ACCEPT-RECEIPT-BRIDGE/post-accept.test.cjs
node scratch/G30-TASK02-OP-POST-ACCEPT-RECEIPT-BRIDGE/post-accept.cjs --contract-check
```

The synthetic positive receipt checks exact owner, absolute PW delta, city, price, offer, and same-game-session binding. Negative owner/PW/session/offer receipts block. The test also verifies that the current 7728 result shape is BLOCK because it has no accepted flag, offer ID, game session ID, recipient, accepted PW price, or before/after PW values. No positive runtime or product claim follows from synthetic data.

## Host command

Run only against the existing approved host Chrome while the shared flock is held. Do not rerun an acceptance action or replay an UNKNOWN result.

```powershell
$env:CFBE_HOST_FLOCK_HELD = '1'
$env:C22_POST_ACCEPT_BRIDGE_RECEIPT = '<bridge 7771 PRECLICK_BOUND result.json>'
$env:C22_POST_ACCEPT_CONTROL_RECEIPT = '<existing 7728 accepted control result.json>'
$env:C22_POST_ACCEPT_ACTIVE_PLAYER_SELECTOR = '<public visible active-seat label selector>'
$env:C22_POST_ACCEPT_EXPECTED_OWNER_TEXT = '<exact visible recipient owner badge text>'
$env:C22_POST_ACCEPT_PW_SELECTOR = '<public visible PW total selector>'
$env:CFBE_CDP_ENDPOINT = 'http://127.0.0.1:9222'
node scratch/G30-TASK02-OP-POST-ACCEPT-RECEIPT-BRIDGE/post-accept.cjs --host-run
```

The bridge requires matching non-UNKNOWN game-session IDs and exact page URL/offer/city/recipient/accepted-price fields in both receipts. Current 7771 and 7728 artifacts do not expose those fields, so the real input pair remains BLOCK until a keyed receipt with those facts exists. The native Codex session and game turn are recorded as UNKNOWN when the host does not expose them. Chrome is attached through CDP only; no launch or acceptance click is performed.
