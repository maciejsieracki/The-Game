# C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-01

- Evaluation UTC: 2026-12-28 19:12:59 UTC.
- Input: `scratch/G30-TASK05-OP-PROBE-DEFENSE-01/`. The assignment identifies it as SQLite seq7715; seq is provenance metadata, not a byte count or offset.
- Verdict: `BLOCK` for live product qualification. Pinned-build and callback/negative offline checks pass; source review found an active-city heading mismatch that appears to make the host validation fail against the pinned UI.
- Session/turn IDs: `UNKNOWN` — no product session was opened.

## Independent checks

- `node --check probe.cjs`: PASS.
- `node probe.cjs --callback-test`: PASS. The exact `page.evaluate` callback was reconstructed in a fresh VM; eight synthetic negative controls were rejected (swapped city/queue/leader expectations, swapped queue order, swapped leader, empty queue label, duplicate queue identity, duplicate leader identity, missing selected leader, and missing active-city identity).
- `node probe.cjs --contract-check`: PASS (`OFFLINE_CONTRACT_PASS`); the four frozen build file hashes/lengths and required public DOM tokens matched. These tests are synthetic/static and do not open the game.
- Product/build pins: present in the probe for `index.html` plus three audio packs, all matching the contract output. Host run serves the pinned build on a new loopback page through existing Chrome and uses ordinary city-list UI controls.
- Queue identity semantics: source `cityPanel.ts` renders recruitment queue entries as `.qitem[data-recruit-idx]` with a plain child `<span>` containing `it.nazwa`; the callback selects that unclassed span as the visible unit label. The index is position only. The validator requires nonempty unique visible names and exact order. It cannot disambiguate two queue entries with the same unit name, so such a fixture correctly BLOCKs under this identity scheme.
- Leader identity semantics: `empireRecruitPanel.ts` renders each leader as `[data-erp="gen"]` with a visible label span and a separate `aria-hidden` star / optional “rekrutuje” badge. The callback's span filter matches that source shape and does not rely on `data-gen` to repair missing visible identity. Synthetic empty/duplicate/missing leader cases are rejected.
- Real feasibility defect: `cityPanel.ts` renders the active city title as `<span id="cname">…</span>` in the drawer header (and in the alternate resource header as another span). It is not rendered as `h1`, `h2`, `h3`, or `[role="heading"]`. `readPublicCityPanel()` collects only those heading selectors, and `validateExpectedPanel()` searches that collection for the expected city. The offline fixture incorrectly returns its city span from the heading query, so the synthetic pass does not model the pinned product. On the observed source shape the active-city assertion is likely to BLOCK before A→B→A qualification. This was inferred statically; no runtime DOM was opened.
- Public DOM boundary: runner reads city, queue, and leader values from rendered elements and switches city using visible controls. It does not use game globals or test hooks. It checks the public ID/label in a synthetic callback fixture, but has no live runtime evidence.
- Runtime: BLOCK / NOT RUN. No Chrome, WSL Chrome, Codex subprocess, or product session was used.

## Byte pins

| Evaluated input | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 17483 | `5CF0E1BDAD986812F85AAAEF10C4ECC99606FFFD55514DEFC1082B4FC3FA487D` |
| `README.md` | 4008 | `6DC20E19F8099B189E41602A8D387D68C88259020FD30DC972A671A05E7D9E96` |
| `RESULT.md` (current input bytes) | 2531 | `419B1735B321D2DBAF4D459965C4C4B7CB202FB24DD96E6FE73BC9A746DE2606` |

Exact pinned build files checked by `--contract-check`:

| File | Bytes | SHA-256 |
|---|---:|---|
| `index.html` | 21656369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `audio-pack-1.js` | 39803262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `audio-pack-2.js` | 39999512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `audio-pack-3.js` | 11556324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

Source cross-check was against `The-Game` HEAD `0168941e3d084207402bd8fc4c21457764b3f703`. SQLite seq7715 is taken from the assignment; the probe files do not themselves carry a SQLite sequence field.

## Keyed result

`C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-01 RESULT/BLOCK 2026-12-28 19:12:59 UTC; session=UNKNOWN; turn=UNKNOWN; artifacts and SHA-256 listed above; tests: syntax PASS, callback negatives PASS, build contract PASS; identity: labels/positions match source, duplicate labels intentionally BLOCK; active-city heading extraction does not match source span#cname and synthetic fixture masks this; runtime BLOCK; limits: static source only, no Chrome/host/product observation; seq7715 is SQLite metadata, not bytes.`
