# C22/MIG15/TASK02/G41/OP/HOTSEAT-OFFER-ENTRY/01

Host entry for the frozen CFBE build. The host command connects to an already authorized Chrome CDP endpoint and follows the public startup wizard previously recorded in `scratch/G30-host-ui-14.cjs`: start, configure, select first civilization, enable hot-seat, select player two and start. It then opens diplomacy, looks for the configured second human, opens that audience, enters the gold tribute action, fills a public gold amount and reads the pre-send basket. It stops before the basket send/commit control. No game-private globals or state APIs are used.

## Offline check

`node scratch/G41-TASK02-OP-HOTSEAT-OFFER-ENTRY-01/entry.cjs --offline-check`

This verifies the four frozen build pins and the first-unavailable diagnostic helper. It does not launch a browser or claim a product UI result.

## Authorized host invocation

Run only under the authorized host's existing flock and disposable copy. Required environment: `C22_HOST_FLOCK_HELD=1`, `C22_DISPOSABLE_COPY_ID`, and `C22_CDP_ENDPOINT`. Optional: `C22_SECOND_PLAYER_NAME` (default `Romans`), `C22_GOLD_AMOUNT` (default `10`), `C22_BUILD_DIR`, and `C22_PLAYWRIGHT_MODULE`.

`node scratch/G41-TASK02-OP-HOTSEAT-OFFER-ENTRY-01/entry.cjs --host-run`

This package has not been run against Chrome. The first missing, hidden, ambiguous or disabled control is reported as `firstUnavailableControl`; a BLOCK is evidence of that first observed boundary, not a feature verdict. The send control is only inspected and never clicked.

## Scope and known template limitation

Prior public evidence confirms setup through selecting player two and starting a game, but does not establish that the diplomacy screen exposes a row for the second human or that gold action `data-aid="8"` opens a gold amount basket. The entry treats either difference as a reported first unavailable control. Those controls are candidate public selectors pending the authorized host run; no success is claimed here.
