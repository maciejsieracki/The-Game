# G41 TASK03 OP — refusal cause fix

## Verdict

**OFFLINE IMPLEMENTATION PASS. Live and product qualification: BLOCK / not run.** The observer now distinguishes public rejection, exact-boundary expiration, and explicit public war return. It blocks a disappearance when the public inputs leave its cause ambiguous. No Chrome or host runtime was used; no product files were changed.

## Input and change

Implemented in an isolated copy of G39 TASK03 producer seq 8427, against the frozen `cfbe3ae0` build reference. The prior G40 evidence was seq 8506 (`independent-check.cjs`), 8507 (`independent-output.json`), and 8508 (`RESULT.md`); rerunning seq 8506 still reproduces the original findings against the pinned source. Their exact paths, sizes, and SHA-256 values are included in `SHA256SUMS.txt`.

The classifier returns `REFUSAL` only for confirmed reject click + unchanged turn/war + a future exact public expiry turn. It returns `EXPIRATION` only when the offer disappears on its exact stated public expiry turn after one turn boundary. It returns `WAR_RETURN` only for an explicitly marked public peace-to-war transition. Early/late/ambiguous removals, unmarked war changes, and conflicting signals return `BLOCK`.

## Verification

- `node --check refusal-cause-fix.cjs`: passed.
- `node refusal-cause-fix.cjs --offline-test`: `OFFLINE_PASS`, 10 checks.
- `node test-refusal-cause.cjs`: `CAUSE_CLASSIFICATION_TESTS_PASS`, 8 cases including before/on/after boundary, same-turn ambiguous disappearance, and conflicting/ambiguous war causes.
- The saved `red-8507-contract.cjs` fails on the unmodified 8427 source as expected: its first assertion catches the prior false-positive `OBSERVED` for a removal before the stated expiry boundary.
- `node evidence-8507-independent-check.cjs`: `EVAL_FINDINGS_REPRODUCED` against the original pinned G39 source.
- All runs were local Node synthetic/offline checks; no UI selectors or runtime effects were exercised.

## Limits

The only expiry text parsed is the exact public form `wygasa z końcem T<number>`. If the actual build uses other copy, the adapter blocks. A host-supplied war-return event must be grounded in an explicit public observation. This does not establish backend state, a live game result, or product PASS.

## Artifacts

- `refusal-cause-fix.cjs` — implementation.
- `test-refusal-cause.cjs` — regression suite.
- `red-8507-contract.cjs`, `red-8507-output.txt` — red baseline contract and captured failure against the unmodified producer.
- `offline-output.json`, `cause-test-output.json` — outputs.
- `evidence-8507-independent-check.cjs`, `evidence-8507-output.json` — preserved prior EVAL script and reproduction.
- `HOST.md` — integration and limits.
- `RESULT.md` — this report.

Exact byte counts and SHA-256 pins are in `SHA256SUMS.txt`.
