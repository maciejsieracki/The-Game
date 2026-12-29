# C22/MIG15/TASK01/G43/OP/TRUCE-END-HOST-SCENARIO/01

## Result

PASS_STATIC_SOURCE_TRACE / BLOCK_NO_PUBLIC_PAGE_OR_TRUCE_STATE

Prepared truce-end-dry-run.cjs against the pinned candidate source and public build. It reads only one caller-owned existing page URL and visible public DOM. No page was supplied, so the first runtime precondition is missing: an already-open public diplomacy view plus caller-recorded active human seat, target row ID/name, and public start-roster evidence that the target is AI. No real offer ID was observed or created.

The pure adapter tests pass for first-missing gates, target war gate, URL/active-seat mismatch, truce wait calculation, expiry due without an authentic public row, and zero mutations. Static source contract and exact input pins pass. Mocks are offline tests only, not game fixtures or runtime evidence.

## Public scenario

Source shows a concrete conditional route:

1. Use a public diplomacy row for a known AI counterpart and verify the row is at war. The public row carries the counterpart owner ID and cd-war marker.
2. Open that AI's public audience. Continue only if action 10 is visibly enabled (the source peace timing gate can lock it before enough full war turns).
3. Use action 10, select .cdb-chip-peacekind[data-kind="rozejm"], choose 5, 10, or 15 with .cdb-chip-truceturns[data-turns], and submit through the ordinary public negotiation flow. Continue only after a public AI acceptance; a rejection/counteroffer is a stop condition.
4. Confirm the audience publicly renders Rozejm do tury N and exposes the current turn. Keep the same human/AI pair and let normal public turn flow reach N.
5. On the exclusive expiry turn currentTurn >= truceUntilTurn, the per-turn truce tick can create an AI-to-human inbox offer. Rerun the adapter. Proceed only if the inbox visibly contains a matching real diplo-truce-end-* row and open control.

This is conditional because AI acceptance is not guaranteed by public source/UI evidence, and a due turn without a visible offer may indicate missing producer eligibility or an invalid price quote. The adapter reports that condition as a BLOCK; it will not synthesize an ID.

## Source findings

- An accepted public truce stores truceUntilTurn = startTurn + duration and the real initiating owner. Expiry is exclusive and is evaluated on the normal turn tick. The engine's hotseat loop covers primary human/AI and secondary human/AI pairs.
- At expiry, the event requires the pair still be in pokoj and a valid initiator/target. For a human/AI pair it enqueues an offer from the AI side to the human side. Missing initiator/target or a nonpositive/invalid quote returns to war instead of creating an offer.
- The ID is produced only by enqueueTruceEndOffer and then copied into truce metadata. Audience projection filters to the active recipient; opening and callbacks recheck the active owner and terms identity.
- Action 8 is not used. The pinned build receipt is build-only (runtimeQualified:false); no host/browser/runtime behavior is claimed.

## Verification

    node negative-tests.cjs      PASS
    node source-contract.cjs     PASS_STATIC_SOURCE_TRACE

Exact sizes and SHA-256 values are in SHA256SUMS.txt and artifact-pins.json.
