# G42 TASK03 EVAL â€” public expiry check

**Verdict: BLOCK for compatibility with the frozen G41 refusal/expiry classifier; PASS for the standalone offline public-label parser checks. No host/runtime or game qualification was performed.**

## Exact inputs

- G42 OP event 8831 parser: `scratch/G42-TASK03-OP-PUBLIC-EXPIRY-INPUT-01/public-expiry-input.cjs`, 9,086 bytes, SHA-256 `586f0b0bdb01852fce0946c87dbcb8a23cea2bc31c04ebaaca15bfd2509d6e8e`. Direct file hash matches the event pin supplied for this evaluation.
- Frozen baseline: tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`; local build `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Historical G41 defense event 8672: `scratch/G41-TASK03-DEFENSE-CAUSE-CONFLICT-01/refusal-cause-fix.cjs`, 11,619 bytes, SHA-256 `8addc95bedeb23b2106ebcc9d0c8427fed251d06d5353b5b2db076308283581c`.

## Independent findings

The standalone evaluator re-ran against the exact pinned G42 parser. It passed seven checks: due-now, singular and plural countdown arithmetic, post-boundary omission, wrong-unit rejection, zero-countdown rejection, and safe-integer overflow rejection. The captured output is in `independent-output.json`.

The pinned build contains the renderer form `wygasa w tej turze` for nonpositive `expiresInTurns`, `wygasa za N turÄ™/tur` for positive counts, and optional `runda R/M Â· ` prefix. It computes the count as `Math.max(0, expiresTurn - currentTurn)`. The pinned build also contains the validity check `if (e.turn > n.expiresTurn)`, which removes entries after the deadline. Together with that boundary, the parser's mapping to `currentTurn + remainingTurns` is consistent: one turn before and on the deadline resolve to the same turn; the next state omits the row. The pinned source/build evidence contains no absolute deadline phrase in this renderer.

The G42 result cannot be fed directly into the historical G41 classifier: G41 `parseDeadlineTurn` accepts only an absolute `wygasa z koĹ„cem T<number>` phrase and returns null for all three actual relative renderer forms. Passing the G42 public projection unchanged to G41 `compareExpiry` therefore returns `BLOCK` (`exact expiry turn cannot be parsed from visible deadline text`), despite G42 also deriving `expiresAtTurn`. Synthesizing absolute `deadlineText` would no longer be the verbatim public label and would evade G41's visible-text cross-check. The combined refusal/expiry path remains blocked until its adapter/classifier consumes and validates this relative-label contract directly.

Separately, the G41 defense still blocks simultaneous confirmed rejection and war-return signals; the historical conflict guard was independently exercised and returned `BLOCK` as intended. This does not resolve the public-label compatibility gap.

## Scope and artifacts

All checks were offline Node execution against the pinned files and fixture-shaped values. No Chrome, host UI, live session, or game action was used. This confirms parser arithmetic under the frozen source contract; it does not qualify emitted runtime UI or product expiry behavior. No OP or product artifact was edited.

- `independent-eval.cjs` â€” independent cases and historical classifier compatibility checks.
- `independent-output.json` â€” captured results.
- `RESULT.md` â€” this evaluation.
- `SHA256SUMS.txt` â€” exact artifact sizes and hashes.

