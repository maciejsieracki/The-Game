# G41 TASK03 defense — cause conflict follow-up

## Verdict

**OFFLINE DEFENSE FIX PASS. Runtime and product qualification: BLOCK / not run.** Both independently identified conflict cases now return `BLOCK`. Existing ordinary refusal and exact-boundary expiry regressions still pass. No Chrome or host runtime was used; no product files were changed.

## Changes

The isolated working copy first cross-checks `expiresAtTurn` against an exact turn parsed from visible `deadlineText`; missing or contradictory text blocks classification. It also checks for simultaneous confirmed rejection and explicit war-return evidence before returning `WAR_RETURN`; that conflicting combination now blocks. A war return without a rejection signal remains `WAR_RETURN`.

## Verification

- Verified each artifact pin in OP seq 8577–8585 and EVAL seq 8634–8636 against the read-only SQLite ledger; all report `MATCH` in `source-pin-verification.txt`. EVAL seq 8633 records the two known conflicts; seq 8637 records completed EVAL status.
- `node --check refusal-cause-fix.cjs`: passed.
- `node test-cause-conflicts.cjs`: `CAUSE_FIX_INDEPENDENT_CHECKS_PASS`, 10 cases, no findings. It preserves seq 8634's ordinary refusal and exact one-turn expiration cases and checks each conflict returns `BLOCK`.
- `node refusal-cause-fix.cjs --offline-test`: `OFFLINE_PASS`, 10 checks.
- The unmodified EVAL probe output is preserved as `baseline-8634-output.json`; it shows both original conflicts before the local fix.
- `replayed-eval-output.json` is a fresh replay against the original OP artifact and reproduces the same two findings.

## Limits

These are synthetic public-state checks only. The numeric/text mismatch is a contract-level synthetic input; the normal reader derives both values from the same UI text. Frozen HTML has no literal exact deadline phrase, so visible expiry copy compatibility is still unverified. No live or product PASS is inferred.

## Artifacts

- `refusal-cause-fix.cjs` — isolated follow-up implementation.
- `test-cause-conflicts.cjs` — retained regressions plus both conflict cases and positive war-return control.
- `cause-conflict-output.json`, `offline-output.json` — test output.
- `evidence-8634-independent-eval.cjs`, `evidence-8635-independent-output.json`, `evidence-8636-result.md` — preserved EVAL inputs.
- `baseline-8634-output.json`, `replayed-eval-output.json` — original conflict output and fresh replay before the fix.
- `source-pin-verification.txt` — OP/EVAL ledger pin verification.
- `HOST.md` — offline run notes and limits.
- `SHA256SUMS.txt` — artifact byte counts and SHA-256 values.
