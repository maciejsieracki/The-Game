# C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-02

- Evaluation UTC: 2026-12-28 19:26:11 UTC.
- Input: `scratch/G30-TASK05-OP-PROBE-DEFENSE-02/`; assignment identifies this as SQLite seq7786.
- Verdict: `BLOCK` for live product qualification. Offline pins, callback, and synthetic identity negatives pass; the pinned build does not contain the claimed city-title markup literal.
- Session/turn IDs: `UNKNOWN` — no product session was opened.

## Independent checks

- `node --check probe.cjs`: PASS.
- `node probe.cjs --callback-test`: PASS. The exact callback ran in a fresh VM with a synthetic drawer → header → `span#cname` tree. It rejected 11 synthetic negatives: swapped city/queue/leader, swapped queue order, swapped leader, empty queue label, duplicate queue identity, duplicate leader identity, missing selected leader, missing title, heading-only lookalike, duplicate title, and wrong city.
- `node probe.cjs --contract-check`: PASS (`OFFLINE_CONTRACT_PASS`); four build file pins and queue/leader/city-list tokens matched. It checks the source marker in `gra-robocza/srcKopiaMaster/ui/cityPanel.ts`.
- Source structure: the contract source copy contains a drawer with `role="dialog"` and `<span id="cname">${city.name}</span>`. Current `The-Game/gra/src/ui/cityPanel.ts` has the same drawer/title element structure, but its span content is `${cityPanelTitle(city)}`. Thus the scoped selector is consistent with both source variants, although the exact source marker only binds to the old copy.
- Pinned-build integration: independently inspected the exact pinned `scratch/host-task14-cfbe3ae0-02/index.html`. It contains `civ-cs-drawer` and queue/general tokens, but has zero occurrences of `id="cname"` and zero occurrences of `span#cname`; its only `cname` occurrence is the CSS selector `.civ-cs #cname`. The `contractCheck()` does not search the pinned build for the city-title marker. Therefore the source-faithful synthetic callback test does not establish that the exact pinned HTML emits the title it queries; runtime may BLOCK at missing active-city identity.
- Queue and leader identity: current source renders recruitment queue rows with a plain visible name span and `data-recruit-idx` position, matching the callback's queue label extraction. General buttons include a visible label span separate from the aria-hidden star and optional badge, matching the callback's selection. Duplicate visible queue/leader labels intentionally BLOCK because public visible text cannot uniquely identify them.
- Negative city/queue/leader controls: synthetic wrong-city span, empty/duplicate queue labels, ambiguous/missing leader, and swapped city/order/leader are covered. No live city switch or actual public DOM was observed.
- Runtime: BLOCK / NOT RUN, per task. No Chrome, WSL, Codex subprocess, or product gameplay was used.

## Artifact identity

| Evaluated artifact | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 20223 | `60946977FF9D6F25BCC9FECD4E8A404C557E36D803F9F556D8E03AED10E434C5` |
| `README.md` | 4431 | `99EF5F3A0178368EEBF67E80D45A74788FBB9F9C788114B00B25BEA8E35475DA` |
| `RESULT.md` (current input bytes) | 2608 | `0F53077AC41921105E2A1E475F52BFEBDC676D418ABDDB402141CCEDB7023B85` |
| source copy `gra-robocza/srcKopiaMaster/ui/cityPanel.ts` | 320813 | `798C3A3031344220CB8131438BCF3E2877E7C82A4E9F63B637867569B61B6EAB` |
| current source `gra/src/ui/cityPanel.ts` | 649023 | `1D7AEA797ED80AD4746DB20E5715F40478FBF4B4223A2D671B8CEF6D02878E2F` |

The assigned seq7786 is SQLite provenance metadata, not an artifact byte count. The probe folder contains no sequence field. The `The-Game` checkout inspected is at `0168941e3d084207402bd8fc4c21457764b3f703`.

## Frozen build pins verified

| File | Bytes | SHA-256 |
|---|---:|---|
| `index.html` | 21656369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `audio-pack-1.js` | 39803262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `audio-pack-2.js` | 39999512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `audio-pack-3.js` | 11556324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

## Keyed result

`C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-02 RESULT/BLOCK 2026-12-28 19:26:11 UTC; session=UNKNOWN; turn=UNKNOWN; artifacts/SHA-256 and build pins listed above; tests: syntax PASS, offline contract PASS, callback/11 synthetic negatives PASS; source has span#cname but pinned build lacks id="cname" markup token and the contract does not check it; runtime BLOCK; limits: static sources and synthetic DOM only, no Chrome/host/product observation; seq7786 is SQLite metadata.`
