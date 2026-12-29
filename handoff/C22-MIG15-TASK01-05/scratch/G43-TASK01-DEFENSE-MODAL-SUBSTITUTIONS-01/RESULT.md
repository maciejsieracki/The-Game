# C22/MIG15/TASK01/G43/DEFENSE/MODAL-SUBSTITUTIONS/01

## Result

**BLOCK_NO_SHARED_MODAL_ID_OR_TURN_ANCHORS.** The pinned EVAL's “before” record reports two fail-open cases in the original validator: paired party substitution and scalar-turn substitution returned `PASS_READ_ONLY_BINDING` under its synthetic shared-ID controls. This follow-up did not replay those controls or provide a modal ID.

The new offline guards reject party substitutions against an independent party anchor, reject a scalar turn without independent selected-entry and modal turn anchors, and reject a scalar turn that disagrees with those anchors. The real frozen template supplies none of the required shared modal ID, structured amount, or modal turn fields, so the concrete result remains BLOCK. No PASS or runtime qualification is claimed.

## Validation

- `node --check modal-substitution-guard.cjs` — passed.
- `node --check negative-tests.cjs` — passed.
- `node negative-tests.cjs` — all “before” reference and “after” negative cases recorded BLOCK; output: `offline-check.json`.
- Exact prior OP and EVAL files and the frozen build were rehashed before evaluation.
- Offline only: no browser, host, runtime, or product action.
- Prior OP/EVAL outputs were not modified.

## Pins

Input and delivered artifact sizes and SHA-256 values are in `SHA256SUMS.txt`. Input artifact pins are also present in `offline-check.json`.
