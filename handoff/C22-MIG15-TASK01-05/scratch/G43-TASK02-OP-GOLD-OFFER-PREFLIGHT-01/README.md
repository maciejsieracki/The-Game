# Gold offer preflight (offline package; live NOT RUN)

Key: `C22/MIG15/TASK02/G43/OP/GOLD-OFFER-PREFLIGHT/01`

## Result

`BLOCK / NOT RUN LIVE`. The pinned 9726 host result is a two-human diplomacy page at `Dyplomacja między fotelami`, with a visible/enabled `.ihd-new-submit` offer control and recipient heading for Rzymianie. It does not report a `.civ-diplo-basket` trade form. This preflight does not open or replace the current page; absent the public form, it blocks. No authorized host/browser path was provided, so no live form values, balance, or send availability were read, and no UI qualification is claimed.

## Frozen public form contract

The exact file `frozen-diplomacyTradeBasket.ts` is copied from Git blob `cfbe3ae0d762634ad423cfb641ab46e4d3675f81:gra/src/ui/diplomacyTradeBasket.ts` (SHA-256 `05664c342e5af7ba79ea977d3ba04648b7a146b0941ef15a1d03ab001943318c`). It defines a give-side gold type chip as `.cdb-chip-typ[data-side="give"][data-value="zloto"]`; the give quantity is `input.cdb-qty[data-side="give"]`, generated with `min="1"`. The give column title is “My oddajemy (opcjonalnie)” (trade mode uses “Dodaj do oferty”), while the receive column is “Oni oddają (opcjonalnie)” / “Dodaj do kontrpropozycji”. The final `.cdb-submit` is the proposal submission control and is never invoked by this adapter.

The form markup does not render a public wallet/balance label or a gold input max. The balance is supplied internally as `ctx.playerSkarbiec` for later calculation. Therefore the runner requires an independently visible balance string and blocks when it cannot read one; it does not infer a balance from private state or the internal context. In the actual 9726 state the trade form is absent, so the exact required outcome is BLOCK.

## Offline checks

Run `node scratch/G43-TASK02-OP-GOLD-OFFER-PREFLIGHT-01/test.cjs`. This runs synthetic wrapper fixtures only; it is not evidence that the game renders these labels or qualifies the UI. Checks cover minimum amount 1, give direction, value readback, send-control availability, wrong party, zero/unknown balance, missing/hidden form, and submit never invoked.

`preflight.cjs` accepts a caller-owned Playwright page. It can click only the public “gold given” type chip and fill/read back its public form quantity. It only inspects the final send control. It never clicks `.cdb-submit`, maps, turns, or commit controls. It returns `BLOCK` when balance, party, direction, form uniqueness/visibility, or data are uncertain. The existing page must already be the basket and carry both expected party names in its visible title; no navigation/opening is performed.

## Provenance and scope

Pinned host report `input-9726-result.json`: 3533 bytes, SHA-256 `bdaf47356530603f92f5c0bbe346e0e5a21b89e75a72bb10b3d440b3a3b30cb5`. The related EVAL 9825 is `PASS_OFFLINE_VISIBLE_TURN_AND_GUARD_CHECKS; FIXTURE_ONLY; NO LIVE QUALIFICATION`; this package preserves that limitation. Frozen `main.ts` source hash supplied and verified in prior pinned work: `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`; no older mismatched hash is asserted. No host/browser/product actions, submit, map/turn change, commit, private state, or product edits were performed. P8 remains HOLD; workflow STOP.
