# G43 TASK01 — two-entry offer fixture design

Status: BLOCK on the required authentic two-entry input. This document is a test contract only; it is not evidence that the game or adapter passed.

## Pinned source

- Local source tree: `The-Game` Git tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81` (confirmed as object type `tree`; no fetch and no checkout mutation).
- Blob pins for the inspected source are in `source-pins.txt`.
- Relevant behavior: `diplomacy-proposals.ts` creates a pending negotiation with an actual `id`, proposer/responder owner IDs, action, payload, awaiting owner, round, turn window and source. `diplomacyAudience.ts` renders the row id into each card action and forwards that id for accept/reject. `main.ts` resolves/rejects by `findIndex(n => n.id === negotiationId)` and mutates/removes that selected entry.
- The pinned `diplo-truce-live-test.cjs` describes a civTest scenario whose test hooks do not expose the inbox entry, and its shown setup uses one AI opponent. It is not a two-authentic-entry fixture. The pinned `diplo-peace-offer-dedup-one-active-test.cjs` is a table simulation that calls `createNegotiation`; it is not an official scenario or runtime inbox observation.

## Scenario inspection

I found no authorized local official scenario artifact in the pinned source tree that demonstrates two simultaneously actionable, authentic, similar incoming offers in the player's inbox. The inspected official source tests either exercise synthetic in-memory table entries or a single-opponent live civTest flow. Neither can supply actual inbox IDs and two visible row-to-entry bindings. Do not treat either as the requested fixture.

First missing prerequisite: an authorized local official scenario/build observation, with provenance and content pin, showing two simultaneously actionable similar incoming inbox rows and their actual distinct negotiation IDs, owner pair, action/payload, awaiting owner, round, and current/expiry turn. No private save is requested or touched.

## Test contract once prerequisite is supplied

Precondition: use only the two actual rows and IDs from the authorized scenario. Capture an immutable before snapshot of both negotiations and the relevant pair state (war/truce/treaty/ledger fields applicable to their actual action). The rows must be similar enough to be confusable, but their authentic IDs must be distinct. Bind each rendered card/button to the same entry ID and capture displayed proposer, responder, action, terms, and turn/expiry context.

1. Wrong-entry/wrong-action negative: invoke the decision control for row A while deliberately supplying row B's actual ID, then separately try a missing/stale ID. The adapter must either reject the ID/row binding before dispatch or produce an explicit blocked result. It must not resolve or reject either entry, apply any proposal outcome, change either entry's owner/action/payload/round/expiry, or mutate the relevant pair state. If the public path cannot distinguish the mismatch, classify BLOCK; do not infer safety from a disabled UI control.
2. Correct-entry positive contract (not a PASS claim): invoke the selected action using its own exact row ID and context. Only that ID may be consumed/resolved; the sibling entry must remain byte-for-byte equivalent in the captured fields and still point to its own row. The intended outcome must match the selected actual terms and responder. A second dispatch using the consumed ID must be an inert rejection; it must not consume the sibling.
3. Cross-binding negatives: swap the two actual IDs while retaining row labels, then independently alter one bound owner, action/terms, or turn snapshot. Each disagreement must block before mutation. Missing or non-unique IDs block. Verify both rows and state again after every negative.
4. Evidence required: before/after snapshots, selected IDs as observed (redacted only if the authorized scenario requires), visible row-to-ID mapping, action result, and hashes of the scenario observation and test artifact. A synthetic fixture may be used for offline unit-test coverage only if separately authorized, but cannot satisfy this runtime scenario requirement.

No product code, adapter, workflow, P8, browser/host, or save state was changed or used.
