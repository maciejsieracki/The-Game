C22/MIG15/TASK03/G43/EVAL/TURN-GUARD-CHECK/01

# Independent offline evaluation

**Verdict: OFFLINE_PASS.** The pinned reader blocks missing or contradictory visible turn markers before it emits `publicSnapshot`, and the tested expiry and public war-return regressions behave conservatively. This is an offline EVAL only; no host, browser, game, or product qualification was performed.

## Input verification

The OP reader copied from `scratch/G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs` matches the requested pin: 4,316 bytes, SHA-256 `ec4c05bb082dbef2817df5c88acb58149aebea6c2103c9fcf3c8299dc85eaba0`. The associated test, report, and `SHA256SUMS.txt` were independently inspected and copied here as the seq9125/9126/9127 evidence. Their copied bytes match the source directory. The OP bytes were not edited.

The real frozen `diplomacyAudience.ts` template has visible deadline metadata in `.da-meta` and incoming negotiation rows with `data-negot-id`. The OP fixture and its tests confirm those source forms; this only verifies static template text.

## Independent checks

`node .\test-turn-guard-eval.cjs` returned `OFFLINE_PASS` with seven independent groups:

- the pinned reader survives the `page.evaluate` serialization boundary and emits a canonical turn snapshot for one marker;
- `Tura 7` with `Tura 8` blocks, and no reduced snapshot is present;
- a missing marker, invisible audience, or invisible counterparty card blocks;
- same numeric turn markers remain one turn; missing/duplicate IDs and unsupported expiry labels block;
- countdown and due-now labels both resolve to turn 8; removal at the due boundary classifies as expiry, while early removal or skipping past the exact next-turn boundary blocks;
- a public war-return signal remains `WAR_RETURN`, while concurrent confirmed rejection evidence and war-return evidence block as ambiguous.

These are synthetic DOM-shaped inputs plus checks against the copied frozen source. They do not establish rendered UI behavior.

## Pin manifest

`MANIFEST.sha256` records every file in this EVAL directory, including this report and the input copies. The manifest does not recursively hash itself; its own byte size and SHA-256 are reported in the keyed completion message.
