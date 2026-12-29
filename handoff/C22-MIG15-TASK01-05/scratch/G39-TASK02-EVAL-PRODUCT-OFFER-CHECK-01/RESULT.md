# G39 TASK02 independent EVAL — product offer check

## Verdict

**BLOCK for product offer acceptance qualification.** The pinned adapter is a useful fail-closed observer for a narrow visible single-row case, and its offline test passes. Its implementation does not prove recipient identity when the expected label is omitted, does not inspect deal semantics for duplicate gold or validate cession/trade terms, and does not compare post-action state to a baseline. No host/runtime behavior is qualified here.

## Exact input pins

SQLite `scratch/C22-MIGRATION-20261227.sqlite` events 8386 and 8387 are the latest G38 pins for `C22/MIG15/TASK02/G38/OP/PRODUCT-OFFER-OBSERVATION/01` (the event details mark each `supersedes_prior_pin=true`):

| Event | Artifact | Bytes | SHA-256 | Verification |
|---|---|---:|---|---|
| 8386 | `scratch/G38-TASK02-OP-PRODUCT-OFFER-OBSERVATION-01/product-offer-observation.cjs` | 8728 | `06791CE240D7A89A0725F541F2CB799298D0A2F8E531FCFA69A4B30592B68500` | local bytes match SQLite |
| 8387 | `scratch/G38-TASK02-OP-PRODUCT-OFFER-OBSERVATION-01/offline-test.cjs` | 3267 | `C723A6452267764B7C05DBF26F35C9F4289F8BB026F89D01D030B2C1ABBF7BC4` | local bytes match SQLite |

Source context was read from frozen tree `cfbe3ae0`, principally `gra/src/ui/diplomacyAudience.ts`. The frozen build used by the pinned test is `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6D5853D1CA02C34CE524687D13D26909B6AAF8500458E10E8D58FC0186E76C26` (also recorded in `build.log`).

## Findings against the real DOM/source contract

- **Recipient:** the actual source renders a `.da-card.them` with `.da-civname`; the observer reads that label and compares it only when `expected.counterpartyLabel` is truthy. The record validator likewise permits the expected label to be omitted. Reproduction: an offer record naming Celtowie returns READY with only `{offerId}` expected. Supplying an expected label of Grecy correctly blocks. Offer row ID is checked, but it does not bind that row to a required expected recipient identity.
- **Duplicate gold:** deal detail is returned as opaque text. Neither `validateOfferRecord` nor `inspectVisibleContract` parses gold amounts or duplicate terms. Reproduction: `10¤ + 10¤; cesja miasta; wymiana żelaza` returns READY for a matching ID and player.
- **Cession and trade:** `readVisibleState` classifies text with broad keyword regexes (`cesj|miast|terytori`, `handel|wymian|surowiec|traktat`). It does not assert transfer direction, exact quantity, city identity/ownership, or a before/after ledger delta. The source's package-level `accept-package` button acts on the whole actionable package. The observer blocks unless exactly one visible non-inbox negotiation row exists, a conservative restriction that avoids ambiguity but leaves multi-row package behavior unqualified.
- **Observation vs state change:** `readVisibleState` returns `REREAD` plus visible text/signals and has no state-delta field. `acceptAndObserve` clicks the package button, waits only until the target pending row disappears, and returns `OBSERVED`; it does not require gold, cession, or trade state to change. Its note explicitly says this is not a runtime PASS, but consumers still must not interpret `OBSERVED` or `REREAD` as proof that the deal settled. An independent mocked page check reproduced `OBSERVED` with the same post-action visible state.

## Offline checks

- Ran pinned `offline-test.cjs`: `OFFLINE_NEGATIVE_TESTS_OK`. It verifies build-string presence, callback serialization shape, and record-level missing/mismatched ID/player/detail cases. It does not execute the DOM callback against a DOM or exercise `acceptAndObserve`.
- Ran independent `eval-checks.cjs`: `EVAL_FINDINGS_REPRODUCED` for optional recipient identity, duplicate/mixed terms accepted as opaque text, and `OBSERVED` returned with unchanged post-action state.
- No Chrome, WSL, game runtime, LIVE action, or product/OP artifact modification was used. This is static/offline qualification only; browser integration, game accounting, actual recipient routing, settlement, and DOM behavior in a running host remain unverified.

## EVAL artifacts

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `eval-checks.cjs` | see final keyed RESULT message | see final keyed RESULT message |
| `RESULT.md` | see final keyed RESULT message | see final keyed RESULT message |
