# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-01 — BLOCK

- Result UTC: 2026-12-28 19:04:56 UTC.
- Defense scope: empty queue labels, ambiguous queue/leader identities, expected active-city identity, and negative city/queue/leader swaps.
- Runtime: BLOCK. `--host-run` stopped before opening Chrome because the approved host lock was not confirmed. No host CDP endpoint or fixture expectations were available; no rendered product observation or active-city change occurred.
- Static pinned-build contract: PASS. The exact four source files matched expected byte counts and SHA-256 values; public city-list, queue-position, and general-button tokens exist.
- Serialized callback and negative controls: PASS in a fresh Node VM realm. The exact `page.evaluate` callback has zero Node closure dependencies. Eight validator negatives were rejected: swapped city/queue/leader expectations, swapped queue order, swapped leader, empty queue label, duplicate queue identity, duplicate leader identity, missing selected leader, and missing active-city identity.
- Visible identity rule: queue item identity is its visible unit label, which must be nonempty and unique in the queue. Leader identity is the visible general label, which must be nonempty and unique among visible leader choices. Position metadata or nonvisible `data-gen` cannot repair a missing/ambiguous visible label. Duplicate same-name queue entries therefore BLOCK.
- Active-city rule: the actual visible panel heading must exactly and uniquely match the expected city label. Host expectations must include exact ordered queue labels and selected leader labels for both cities; A and B queue sequences must differ.

## Commands

- `node --check scratch/G30-TASK05-OP-PROBE-DEFENSE-01/probe.cjs` — PASS.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-01/probe.cjs --callback-test` — PASS; eight negative cases rejected.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-01/probe.cjs --contract-check` — PASS; all build pins and public DOM source tokens verified.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-01/probe.cjs --host-run` — BLOCK at missing approved-host-lock prerequisite; did not connect to Chrome.

## Limits

No live public DOM or city switch was observed. Static markup proves only that these selector shapes are emitted by the pinned build. If the running DOM lacks a unique visible queue label, a unique visible leader label, or exact active-city heading, the host probe records BLOCK rather than inferring identity from hidden attributes.
