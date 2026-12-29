C22/MIG15/TASK03/G43/OP/TURN-SNAPSHOT-GUARD/01

# Result â€” offline OP

**OFFLINE_PASS. Host/runtime and product qualification: not run.** Implemented the guard in a new, isolated copy of the full-state public reader. Existing G42 OP, defense, and independent EVAL artifacts were not edited.

## Finding and change

The prior reader called a first-match regular expression on the full body, then reduced `publicSnapshot.turnText` to that first marker. That allowed a visible `Tura 7 Â· Tura 8` to produce a READY state at Tura 7. The copied reader now collects every visible marker first. Zero markers or multiple distinct turn numbers return `BLOCK` before a reduced snapshot is emitted. A repeated identical marker is retained in `observedTurnMarkers` and maps to the one distinct current turn.

The copied reader is self-contained across the Playwright `page.evaluate` serialization boundary. It retains the full public audience, offer ID, label, details, deadline label, expiry turn, and war text fields. No host call was made.

## Verification

`node .\test-turn-snapshot-guard.cjs` returned `OFFLINE_PASS` with 8 passing cases:

- checked the frozen audience source's real incoming-row identity, `.da-meta`, and expiry-label template;
- exercised the serialized full-state reader;
- blocked contradictory `Tura 7` and `Tura 8` before snapshot reduction;
- blocked a missing turn and malformed expiry unit;
- accepted repeated identical turn markers;
- resolved T-1 countdown and T due-now labels to expiry turn 8, classified disappearance after T as `EXPIRATION`, and blocked removal before T+1;
- retained public war-return classification while keeping simultaneous confirmed rejection and war-return signals at `BLOCK`.

These are offline DOM-shaped and frozen-source checks, not a rendered runtime observation.

## Input pins

- Frozen source commit: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`.
- Source blobs: `gra/src/ui/diplomacyAudience.ts` `2540f504c5a5aad8932304eab1b8a08dd3610014`; `gra/src/main.ts` `f12b03f9613eb4487666a18c196b63fa9589b14c`; `gra/src/game/diplomacy-proposals.ts` `8f249e3a65088ef6854f07b88eacdf62e12ecbda`.
- Static build pin documented by prior G42 input: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Preserved event-9049 OP input remains at `scratch/G42-TASK03-OP-PUBLIC-EXPIRY-INPUT-01/public-expiry-input.cjs`, 9,086 bytes, SHA-256 `586f0b0bdb01852fce0946c87dbcb8a23cea2bc31c04ebaaca15bfd2509d6e8e`.
- Preserved event-9065 independent bridge EVAL remains at `scratch/G42-TASK03-EVAL-BRIDGE-CHECK-01/independent-bridge-eval.cjs`, 8,579 bytes, SHA-256 `23866141aee495bfa0d0c79724f5f54fa224e5a2fd5b5ab7ab468c7fae4f4a38`. Its saved finding is that the earlier full-state page reader discarded a contradictory second turn marker before the bridge could check it. Its artifacts were not changed.

## Deliverables

- `turn-snapshot-guard.cjs` â€” separate patched public reader export.
- `test-turn-snapshot-guard.cjs` â€” offline tests and negative cases.
- `README.md` â€” offline and later read-only host-use instructions.
- `frozen-diplomacyAudience.ts` â€” source fixture copied from the frozen source commit for template checks.
- `baseline-adapted-reader.cjs`, `adapted-refusal-cause-fix.cjs`, `public-expiry-input.cjs`, `relative-expiry-bridge.cjs` â€” unmodified copies of prior inputs, kept local to this isolated artifact.
- `offline-output.json` â€” captured test output.
- `SHA256SUMS.txt` â€” sizes and SHA-256 pins for this directory's deliverables.

