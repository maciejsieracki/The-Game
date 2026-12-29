# Independent truce-end adapter evaluation

Work key: `C22/MIG15/TASK01/G43/EVAL/TRUCE-END-GATE-CHECK/01`

## Verdict

**BLOCK — valid-format synthetic or substituted inbox IDs are accepted as `AUTHENTIC_PUBLIC_TRUCE_END_INBOX_VISIBLE`.** The OP adapter is read-only and its supplied offline source and negative tests pass, but its classifier accepts matching `id` / `openId` strings without binding the encoded owner or turn to the expected AI and public truce expiry. Therefore it does not distinguish an authentic inbox row from a synthetic or ambiguous state at the classifier boundary. No caller page or real public truce state was supplied, so this is static/offline evidence only and carries no runtime qualification. Workflow STOP; P8 HOLD.

## Verified behavior

- Exact OP event pins (seq 14038–14057) and the 18-entry `artifact-pins.json` recomputed byte-for-byte and SHA-256; canonical RESULT seq 14058 and NATIVE_COMPLETE_CONFIRMED seq 14060 read back. Native OP turn: `01a2c1f6-f472-71b1-99ea-168bdeaab29c`.
- Public war gate, action 10 availability, public audience/acceptance path, truce end-turn display and inclusive due boundary (`currentTurn >= until`) are linked to pinned source. At turn 44 for expiry 45, adapter returns one tick remaining. At turn 45 or 46 with no inbox row, it blocks as due but not visibly authentic.
- Wrong page, active owner, invalid AI proof, target not at war, disabled action, mismatched open control and duplicate matching offers are refused by independent probes. The supplied `negative-tests.cjs` and `source-contract.cjs` both pass offline.
- Independent fail-open probes at exact expiry used `diplo-truce-end-777-999-888` and `diplo-truce-end-31-500-7`, each with identical `openId` and `visible: true`, while expected counterpart owner was 9. Both were classified as `AUTHENTIC_PUBLIC_TRUCE_END_INBOX_VISIBLE`. Reader snapshot only captures inbox id/open id/visibility and does not bind row owner or embedded offer turn to the expected target/expiry.
- Build receipt remains `BUILD_PASS_ONLY`, `runtimeQualified=false`. No page, browser, Chrome, host, or product interaction occurred.

## Evidence

`offline-eval.json` records all consumed OP pins (seq, path, byte count, SHA-256), probe outcomes, canonical ledger references, and supplied test output. `independent-eval.cjs` is the reproducible offline evaluator. `manifest.json` and `SHA256SUMS.txt` pin these EVAL artifacts.
