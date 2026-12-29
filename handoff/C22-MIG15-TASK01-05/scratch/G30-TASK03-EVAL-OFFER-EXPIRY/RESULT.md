# C22/MIG15/TASK03/G30/EVAL/PUBLIC-OFFER-EXPIRY-PROBE/01

- Evaluation UTC: 2026-12-28 19:06:11 UTC.
- Input: `scratch/G30-TASK03-OP-OFFER-EXPIRY-PROBE/`; assignment identifies it as seq7682.
- Verdict: `BLOCK` for product/runtime. Boundary arithmetic and callbacks pass static/unit checks; exact live expiry behavior is unobserved.

## Independent checks

- `node --check probe.cjs`: PASS.
- `node --test probe.test.cjs`: PASS 3/3. Tests serialize the exact observe/wait callbacks in a fresh VM, map countdown labels to an absolute turn, and read a synthetic N+1 label. They do not execute the host boundary loop against product DOM.
- Source semantics at `The-Game` HEAD `0168941e3d084207402bd8fc4c21457764b3f703`: `main.ts` sets `expiresInTurns = Math.max(0, entry.expiresTurn - turn)`. `diplomacyAudience.ts` displays “wygasa w tej turze” at zero, otherwise “wygasa za N tur”. `diplomacy-proposals.ts` treats an entry as expired only when `world.turn > entry.expiresTurn`. Therefore mapping the visible zero label to T, requiring the row through T, and checking disappearance at T+1 is consistent with the source boundary rule.
- Two-ID isolation: runtime code reads an exact target ID and a distinct control ID, requires both at T-1 and T, then requires target absence and control presence at T+1. This distinguishes loss of the target from loss/substitution of the control offer. The code does not test duplicate rendered cards for one ID: `OBSERVE` merges duplicate IDs into a Map and collapses expiry labels, so duplicate card ambiguity can be hidden.
- Visible deadline: the target must have exactly one unique visible expiry label in the initial snapshot and the script derives an absolute T from it. It does not assert that the label refreshes to the expected countdown at T-1/T, nor that it says “wygasa w tej turze” at T; those stages are established from the original computed T plus row presence.
- Negative wrong-offer disappearance: runtime assertions would fail if target disappears while control remains required, or if control disappears. No dedicated synthetic test exercises either failure path; tests cover ID extraction and countdown mapping only.
- Callback serialization: PASS for the exact observe and wait callback source in isolated VM reconstruction. Wait callback test only observes an already-present expected N+1 label; it does not exercise timeout or a live transition.
- Runtime: BLOCK / NOT RUN. No approved Chrome/CDP endpoint, open product page, or prepared two-offer fixture was available or used. No product turn was advanced.

## Byte pins

| Evaluated input | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 7230 | `A11E1FFB4D4B98F471DB91AA6172EE2DA95A435120EE2AB41360725E42FBC312` |
| `probe.test.cjs` | 1994 | `2BEB7B1CAC2DB89E722DDB625F229F19E2BE4DFDDDB7AD99EF512441DA6C44B8` |
| `README.md` | 1693 | `707517FC654EDED48812BBAD948CE225595CDBBB73E6D345CBDC92FC9E035CCE` |
| `RESULT.md` (current input bytes) | 1693 | `5B1CFF450EF95C5D4441C0CDE37D0E6EDFA058BAB06B7C1A533D0144BC3E0EB9` |

Limitations: the assignment supplies the seq7682 label; the inspected input directory contains no sequence provenance manifest. Source review confirms the intended expiry rule at the recorded checkout, not that any host build or runtime used those exact bytes.

## Keyed result

`C22/MIG15/TASK03/G30/EVAL/PUBLIC-OFFER-EXPIRY-PROBE/01 RESULT/BLOCK 2026-12-28 19:06:11 UTC; input bytes/SHA-256 listed above; tests: syntax PASS, unit tests PASS 3/3, source expiry rule matches T/T+1 design, wrong-offer runtime negative encoded but untested, duplicate-ID ambiguity not guarded, callback serialization PASS; runtime BLOCK; limits: no Chrome/host/CDP/product observation or sequence provenance.`
