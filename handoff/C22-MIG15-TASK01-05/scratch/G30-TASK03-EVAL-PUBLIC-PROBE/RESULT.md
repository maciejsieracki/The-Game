# C22/MIG15/TASK03/G30/EVAL/PUBLIC-TURN-WAR-PROBE/01

- Evaluation UTC: 2026-12-28 18:50:55 UTC.
- Input: `scratch/G30-TASK03-OP-PUBLIC-PROBE/`, identified by the assignment as seq7637; files were inspected read-only.
- Verdict: `BLOCK` for product/runtime. Static source and callback checks pass within the limits below.

## Independent review

- Public turn source: in the pinned `The-Game` checkout at `0168941e3d084207402bd8fc4c21457764b3f703`, `bottomBarHud.ts` renders `.et-turn-lbl` as `Tura ${config.getTurn()}`. Its `[data-end]` click listener calls the ordinary `config.onEndTurn()` callback unless the control is hidden. The probe reads that rendered label and clicks that public control.
- Public war source: `diplomacyAudience.ts` renders `.da-b-lbl` from `st.formalStatus.label.toUpperCase()` inside the formal-status banner. Its action-bar spec maps `data-aid="11"` to “Wypowiedz wojnę” and `data-aid="10"` to peace. The ordinary button handler forwards the selected action id through `cfg.onAction(cfg.ownerId, aid)`. The probe reads the rendered status and clicks aid 11, accepting the ordinary `.cd-war-declare-only` confirmation when present.
- Callback serialization: `node --check probe.cjs` PASS; `node --test probe.test.cjs` PASS 2/2. Tests reconstruct both callbacks from `toString()` and exercise visible turn extraction and an N+1 label in a fake DOM. This checks serialization/small parsing behavior, not a browser or product transition.
- Absence handling: the runner has explicit BLOCK paths for absent endpoint/page, unparseable turn, missing status label, and missing/disabled war action. The provided unit tests do not exercise those BLOCK branches.
- Ambiguity handling: not covered. `querySelector` takes the first global war/peace control, and status selection takes the first matching `.da-b-lbl`; the runner does not assert exactly one audience/status/action or tie the selected status and button to a named opponent. It also permits any non-WOJNA initial status so long as an enabled war action is present.
- N/N+1: runner compares the visible turn to `before.turn + 1` and checks war status before and after the transition. Fake test only demonstrates that a label already at N+1 is returned; it does not exercise waiting through a real transition, timeout, skipped turn, or war-status persistence.
- Runtime: BLOCK. No approved host Chrome/CDP endpoint, open product page, or product session was available or used. No rendered game observation or N/N+1 result is established.

## Byte pins

| Evaluated input | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 5684 | `BF4F9FCF700989498A494BA306F8E4FEF22ED14FCB2C3730ED8C9596C533BACB` |
| `probe.test.cjs` | 1501 | `6FF0F924F14174DECF80372DF2BCCEDAEC3CAAF8249F8F9C2B5A28306A782A98` |
| `README.md` | 1998 | `1D3D4BFAF1C7CA52C1A82D61ECE97BC4983CE14FC207BA8F9950BA7B5377BF22` |
| `RESULT.md` (operator input) | 1830 | `F659825BE0232352D7C8401B3CE4D270A1DD84AE04305ACEC3425DFA45E40706` |

Reviewed source pins at the same checkout:

| Source | Bytes | SHA-256 |
|---|---:|---|
| `gra/src/ui/bottomBarHud.ts` | 22039 | `70D85B9061A8D2F39A7D03A04D164AC111B79FFAD7C28D5BFCD9329AC996EA28` |
| `gra/src/ui/diplomacyAudience.ts` | 148273 | `4CE5C19418E0032288E444CC4CC7E07290976BD3D1B2C62F2E862DA72234B65B` |

Limitations: the assignment supplies the seq7637 label, but the inspected input files contain no sequence provenance manifest. Source review confirms the public selectors and action mapping at the recorded checkout; it does not prove the host build matches that checkout or establish runtime behavior.

## Keyed result

`C22/MIG15/TASK03/G30/EVAL/PUBLIC-TURN-WAR-PROBE/01 RESULT/BLOCK 2026-12-28 18:50:55 UTC; input bytes/SHA-256 listed above; tests: syntax PASS, callback/unit tests PASS 2/2, source anchors confirmed; negatives: missing-input BLOCK paths present but not unit-tested, ambiguity not rejected; N/N+1 is code-covered but not runtime-tested; limits: no Chrome/host/CDP/product observation, no sequence provenance in input bytes.`
