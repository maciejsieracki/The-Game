# C22/MIG15/TASK01/G30/EVAL/PUBLIC-OFFER-DOM-PROBE/02

- Evaluation UTC: 2026-12-28 18:58:59 UTC.
- Input: `scratch/G30-TASK01-OP-PUBLIC-DOM-02/`; assignment identifies `probe.cjs` as seq7653.
- Verdict: `BLOCK` for product/runtime. Static identity logic and pinned build checks pass with callback and ID visibility limits below.

## Independent checks

- `node --check probe.cjs`: PASS.
- `node probe.cjs --contract-check`: PASS (`OFFLINE_CONTRACT_OK`); four build-file pins match. The contract cases cover one matching ID, duplicate offer ID, missing event row, and an event row absent despite the old action surface being excluded.
- Public source review at `The-Game` HEAD `0168941e3d084207402bd8fc4c21457764b3f703`: the inbox items are `.civ-ihd-item` rows with `data-id`; the side panel event cards use `.sp-event[data-id]`; legacy action buttons use separate `data-sp-act` IDs. The probe reads the first two as its identity sources and keeps legacy actions out of the comparison.
- Old button substitution: rejected by construction in runtime because the old action rows are collected separately and never passed to `compareIdSets`. The offline case named for this behavior is the same empty-event comparison as the missing-event case; it does not supply a fake old-action ID to the comparator.
- Duplicate IDs: duplicate expected IDs in offers are tested and rejected. The comparator also rejects duplicate event IDs by symmetric code, but no duplicate-event test is included. Missing expected ID is guarded in code but not an offline case.
- Missing visible ID: both row selectors require `data-id`, and the comparator filters empty IDs and requires the expected fixture ID exactly once in each source. However `data-id` is an attribute, not visible text. The probe proves a visible row carries the expected DOM attribute; it does not prove that the ID itself is displayed to a user. This is a material limit if “visible ID” means rendered text.
- Callback serialization: both `evaluateAll` callbacks are inline, self-contained functions with no captured local variables; their browser globals (`getComputedStyle`) exist in the page context. There is no isolated serialization regression command/test in this probe or its listed offline cases, so serialization is supported by source inspection only, not a direct test.
- Runtime: BLOCK. No approved host Chrome/CDP endpoint, flock confirmation, or disposable fixture ID was supplied or used. No rows were observed in a rendered product page.

## Byte pins

| Evaluated input | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 7639 | `FA64840F6B87C19A4DE0E9C60F6487B0F1E21D94ED05E3A76CDA455B4A29427A` |
| `README.md` | 1788 | `600265628D369F95A997F3B8E6D75C8348C814FA62E27D63683E660B8B391F23` |
| `package.json` | 227 | `4B56DD9D9CE79946F2F2FEE2B9C4D34E67FC4DD3E26B79A9BA3EB4EB945C63C0` |
| `RESULT.md` (current input bytes) | 2912 | `03FFA9C6863AF22F695339DBC8D793FAD775CD406A85E17017252B66D9C5CB08` |

Limitations: the assignment supplies the seq7653 label; the inspected input directory contains no sequence provenance manifest. Static build pins establish exact source files checked by the probe, not that any product runtime used them.

## Keyed result

`C22/MIG15/TASK01/G30/EVAL/PUBLIC-OFFER-DOM-PROBE/02 RESULT/BLOCK 2026-12-28 18:58:59 UTC; input bytes/SHA-256 listed above; tests: syntax PASS, offline contract PASS (4 cases); old button excluded, duplicate offer tested, duplicate event code present but untested, ID is a visible-row DOM attribute rather than visible text, callback serializability only source-inspected; runtime BLOCK; limits: no Chrome/host/CDP/product fixture or observation, no sequence provenance in input bytes.`
