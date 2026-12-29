# C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/01

- Evaluation UTC: 2026-12-28 18:56:54 UTC.
- Input: `scratch/G30-TASK05-OP-PUBLIC-PROBE/`; assignment identifies `probe.cjs` as seq7654.
- Verdict: `BLOCK` for product/runtime. Static contract and callback checks pass, but the claimed missing-visible-ID coverage is incomplete.

## Independent checks

- `node --check probe.cjs`: PASS.
- `node probe.cjs --contract-check`: PASS (`OFFLINE_CONTRACT_PASS`); all four frozen build file pins matched and the checked public DOM tokens exist in the exact pinned HTML. This does not open a browser.
- `node probe.cjs --callback-test`: PASS. The exact `page.evaluate` callback was serialized and executed in a fresh VM realm. It read fixture queue positions, general `data-gen`, and city heading.
- Callback inspection: it records queue position (`data-recruit-idx` + 1), row text, and optional `aria-label`; selected general visible label and `data-gen`. `snapshot` blocks on absent rows, noncontiguous positions, or absent/ambiguous selected-general entries or missing `data-gen`.
- Missing identity / visible ID: NOT FULLY COVERED. Queue rows do not require a nonempty visible label, a nonempty `aria-label`, or a unique order identifier. The VM test uses populated labels and IDs only. An empty-text queue row with no `aria-label` still contributes a position and can pass; `data-recruit-idx` is position metadata, not item identity. General validation requires the nonvisible `data-gen` attribute but does not require a nonempty visible label. This does not establish a visible ID for each queue entry or the selected leader.
- A→B→A detection: it compares A snapshots for queue rows and selected general and requires B to differ from A. It can detect differences represented in those public fields, but indistinguishable queue rows/labels or a missing item ID can hide an item swap. It does not assert that the rendered panel heading equals the requested city label in each snapshot; expected city is stored as metadata only.
- Runtime: BLOCK. No approved Chrome/CDP endpoint, lock, or host fixture labels were available or used. No public UI city change or live queue/general readback was observed.

## Byte pins

| Evaluated input | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 11724 | `CCDF840AB4FE79A46BCDA99620800DE9DC37CFEDC8ECD7DD5976BF05F5643BB1` |
| `README.md` | 2605 | `7590DDACC0780618476BDDC145A98BFDC4D788D9B855C8228E15E0EC80B37C00` |
| `RESULT.md` (current input bytes) | 2177 | `F036B88A2423DDE4C4307F629021F7442677C45ABFB17674CF2187D11CF838E1` |

Limitations: the assignment supplies the seq7654 label; the inspected input directory contains no sequence provenance manifest. Static build pins establish exact source files checked by the probe, not that any product runtime used them.

## Keyed result

`C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/01 RESULT/BLOCK 2026-12-28 18:56:54 UTC; input bytes/SHA-256 listed above; tests: syntax PASS, pinned-build contract PASS, isolated callback PASS; A-B-A comparison can detect represented queue/general changes but missing/ambiguous visible item identity is not tested or required; runtime BLOCK; limits: no Chrome/host/CDP/product observation or sequence provenance in input bytes.`
