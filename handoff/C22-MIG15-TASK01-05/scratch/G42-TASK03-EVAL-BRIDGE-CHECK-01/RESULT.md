# G42 TASK03 EVAL — relative expiry bridge check

**Verdict: BLOCK for contradictory public turn markers in the pinned host reader.** The offline bridge tests otherwise pass for the three source-rendered relative expiry labels, unchanged text, arithmetic, and tested boundaries. This is static/offline evidence only; no host or product qualification is claimed.

## Exact input pins

- Frozen `cfbe3ae0` build: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- G42 event-8831 public parser copy in bridge directory: `public-expiry-input.cjs`, 9,086 bytes, SHA-256 `586f0b0bdb01852fce0946c87dbcb8a23cea2bc31c04ebaaca15bfd2509d6e8e`.
- Historical G41 event-8672 classifier copy: `frozen-classifier-input.cjs`, 11,619 bytes, SHA-256 `8addc95bedeb23b2106ebcc9d0c8427fed251d06d5353b5b2db076308283581c`.
- Bridge OP: `relative-expiry-bridge.cjs`, 2,299 bytes, SHA-256 `54fdd73d34514afe13b6c702c3128a11d6af22bccbe3a6ddeff71b6f9efc3a07`.
- Adapted classifier: `adapted-refusal-cause-fix.cjs`, 10,675 bytes, SHA-256 `39df9b5d5d1e0b245a24d3eec3b698517eaf33790c833834843f3a746ab321d6`.
- EVAL 8886 red script/output: 3,895 bytes, SHA-256 `fca8e4abaf0d56eb090b678ab69e5de84b5daea1201089e772ed3162fdb8d43f`; 3,022 bytes, SHA-256 `3e724435d5f60e0eb10b5cda569b576a28665d63a36475382254bc510c14a643`.
- Existing OP bridge test/output: 6,372 bytes, SHA-256 `5a61ffb4eaeae315d8c4ee427e9a3f8da91636c7c695b5d8f42b304958693b00`; 6,000 bytes, SHA-256 `e77da26da40bb3e78b92ca3a03f82a9f8b34cf601156cad4e4720cad3680f9d4`.

## Verified coverage

Re-ran EVAL 8886: the original event-8672 parser returns `null` for all three real labels; the adapted classifier derives turns `8`, `8`, and `10` from `wygasa w tej turze` at T8, `wygasa za 1 turę` at T7, and `runda 2/5 · wygasa za 3 tur` at T7. The frozen build's renderer emits those forms, and computes the counter as `Math.max(0, expiresTurn - currentTurn)`. Its validity predicate removes the offer only when `turn > expiresTurn`.

The saved OP `--offline-test` and 13-case `test-relative-expiry-bridge.cjs` both pass. My independent 13-case replay confirmed the exact three labels remain unchanged in the normalized public `deadlineText`/snapshot field; the T-1 countdown and T due-now label derive the same expiry turn; removal on T is blocked; removal after T classifies as expiry; and skipped turns, wrong units, duplicate IDs, numeric/text disagreement, source turn disagreement, and simultaneous confirmed rejection plus war return all block. The preserved EVAL red and the green bridge cases match.

## BLOCK finding

The exported page reader does not pass all visible turn text into the uniqueness check. In `adapted-refusal-cause-fix.cjs`, `parseTurnText` uses one regex match, `readPublicState()` calls it on all body text, then stores only that first match as `publicSnapshot.turnText`. An offline DOM-shaped reproduction with body text `Tura 7 · Tura 8` yields a READY page state at turn 7; `bridgeState()` also returns READY, and the adapted classifier accepts a matching due-turn disappearance as `EXPIRATION`. The conflicting second marker has already been discarded before `bridgeState()` can check uniqueness. The standalone public expiry parser correctly blocks that same two-marker string when it receives the full string, but this host-reader path does not use it to parse the turn.

Therefore, fail-closed handling is confirmed for conflicts that reach the bridge's normalized source input, but not for contradictory turn markers in the raw page body. That is the concrete BLOCK. The report does not imply a browser-rendered instance, host behavior, or game qualification.

## Independent artifacts

- `independent-bridge-eval.cjs` — exact-pin recheck and independent 13-case evaluator, including the raw-body turn contradiction reproduction.
- `independent-output.json` — captured results.
- `RESULT.md` — this report.
- `SHA256SUMS.txt` — exact evaluator artifact sizes and hashes.
