# C22/MIG15/TASK04/G30/EVAL/PARTIAL-PURCHASE-UI-SETUP/01

- Evaluation UTC: 2026-12-28 19:10:06 UTC.
- Input: `scratch/G30-TASK04-OP-UI-SETUP/`; assignment identifies it as seq7714. Inputs were not modified.
- Verdict: `BLOCK` for live UI preparation. Offline structure and synthetic guard checks pass.
- Session/turn IDs: `UNKNOWN` — no Chrome, product, or host session was opened.

## Independent checks

- `node --check runner.cjs`: PASS.
- `node runner.cjs --contract-check`: PASS (`OFFLINE_CONTRACT_OK`). It checks the fixed Playwright version, no `page.goto` token, selected required source strings, synthetic 12/42 city mismatch, hidden-panel boolean, and one 12-unit/11-affordable gold example. This is not a real UI observation.
- Pins: `playwright-core` is pinned to 1.56.1 in `package.json`. The runner has no product build file size/SHA pins and does not check the active page URL/build. It attaches to the first page in the first context where `window.__empireRecruitTestDebug` exists, so the active game build is not qualified by this artifact.
- Public UI integration: quantity `+`, `qty`, selected counter, basket summary, and buy button selectors match `empireRecruitPanel.ts`. The draft quantity and live basket are handled through rendered controls and text, and the runner never clicks the purchase button. However city IDs and candidate rows come from `window.__empireRecruitTestDebug` via `playerCityIds` and `rows`; that is a game test hook, not public UI. Thus this is a mixed test-hook/public-control preparator, not a fully public-DOM-only probe.
- City count constraints: normal preparation requires exact city ID array length 12 or 42 and selects a live row whose `capableCities` equals that target. It does not verify city ID uniqueness. The 12-versus-42 guard is a fabricated count check, not an observed shortage fixture. No actual 12- or 42-city game fixture was inspected.
- Hidden-panel negative: the offline oracle supplies `panelVisible:false`, which yields `EXPECTED_BLOCK`. Host code computes visibility with `isVisible().catch(() => false)` and does not first require exactly one connected panel element. A missing panel or selector error is therefore indistinguishable from a present-but-hidden panel and can falsely satisfy this negative.
- Resource cap: the synthetic test uses 12 requested and 110 of 120 gold, yielding cap 11. It does not exercise manpower/stock as the limiting resource, the 42-city case, malformed/ambiguous basket text, or actual game data. The live path parses visible basket values and requires the minimum resource cap to equal N-1.
- Cleanup: a draft can be entered through visible `+` controls after positive guards; catch attempts to clear it using visible `−` controls. Cleanup errors are swallowed, and the saved BLOCK report is written before cleanup, so a failed cleanup would not be recorded as such. This runner was not executed against a product, so no UI state was created here.
- Runtime: BLOCK / NOT RUN. No Chrome, WSL, product, Codex subprocess, page navigation, or runtime state creation was used.

## Byte pins

| Evaluated input | Bytes | SHA-256 |
|---|---:|---|
| `runner.cjs` | 11386 | `A46A4A212562F6DA1E1A5F62CE1353746028E4DCE8802B10BB4C69E1211F4F71` |
| `package.json` | 242 | `0C3242206284EF263E4865A14D42E2F5E9EC8C917A8521079AB63B94AB425133` |
| `README.md` | 1851 | `D4E2028B0A6CCFB1123595F18AF529632F171F6B9A0985AB3383F98331795387` |
| `RESULT.md` (current input bytes) | 1451 | `A3C2C7ED51DC29A7713264B72DB138051108651DC20ECE12C8A41BAB9D8CD5EC` |
| `TEST-RESULT.txt` | 436 | `9918A018C57184C5EC1314E029FE5830378DAFB82314730B52FECA9DB9784C73` |

Source cross-check: checkout `The-Game` is at `0168941e3d084207402bd8fc4c21457764b3f703`; source has the rendered `data-erp` controls and the test-hook `playerCityIds`. No active product build pin was present in the runner to bind these selectors to this checkout.

## Keyed result

`C22/MIG15/TASK04/G30/EVAL/PARTIAL-PURCHASE-UI-SETUP/01 RESULT/BLOCK 2026-12-28 19:10:06 UTC; session=UNKNOWN; turn=UNKNOWN; artifacts and SHA-256 listed above; tests: syntax PASS, offline contract PASS; synthetic hidden-panel/city-cap checks only; public-control integration partial because city/row setup uses test hook; no product build pin, hidden-panel guard conflates absent and hidden, no runtime; limits: no Chrome/WSL/product/session or state creation.`
