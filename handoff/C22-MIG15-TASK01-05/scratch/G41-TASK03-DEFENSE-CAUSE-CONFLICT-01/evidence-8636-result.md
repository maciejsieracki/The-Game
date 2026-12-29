# G41 TASK03 independent EVAL — cause-fix check

## Verdict

**Partial offline fix; cause classification BLOCK for two ambiguous input combinations.** The G41 classifier reproduces the intended distinction on ordinary synthetic states: confirmed rejection with unchanged turn/status is `REFUSAL`; disappearance at exactly the next stated turn is `EXPIRATION`; unmarked war changes and unclear boundary cases `BLOCK`. It also introduces a distinct `WAR_RETURN` for an explicit marker plus public peace-to-war text. Independent probes found two combinations that still produce a cause label despite conflicting evidence. This does not qualify live or product behavior.

## Inputs and pins

The read-only SQLite ledger `scratch/C22-MIGRATION-20261227.sqlite` records the G41 OP artifacts in seq 8577–8585 and prior independent G40 evidence in seq 8506–8508. Recomputed file sizes and SHA-256 values match those ledger pins (case-insensitive digest comparison). The frozen input is `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

| Seq | Artifact | Bytes | SHA-256 |
|---:|---|---:|---|
| 8506 | G40 `independent-check.cjs` | 3,054 | `76e8ede59979b5664fd7ffb9f880b7dc526f324284c0a77af06d296466628250` |
| 8507 | G40 `independent-output.json` | 2,296 | `84ba802d6610021e302944d461545864be73d3e6c7ddd6de4bfe8c9f69244e12` |
| 8508 | G40 `RESULT.md` | 3,743 | `96671520c0bb8fcd417537edb79099bd01e17ac23cca4576fbc7f28b2282892c` |
| 8577 | `refusal-cause-fix.cjs` | 11,062 | `130bb011e2897b4e95a159231940f13b59d0c4d312c54bf191836c4c949af6d2` |
| 8578 | `test-refusal-cause.cjs` | 2,125 | `6a3ae2560cfff3f53657c1e6a245be08bc2ba2665424a702091966ec716e1db3` |
| 8579 | `red-8507-contract.cjs` | 1,322 | `701a6cd394167d2f6aa25e83935e5218b4f8f4c1c017f4aefd44f1ea8c8bc9cd` |
| 8580 | `red-8507-output.txt` | 2,698 | `aea85925c433160b2aef6672599f0c7dc0ca05468273dcf1b575f85c40c099bd` |
| 8581 | `cause-test-output.json` | 1,457 | `098d6b6aaef429eb04d5b88297a4bb01553d18f374c51b56a339606e45b3b6bd` |
| 8582 | `offline-output.json` | 609 | `0a4d68df52444e19225833501e7d03808f4f2758632d14f9870a5664ba67eaab` |
| 8583 | `HOST.md` | 2,162 | `140d7dc8791c5c5f7c8bc8e5861bd32dc85cb1663545a0292345055d0ea5c504` |
| 8584 | `RESULT.md` | 2,835 | `38c229cb92dee76f4908fd8e1616c6b7eea9ef439b20d7e13046fcab7758aec4` |
| 8585 | `SHA256SUMS.txt` | 2,065 | `dfef768887834b840736c036e5ede306343fc77bac737d186690073f6841b2e4` |

## Independent checks

- Re-ran the prior seq 8506 evaluator. It reproduces its `EVAL_FINDINGS_REPRODUCED` output against the original G39 oracle.
- Ran `node --check` and the independent synthetic evaluator in a fresh isolated directory. No OP bytes were edited.
- Confirmed normal distinctions: future-deadline rejection + confirmed action → `REFUSAL`; same-turn disappearance without action → `BLOCK`; due/overdue same-turn rejection → `BLOCK`; exact next-turn expiry → `EXPIRATION`; early, skipped-boundary, or relative deadline → `BLOCK`.
- Finding 1: a before-state with public text `wygasa z końcem T9` but inconsistent `expiresAtTurn: 8` is accepted as `EXPIRATION` when removed at T8. `classifyOutcome` trusts the numeric field and does not cross-check it with `deadlineText`. The normal `readPublicState` path derives the number from the text, so this is a contract-level inconsistency probe rather than evidence of a live exploit.
- Finding 2: confirmed rejection evidence and a simultaneous explicit war-return marker/public transition yield `WAR_RETURN`. The two signals conflict as explanations for the same disappearance; the classifier gives the war-return branch precedence instead of blocking ambiguity.
- Frozen HTML inspection found the expected audience/offer selector strings, but no literal `wygasa z końcem T` expiry phrase. The classifier's exact expiry parser therefore remains unverified against rendered live copy. The bundle contains unrelated uses of `wygasa` and internal expiry fields, which do not establish the public offer text contract.

## Limits

All checks were local Node and static source inspection only. No Chrome, host/runtime, product tree, or network use. This verifies adapter behavior on synthetic public-state objects only; it does not prove that the rendered UI exposes a stable absolute expiry turn, that a click caused a disappearance, or that a game/backend transition occurred. No live or product PASS is inferred.

## EVAL artifacts

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `independent-eval.cjs` | 2,339 | `a32cdee4a4edc3e35debf1e8e19d6abee803de14accee9dc7ada61788e310bf5` |
| `independent-output.json` | 2,525 | `aca9968c14840ff4e3bc9a4c2a35b290c7ab225264d44976db7c223537923b71` |
| `RESULT.md` | self-pin omitted | self-pin omitted |
