# RESULT — TASK03 SEAT-DOM-RUN (independent EVAL)

Full key: `C22/MIG15/TASK03/G33/EVAL/SEAT-DOM-RUN/01`
Source work key: `C22/MIG15/TASK03/G33/OP/SEAT-DOM-RUN/01`
RESULT event: seq 8195
Verdict: `PASS WITH NOTES` — offline/source evaluation only; no host run.

## Exact OP inputs verified

All four supplied artifacts were independently read and matched by byte length and SHA-256:

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `seat-dom-run.cjs` | 7241 | `cb8f67d3facc18864349ab6af1b7bb3717fdae4ed1cf58a4e31ea1cd16175837` |
| `seat-dom-contract.cjs` | 1046 | `dc539a9f166f8802c9ba9726cd93d26ab48025e0e28b5421d9da223d944b9ea6` |
| `offline-test.cjs` | 710 | `6e482926e5c345d946ebd9419d759578133109d1cff643030993076b47852047` |
| `RESULT.md` | 2088 | `d3c352e196a22f4e14a85c9f27149d06b6eb2c9171b2f6602a37dc1c23a4dcd6` |

## Independent checks

Ran `node independent-offline-check.cjs` and `node --check independent-offline-check.cjs`: PASS.

- Contract accepts distinct player labels in both orders, and rejects one player, blank/missing labels, and case-insensitive duplicate labels.
- Production city parser recognizes `Produkcja: Ateny` and rejects absent city text.
- The recovered `newGameFlow.ts` maps first-seat `.civ-grid .card.sel .cn` to `selCiv`; second-seat rendering marks `selCiv2` selected and marks `selCiv` disabled. Its two card click handlers update separate variables. The start handler also guards against equal seat civilizations.
- The pinned build `index.html` contains the production event ID `prod-empty-` + city ID, renders `data-sp-open` from event ID, and contains the “Zebrana Praca” production label. These match the launcher’s production-entry and post-build selectors. The second-seat heading is present in recovered source and in the captured G30 UI evidence.
- Missing selected-civilization labels are rejected by `oneText` → `exactlyOne` (empty values filtered, then exactly-one check). The independent check directly exercised the empty-label rejection.

## Limits / notes

The reversed label order was checked in the contract, while source inspection confirms the second seat cannot select seat 1’s civilization. The launcher itself does not interactively swap the two seats. Callback isolation was verified from separate source handlers/state variables, not by executing browser callbacks. No Chrome/WSL/Codex/POST or host runtime was used; this does not establish a live DOM result or P8.

## Output

`independent-offline-check.cjs` is a new evaluator-only artifact. No OP artifact was edited.