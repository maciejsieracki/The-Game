# C22/MIG15/TASK02/G30/EVAL/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-02

- Evaluation UTC: 2026-12-28 19:32:30 UTC.
- Input: `scratch/G30-TASK02-OP-PROBE-DEFENSE-02/`, assigned SQLite seq7728.
- Verdict: `BLOCK` for live public UI. The configured reader→validator call path passes synthetic tests, but its configured city/owner selectors do not match current source DOM.
- Session/turn IDs: `UNKNOWN` — no product session was opened.

## Independent checks

- `node --check probe.cjs`: PASS.
- `node probe.cjs --self-test`: PASS for synthetic valid `100→80→80` and `AI→Gracz→Gracz`, duplicate-owner BLOCK, and unchanged-balance rejection. It verifies the configured reader and validator functions are loaded from their pinned files and wired together.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-01/probe.cjs --self-test`: PASS for the imported validator's standalone negatives: wrong owner, ambiguous owner, no debit, and second debit. Those wrong-owner and second-debit cases are not exercised through the DEFENSE-02 reader→snapshot→validator call path; DEFENSE-02 integrated self-test includes no wrong-owner or second-debit fixture.
- `node scratch/G30-TASK02-OP-SELECTOR-CONFIG/selector-config.test.cjs`: PASS, but synthetic DOM only. It tests selector uniqueness with hand-made elements, not the current game source tree.
- Selector integration defect: config 7660 supplies city selectors `#cs-miasto #cname` and `#cs-miasto .mbadge`. Current `The-Game/gra/src/ui/cityPanel.ts` has no `#cs-miasto` selector/element. It renders a `.civ-cs-drawer[role="dialog"]` with `span#cname` and an owner `.mbadge` beneath that drawer. Consequently the integrated reader's city-name lookup is expected to match zero real elements and BLOCK before owner/balance validation. Even if the root selector were corrected, `.mbadge` is not owner-specific; source renders several badges including population/order and owner, so the exact-one reader would block unless narrowed to the owner badge.
- Synthetic DOM fidelity: `publicPage()` returns predetermined element arrays whenever the configured selector string is queried; it does not construct the source drawer tree and does not model `#cs-miasto` being absent. The positive integration test can therefore pass while the real selector path returns zero.
- Balance read semantics: `exactBalancePublicText()` correctly attempts to read exact public `aria-label`/`title` from the enclosing treasury chip for compact values. However the integrated self-test only uses plain `100`/`80` values and does not exercise compact text or the accessible-label/title path. The current source emits the exact compact note on the outer chip, separate from `.civ-hud-chip-val`.
- Wrong-owner scope: the imported validator compares against the expected public label, but city source labels owners only `Gracz` or `AI`; this distinguishes player versus AI ownership, not two different AI civilizations.
- Build/runtime: the defense pins configuration and validator inputs, but does not pin or verify a frozen game build/source DOM version. No Chrome, WSL, Codex subprocess, or product runtime was used.

## Artifact SHA-256

| Evaluated artifact | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 7460 | `2942C30F8F027A07EEEA506BFD6AC7A3C2B94C23A2C4873C2E2A9FBF853C98A6` |
| `README.md` | 2082 | `A63F84ED9FD969CB4B3ED741263FFFD119240D51CFD2626E83D4E40A0D4327BC` |
| `RESULT.md` (current input bytes) | 1960 | `C1BAFB7630F80DF8BC5B3DAF2F7718A997858873BD93DD5993C2EAF68F88E17B` |
| config 7660 `selectors.json` | 1340 | `6BFD255D4CFCB89747CAD5C4A6F5C6BEA95BF954ADEE8385C074B4FAB441A432` |
| config 7660 reader/test | 3110 | `6241F1669AF31D14DA5CEEF7E8592198B1587FFCF0D76A0017916B7B6A48C52C` |
| validator 7680 `probe.cjs` | 6317 | `665244BBE6CD61A888899F4435BEF5CF456F75C86213D3E0A719B2EDFADC8AD0` |
| current `gra/src/ui/cityPanel.ts` | 649023 | `1D7AEA797ED80AD4746DB20E5715F40478FBF4B4223A2D671B8CEF6D02878E2F` |

Source cross-check was against `The-Game` HEAD `0168941e3d084207402bd8fc4c21457764b3f703`. SQLite seq7728 is assignment metadata; the input directory does not contain that sequence field.

## Keyed result

`C22/MIG15/TASK02/G30/EVAL/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-02 RESULT/BLOCK 2026-12-28 19:32:30 UTC; session=UNKNOWN; turn=UNKNOWN; artifacts/SHA-256 listed above; tests: syntax PASS, integrated synthetic positive/ambiguity/no-debit PASS, standalone validator wrong-owner/no-debit/second-debit PASS, selector config synthetic test PASS; real selector root #cs-miasto absent in current source so integrated UI read blocks; runtime BLOCK; limits: no Chrome/host/product observation, no game build pin, owner label only Gracz/AI.`
