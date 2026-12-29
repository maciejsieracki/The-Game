# C22/MIG15/TASK02/G30/OP/ACCEPT-BALANCE-CESSION/01

**Status: SCENARIO READY FOR HOST REVIEW; RUNTIME BLOCK / NOT RUN.**

## Scope and non-duplication

This add-on targets one narrow gap: whether an accepted cession remains a single committed state change after save/readback, including the gold/resource ledger and a naturally observed repeated application. It does not claim another first-acceptance test.

Reviewed the existing host-ready `scratch/MIG15-CFBE/TASK02/README.md` and the R4 TASK17 contract/evaluation. Existing TASK02 already covers normal visible acceptance of one trade and one cession, immediate owner/resource/gold deltas, exactly-one trade ledger entry, and save/readback when the observer exposes proof. TASK17 already specifies cession ownership plus protected-capital behavior, and trade stale-callback idempotence. Those cases are not repeated here. This scenario adds the combined post-readback cession/balance invariant and asks for a real naturally occurring duplicate application observation after persistence.

## Preconditions

- Use only the already approved host Chrome through its host CDP endpoint; this document does not start Chrome or perform a runtime attempt.
- Pin and record the actual build, candidate tree, source/runner/dependency byte lengths and SHA-256 before execution. Stop BLOCK if those identities cannot be established or do not match the host package selected by the coordinator.
- Use a fixture with one non-capital eligible city, a distinct recipient, one exact cession inbox proposal identity/revision, and enough balance/resources to make the actual transaction observable. Capture unrelated sibling city, deal and inbox IDs as controls.
- The read-only production observer must expose before/after snapshots, production resolver events, transaction ledger, city ownership, balances/resources, and a real save/readback proof tied to the same build and fixture. Do not synthesize a resolver call, retry, ledger row, or readback.

## Procedure

1. Capture the full baseline snapshot `S0`: proposal ID/revision, city ID and owner, recipient, capital/control city IDs, all relevant owner balances/resources, transfer ledger, and sibling/control records.
2. Use the normal visible UI exactly once to accept the eligible cession. Capture resolver event identity/action and resulting snapshot `S1`.
3. Save and reload through the product's supported path. Capture the observer's actual readback snapshot `S2`, tied to the saved state and same build/fixture.
4. If, and only if, the production application naturally records a second application/retry of the same proposal identity after readback, capture that event and snapshot `S3`. Do not manufacture a duplicate callback or click a fabricated/stale control. If no natural second application can be observed, mark the double-application assertion BLOCK (not PASS).

## Assertions

- **A1 — first acceptance:** the visible UI action resolves the exact proposal ID/revision with `action=accept`; the selected city changes from original owner to recipient exactly once.
- **A2 — accounting conservation:** per-owner gold and resource balances plus the production transfer ledger show the actual cession settlement exactly once. Record each delta and ledger transaction ID; reject missing, duplicate, or unrelated transfers. If cession has no balance/resource settlement in this production contract, report that field as not applicable only with an explicit production observation; do not infer zero from absent data.
- **A3 — readback:** `S2` preserves the accepted city owner, resulting balances/resources, and exactly-one transaction identity from `S1`; the proposal is no longer actionable. Sibling/control records are unchanged.
- **A4 — repeat idempotence:** when a genuine production retry/second resolver event is observed, it is for the same proposal ID/revision and does not change owner, balance/resource totals, ledger count, or sibling state from `S2`. A second charge/credit or any second ownership transfer is FAIL. No genuine second event means BLOCK / NOT OBSERVED.
- **A5 — capital guard:** not evaluated here; existing TASK17 `C-CESSION` is its designated coverage. Do not fold that separate negative branch into this result.

## Verdict and evidence

PASS requires A1–A3 and an observed genuine repeat satisfying A4. An executed contradictory delta is FAIL. Missing host observer, required fields, readback proof, or a genuine repeat is BLOCK with exact assertion IDs. Keep this result separate from the existing TASK02 and TASK17 verdicts; it cannot upgrade their runtime status or any release/P8 gate.

For a future host run retain the immutable run record: build/tree pins, input hashes/lengths, fixture IDs, S0–S3 snapshots, production event and ledger IDs, observed deltas, readback identity, verdict, exit code, and known host/game session and turn IDs (write `UNKNOWN` if unavailable). No host session or game turn was opened for this scenario; IDs are UNKNOWN.

## Current execution record

- Review action: compared existing TASK02 and R4 TASK17 scenario/evaluation coverage; no product/browser/runtime action performed.
- Runtime: **BLOCK / NOT RUN**. The production observer, runtime fixture, save/readback, and natural repeat event were not available to this task.
- Session ID / game session ID / turn ID: **UNKNOWN**.
