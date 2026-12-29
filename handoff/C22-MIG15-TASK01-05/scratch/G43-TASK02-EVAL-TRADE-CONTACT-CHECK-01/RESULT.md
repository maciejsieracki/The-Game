# Independent trade contact and basket check

Key: `C22/MIG15/TASK02/G43/EVAL/TRADE-CONTACT-CHECK/01`

## Result

**PASS for offline candidate byte and source mechanism review. Host basket UI remains unqualified.** No browser was used, no offer was opened or sent by this evaluator, no OP artifact was edited, and no UI PASS is claimed.

The candidate `scratch/host-13871-b/gra/dist/index.html` is exactly 21,659,280 bytes with SHA-256 `914ae4662b9858a8b31fe9da1c567d4bec8c64f586fcf749926603cf627ea89a`. Its `gra/src/main.ts` and `gra/src/ui/interHumanDiplomacyHud.ts` match the OP copies after CR-byte normalization; the audience and trade basket TypeScript sources match the OP copies byte-for-byte.

The built `nVt` guard requires the active sender to equal the captured sender, sender and recipient to be distinct members of `humanOwnerIds`, and recipient to be in the current sender's discovered-contact set. The callback also rejects a stale target unless it is the current next human seat before opening the public diplomacy audience. Audience state independently rechecks discovered contact. The code has a distinct established-contact set, surfaced in audience relation state and used by `tradeContactBetween`; this is a second relation condition, not an extra direct condition inside `nVt`.

The actual basket container selector is `.civ-diplo-basket`, inside `.civ-diplo-basket-overlay`. In the audience, trade action id `14` follows the `button[data-aid]` handler into `showTradeBasketModal`. `.cdb-submit` is the proposal action and `.cdb-cancel` closes the modal. Prior host evidence `scratch/host-13871-ui-b/result.json` says `TWO_HUMAN_DIPLOMACY_OPEN_BEFORE_OFFER`, records the open interhuman toolbar stage, `baskets: []`, and `offerClicked: false`; it does not demonstrate a basket. The preview script constructs static HTML and is not application-host evidence.

## Safe host test prerequisites

A later host-only check should use a disposable seeded two-human game with this exact candidate bundle, never a user save. Confirm distinct human seats, current sender `ME`, and recipient equal to the next human seat. Seed/confirm the recipient in the current sender's discovered-contact set and established-contact relation; for a reverse-direction check, confirm the reciprocal per-seat relation too. Wait for the map and turn state to stabilize and clear unrelated overlays. Open the interhuman diplomacy toolbar (`button[data-act="interhuman"]`), then its `button.ihd-open-trade` control; this only opens the audience. Click only the audience trade tile `button[data-aid="14"]`, then verify visible `.civ-diplo-basket-overlay .civ-diplo-basket` with dialog semantics. Stop before `.cdb-submit`; close with `.cdb-cancel`, make no turn/map action, save no state, and discard the disposable game. The existing host result is insufficient to satisfy these prerequisites because no basket was observed.

## Reproduction

Run `node scratch/G43-TASK02-EVAL-TRADE-CONTACT-CHECK-01/inspect-candidate.cjs` from the repository root. Captured output is `inspection.json`. Manifest pins evaluator inputs and outputs.
