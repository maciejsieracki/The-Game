# C22/MIG15/TASK01/G43/OP/ACTIVE-OFFER-CONTEXT/01

## Scope

This isolated scratch deliverable starts from tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`, applies the exact 9403 offer identity patch, and adds a small follow-up patch to the diplomacy audience producer. It does not modify The-Game, its build, or any running product.

## Result

**PATCH_READY_OFFLINE.** The pinned 9403 patch already gives the selected paid truce-end offer a real inbox ID, parties, payer, amount, currency, offer turn, and terms revision in the modal. The source comparison found two missing public audience fields: active owner ID and visible current turn. `active-offer-context.patch` sources the owner from `ME()` and publishes it on the active-player card, publishes the existing real `turn` on the audience container, and invalidates pending modal context on hotseat and turn transitions. Existing inbox filtering still emits only the current audience's pending offers addressed to the active seat; no additional offers or IDs are synthesized.

The RED/GREEN tests call the copied seq9499 `observeCallerPage` reader using a fixture DOM shaped from the actual producer attributes. Before this follow-up, the reader blocks with `DIPLOMACY_VIEW_ACTIVE_OWNER_ID_MISSING`. After it, binding succeeds for the exact selected ID among two similar visible offers. Other tested cases block missing selection, URL substitution, active-player substitution, and an offer past its turn. `git apply --check` passed for the follow-up patch on the isolated post-9403 source fixture.

This is offline producer/reader coverage. It does not run the game or a browser, and therefore does not claim a live rendered page result.

## Main artifacts

- `active-offer-context.patch`: minimal follow-up diff against the post-9403 source fixture.
- `producer-reader-tests.cjs`: RED/GREEN source-backed tests against the copied reader.
- `inputs/public-offer-identity.patch` and `inputs/offer-page-reader.cjs`: exact pinned task inputs.
- `cfbe3ae0-gra.zip`: complete `gra` source subtree archived directly from the requested tree.
- `SHA256SUMS.txt`: exact byte sizes and SHA-256 pins.
