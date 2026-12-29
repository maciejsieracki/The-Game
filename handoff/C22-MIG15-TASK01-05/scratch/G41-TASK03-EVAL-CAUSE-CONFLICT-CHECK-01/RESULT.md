# G41 TASK03 independent EVAL — cause conflict check

## Verdict

**Cause conflicts fixed in the corrected offline classifier; visible UI compatibility BLOCK.** Fresh checks against corrected artifact seq 8672 pass both prior contradictory-input cases, ordinary `REFUSAL`, exact-next-turn `EXPIRATION`, and normal `WAR_RETURN`. Boundary ambiguity cases block as expected. However, the frozen build's actual `.da-meta` renderer emits relative labels (`wygasa w tej turze` / `wygasa za N turę/tur`), while `parseDeadlineTurn` accepts only absolute `wygasa z końcem T<number>`. The real labels all parse to null, so the adapter blocks classification from the frozen UI.

## Exact inputs and ledger cross-check

Read-only ledger: `scratch/C22-MIGRATION-20261227.sqlite`, 4,874,240 bytes, SHA-256 `5c3c7d288df2297fb82ac80c73a3e7db534e9ffc97eb66916ff4fe9376e6460e`. Every artifact in seq 8665–8677 was independently rehashed and matches its recorded byte count and SHA-256. Seq 8664 is a RESULT record (not an artifact); its `child_utc` is `UNKNOWN; result message omitted exact timestamp` and is preserved as UNKNOWN here. Seq 8678 records native completion for that producer.

| Seq | Artifact | Bytes | SHA-256 |
|---:|---|---:|---|
| 8665 | `baseline-8634-output.json` | 5,080 | `670455c6043acc0a93c706a29957c2f18c3da9ef289bdce34d45f03b0513e45c` |
| 8666 | `cause-conflict-output.json` | 2,367 | `b3c4af455a249e18703517bce4460dae363be0430d5fadc635ed84b1b5e8c5cb` |
| 8667 | `evidence-8634-independent-eval.cjs` | 2,339 | `a32cdee4a4edc3e35debf1e8e19d6abee803de14accee9dc7ada61788e310bf5` |
| 8668 | `evidence-8635-independent-output.json` | 2,525 | `aca9968c14840ff4e3bc9a4c2a35b290c7ab225264d44976db7c223537923b71` |
| 8669 | `evidence-8636-result.md` | 4,850 | `e8a3f71cadc7e765bffa6da343410ce45befdeea74690cd7568e7fa5ef0f85b7` |
| 8670 | `HOST.md` | 854 | `3822b6c15f82cf6ab6d0de9076e95453079f47bd5fd91a830df0dc204cf1759e` |
| 8671 | `offline-output.json` | 609 | `0a4d68df52444e19225833501e7d03808f4f2758632d14f9870a5664ba67eaab` |
| 8672 | corrected `refusal-cause-fix.cjs` | 11,619 | `8addc95bedeb23b2106ebcc9d0c8427fed251d06d5353b5b2db076308283581c` |
| 8673 | `replayed-eval-output.json` | 2,525 | `aca9968c14840ff4e3bc9a4c2a35b290c7ab225264d44976db7c223537923b71` |
| 8674 | defense `RESULT.md` | 2,646 | `4c0eba5ca89783bdf700aceab4c4b407991f1d741cb6019e15b332aa9e6964bb` |
| 8675 | `SHA256SUMS.txt` | 3,434 | `ba483e28b81cd082167d02913c7725b786d9dae7266a0966d1577221951d4e4c` |
| 8676 | `source-pin-verification.txt` | 1,718 | `d8c3c675d811cbc40510f723088f748d8b735a7e4c0a35b38e4fb08ed921f495` |
| 8677 | `test-cause-conflicts.cjs` | 2,512 | `9b5ced6e4835a9fd0c37f33d4aa066882d083c7866417996d13a543f49fa5524` |

Additional exact code inputs: corrected OP seq 8672 as above; original OP seq 8577 `scratch/G41-TASK03-OP-REFUSAL-CAUSE-FIX-01/refusal-cause-fix.cjs`, 11,062 bytes, SHA-256 `130bb011e2897b4e95a159231940f13b59d0c4d312c54bf191836c4c949af6d2` (used to independently re-run seq 8667); frozen build `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

## Independent checks

- Re-ran saved seq 8667 EVAL script against original OP seq 8577. It again returns `EVAL_FINDINGS_REPRODUCED` for text/numeric deadline mismatch and simultaneous rejection + war-return signals.
- Independently ran the new EVAL script directly against corrected OP seq 8672. Both conflict cases now return `BLOCK`; ordinary confirmed refusal returns `REFUSAL`; exact one-turn expiry returns `EXPIRATION`; unmarked/same-turn, due-turn refusal, early expiry, skipped boundary all block; ordinary marked peace-to-war return is `WAR_RETURN`.
- Static inspection of frozen source renderer `function dre(n)` confirms `.da-meta` labels are generated as `wygasa w tej turze` if `expiresInTurns<=0`, else `wygasa za ${n.expiresInTurns}` with singular `turę` for one and `tur` otherwise. These real visible labels all return null from `parseDeadlineTurn`; synthetic absolute copy parses, but that exact absolute phrase is absent from the renderer. The classifier therefore fails closed on the real visible labels. This is a compatibility BLOCK, not a finding of erroneous live state.
- `node --check` and local Node checks only. No Chrome, host/runtime or game qualification; no product edits or PASS.

## EVAL artifacts

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `independent-eval.cjs` | 3,482 | `2363573bde2bba6660ec9bf94f8d5dac5dcd294d29b64276a9d8df0e295cdb01` |
| `independent-output.json` | 2,987 | `6e48b959c259718371aac0867b6c68cd537a298ea80262311e2b8c0ad7c5915f` |
| `prior-eval-rerun.json` | 2,525 | `aca9968c14840ff4e3bc9a4c2a35b290c7ab225264d44976db7c223537923b71` |
| `op-offline-rerun.json` | 609 | `0a4d68df52444e19225833501e7d03808f4f2758632d14f9870a5664ba67eaab` |

