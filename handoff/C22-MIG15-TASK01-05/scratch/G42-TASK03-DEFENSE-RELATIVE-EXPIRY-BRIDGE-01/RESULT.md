# G42 TASK03 defense — relative expiry bridge

## Verdict

**OFFLINE BRIDGE PASS. Host/runtime and product qualification: not run.** The event-8886 compatibility finding is reproduced against the exact historical input pins, and a separate classifier copy now consumes all three frozen relative labels without replacing their visible text. No original OP or product file was edited.

## Pinned inputs

- Frozen source tree: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. Static build: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Event 8831 parser copy: `public-expiry-input.cjs`, 9,086 bytes, SHA-256 `586f0b0bdb01852fce0946c87dbcb8a23cea2bc31c04ebaaca15bfd2509d6e8e`.
- Event 8672 frozen classifier copy: `frozen-classifier-input.cjs`, 11,619 bytes, SHA-256 `8addc95bedeb23b2106ebcc9d0c8427fed251d06d5353b5b2db076308283581c`.
- Event 8886 EVAL: `event-8886-independent-eval.cjs`, 3,895 bytes, SHA-256 `fca8e4abaf0d56eb090b678ab69e5de84b5daea1201089e772ed3162fdb8d43f`.
- Event 8887 EVAL output: `event-8886-independent-output.json`, 3,022 bytes, SHA-256 `3e724435d5f60e0eb10b5cda569b576a28665d63a36475382254bc510c14a643`.

The EVAL red remains visible in the saved evidence: the original classifier returns null for `wygasa w tej turze`, `wygasa za 1 turę`, and `runda 2/5 · wygasa za 3 tur`, then blocks the verbatim projection because it cannot parse an exact expiry turn. The historical classifier's rejection plus war-return conflict remains blocked.

## Bridge

`relative-expiry-bridge.cjs` sends the original public turn text and exact deadline labels through the pinned event-8831 parser, checks the parsed turn against the input state, checks any existing numeric expiry against the parser result, then calls the adapted event-8672 classifier copy. `adapted-refusal-cause-fix.cjs` still accepts the original explicit absolute form for its historical API, and additionally derives relative deadlines through the exact parser bytes.

The frozen source keeps an offer valid when `turn === expiresTurn` and filters it only when `turn > expiresTurn`. The bridge therefore reports expiration after the offer's last valid turn: turn 8 with `wygasa w tej turze` followed by turn 9 with the offer omitted. It blocks removal at T8 when the label on T7 says the offer is due at T8, and blocks skipped turn boundaries. Deadline text remains byte-for-byte public wording in the output snapshot.

## Verification

- Syntax checks passed for the adapted classifier and bridge.
- `adapted-refusal-cause-fix.cjs --offline-test`: `OFFLINE_PASS`, 3 checks.
- `test-relative-expiry-bridge.cjs`: `BRIDGE_OFFLINE_PASS`, 13 checks, including EVAL red reproduction; all three real labels; T-1/T/T+1 semantics; early and skipped expiry; text/number contradiction; bad unit; confirmed refusal; and simultaneous rejection plus war return.
- `event-8886-independent-eval.cjs` was replayed against its original pinned dependencies and reproduced `BLOCK_COMPATIBILITY; PASS_STANDALONE_PARSER` as its red result. Its saved output was not altered.
- No Chrome, host page, WSL, game runtime, or product action was used.

## Artifacts

- `public-expiry-input.cjs`, `frozen-classifier-input.cjs` — exact preserved input copies.
- `event-8886-independent-eval.cjs`, `event-8886-independent-output.json` — exact independent red evidence.
- `adapted-refusal-cause-fix.cjs`, `relative-expiry-bridge.cjs` — separate patched classifier and adapter.
- `test-relative-expiry-bridge.cjs`, `bridge-test-output.json`, `offline-output.json`, `event-8886-replay-output.json` — tests and captured output.
- `RESULT.md` — this report.
- `SHA256SUMS.txt` — exact output artifact hashes and byte counts.
