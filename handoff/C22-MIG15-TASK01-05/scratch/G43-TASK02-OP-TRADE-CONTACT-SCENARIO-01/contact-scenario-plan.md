# G43 Task02 trade contact and basket scenario — offline BLOCK

**Status:** `BLOCK_CANDIDATE_UNAVAILABLE; SOURCE_ROUTE_CONDITIONAL; NO_LIVE_ACTION`. P8 HOLD; workflow STOP.

## Exact blocker

The requested candidate `914ae4662b9858a8b31fe9da1c567d4bec8c64f586fcf749926603cf627ea89a` is not present in the local `The-Game` Git object store: `git -C The-Game cat-file -t <candidate>` exits 128 with “Not a valid object name”. The known frozen cfbe value is available locally as a **tree** object, not as the requested candidate. No fetch, browser, host, or product action was attempted. Therefore this package cannot claim that candidate has the OP trade route or prescribe an unqualified live action on it.

## What the pinned OP and host evidence establish

The independent native readback of seq 13878–13880 records the prior OP result as `PASS_OFFLINE_PATCH_AND_WRAPPER; UI UNQUALIFIED`, its final answer, and native completion. The OP package pins the frozen source main blob at SHA-256 `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7` and contains the offline route patch.

The host result `scratch/host-13871-ui-b/result.json` is 4,322 bytes with SHA-256 `9b8991d05884e59322b31edd44a892f5e601b46ed77493c50d5f726344f19af3`. It records the two human seats (Grecy and Rzymianie), a stable uncovered full map and visible `TURA 1`, the interhuman diplomacy HUD, and a visible/enabled offer control. It records `clicked: true`, `baskets: []`, and `offerClicked`, `sendClicked`, `commitClicked`, `mapClicked`, and `turnChanged` all false. This proves the HUD was open and no basket was opened in that run; it does not prove a basket could open on the requested candidate.

## Source-backed conditional route and exact host steps

The OP-pinned patched source gives this public path, if and only if the requested candidate is independently made available and confirmed to match that source contract:

1. Keep the two-human session at the already evidenced stable, uncovered map. Do not click the map or end/change a turn.
2. Open the public interhuman diplomacy toolbar (`button[data-act="interhuman"]`). Verify the visible `Dyplomacja między fotelami` heading and the target seat label.
3. Verify the visible/enabled `.ihd-open-trade` button labelled `Otwórz negocjacje handlowe`. The pinned callback requires the captured sender still equals `ME()`, the recipient remains `nextHumanSeat`, both are human seats, and the recipient is in `getDiplomaticContacts()`. If any guard fails or a hint appears, stop and report that exact block; do not override it or use private/test hooks.
4. Click `.ihd-open-trade` once. Wait for the public diplomacy audience to appear for the intended recipient. The public audience state returns no page when the recipient is not in `getDiplomaticContacts()` and exposes `contactEstablished` separately.
5. In that audience, confirm the `Umowa wymiany` action is visibly enabled, then click `button[data-aid="14"]` once. The existing public listener routes action `14` through `showTradeBasketModal`; the expected basket root is `.civ-diplo-basket-overlay`. This click only opens the basket. Stop with the basket open and report visible sender/recipient and contact evidence. Do not click its submit/send control.

The visible-map discovery set and formal diplomatic-contact set are separate in the source: `getDiplomaticContacts()` is the discovered-owner set; trade itself requires established contact, and the audience exposes `contactEstablished`. The route must stop if either the open-trade guard or the trade action's enabled/contact state does not pass. This run's host result does not contain a contact-state assertion, so no established contact is claimed here.

## Verification boundaries

`node check.cjs` is an offline, read-only package verifier. It checks copied host/source pins and local candidate object availability. This package did not run EVAL, patch source, use a browser or host, click the map, change turns, send an offer, or modify product/saves. The only approved conclusion is the candidate-specific block above plus the conditional route from the independently pinned prior OP source.
