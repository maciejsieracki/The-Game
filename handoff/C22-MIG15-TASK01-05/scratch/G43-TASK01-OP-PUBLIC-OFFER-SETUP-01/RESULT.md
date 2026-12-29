# C22/MIG15/TASK01/G43/OP/PUBLIC-OFFER-SETUP/01

## Result

`PASS_STATIC_SOURCE_TRACE / BLOCK_RUNTIME_PAGE_NOT_SUPPLIED`

Prepared `public-offer-setup-reader.cjs` for a caller-provided `existingPage`. It reads only the visible public DOM and exact URL through Playwright's evaluate callback. It checks audience, publicly rendered active owner ID, turn, counterpart name, action 8 availability, already-open basket, tribute mode, amount, and pre-send control. It never clicks, fills, opens a modal, or submits. It requires the caller's expected URL and active owner ID, so page or hotseat-seat substitution fails closed.

Negative tests pass for page substitution, active-owner substitution, ambiguous counterpart, disabled action, absent basket, demand instead of offer, synthetic ID, and the zero-mutation adapter contract. `source-contract.cjs` passes static trace and exact pin checks.

## Source trace

- The public diplomacy audience returns no state unless `getDiplomaticContacts().has(ownerId)`; the audience's `ownerId` is the selected counterpart. Source doesn't expose that counterpart's numeric ID in the audience DOM. It exposes the active owner on `.da-card.you[data-owner-id]` and current turn on `.civ-diplo-aud-box[data-current-turn]` in the patched candidate.
- Action 8 uses the negotiation basket. In peace, it uses the configured respect threshold. During war, it is blocked until the full-war peace timing gate passes, then it is only a one-shot reparations offer. The basket starts in `demand` mode; the user must select `offer` and provide an amount to reach the intended pre-send offer state.
- On public send, `handleNegotiatedProposal` builds a normal negotiation entry and `createNegotiation` assigns its separate `makeNegotiationId(...)` table ID. That action does not call the truce-end inbox producer and does not create `diplo-truce-end-*`.
- The real `diplo-truce-end-*` ID is created by `enqueueTruceEndOffer`, called from the distinct truce-end peace-lock path. Its inbox projection checks the real ID and recipient, and filters by active seat. Opening rechecks that the recipient is `ME()`, validates parties, turn, expiry, payer, amount, currency and terms revision; the modal callback compares the captured active owner and terms with live values. Seat-switch reads therefore only expose/accept the recipient's own item.
- `9403+9674` modal identity work applies to that later received truce-end item. It does not bind the ordinary pre-send tribute basket. The path has not been run: no `existingPage` or public inbox offer was supplied, and this work did not click send or create any game state.

## First missing action / limits

There is no authorized current `existingPage`, so the first runtime input missing is the caller's already-open public page plus its independently known selected hotseat owner ID and expected URL. If supplied at a diplomacy audience, the next public action required to reach a pre-send basket is selecting action 8; the basket then requires `offer` mode and an amount. The adapter intentionally only reports a basket if it is already open. Even after an ordinary tribute send, a separate truce-end event would still be needed to produce the ID expected by patches 9403/9674.

The built index contains modal identity markers, but the provided `result.json` is `BUILD_PASS_ONLY` and says `runtimeQualified:false`. No browser or runtime behavior is claimed. The hotseat entry README also records that a second-human public diplomacy row/action-8 basket was not established by its prior public evidence.

## Verification

```text
node negative-tests.cjs       PASS
node source-contract.cjs      PASS_STATIC_SOURCE_TRACE
```

Pinned files and inputs are listed in `SHA256SUMS.txt` and `artifact-pins.json`.
