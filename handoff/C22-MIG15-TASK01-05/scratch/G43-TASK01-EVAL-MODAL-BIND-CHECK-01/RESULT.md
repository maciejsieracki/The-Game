# C22/MIG15/TASK01/G43/EVAL/MODAL-BIND-CHECK/01

## Verdict: BLOCK

Independent offline evaluation of reader seq9134 and its pinned tests/report/pins seq9135–9140 confirms that the frozen build has no shared stable inbox ID, amount field, or turn field in the decision modal. The frozen inbox row has a stable ID; the modal only renders title and detail. Therefore the actual template case correctly blocks.

The independent probes also found two fail-open cases in the reader's synthetic validator when a modal ID is supplied: (1) substituting both the row party and modal title passes even when the visible page player is a different party; (2) changing the single scalar turn from 8 to 9 passes because there are no independent row/modal turn keys to compare. Similar offers are distinguishable only if a shared ID exists, and the frozen template does not supply one. Amount/detail mismatch, wrong ID, duplicate row, ambiguous modal, and missing modal ID block.

No OP files or OP bytes were edited. No browser, Chrome, host, WSL, product, or runtime integration was used. This is a static/template and offline validator evaluation only; it is not game/runtime qualification. P8 remains HOLD.

## Checks

- `node --check independent-eval.cjs` passed.
- `node independent-eval.cjs` reported `BLOCK_READER_DOES_NOT_BIND_ALL_REQUIRED_IDENTITY_FIELDS` (expected nonzero result because party and turn substitutions fail open).
- The pinned build bytes matched: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- OP reader and original negative-test pins matched their published `SHA256SUMS.txt` entries.

## Scope

The test includes two text-similar offers, ID substitution, party substitution, amount substitution, turn substitution, duplicate rows, ambiguous modals, missing shared modal ID, and the real frozen template shape. Synthetic shared-ID controls demonstrate validator behavior only, not support in the frozen game.
