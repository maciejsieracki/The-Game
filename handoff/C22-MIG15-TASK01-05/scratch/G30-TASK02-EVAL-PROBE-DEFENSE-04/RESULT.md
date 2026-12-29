# C22/MIG15/TASK02/G30/EVAL/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-04 — BLOCK

- Result UTC: 2026-12-28 19:57:25 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace; no session or turn was accessed, and no replay was attempted. Assignment identifies input seq7893.
- Input `scratch/G30-TASK02-OP-PROBE-DEFENSE-04/probe.cjs`: 25,415 bytes, SHA-256 `d83c96ad96f30af12a639a04b3adc40cafe9cf022d04b7047733e2c90d3f8b14` (matches assignment).

## Assessment

The host-shaped path first finds the unique visible city drawer with exact city label, then requires exactly one visible `Miasto` tab button with that label. It clicks the public tab only if `aria-selected` is not true. The owner query is then required to match exactly one visible owner badge. The adapter does not directly remove `hidden` or otherwise force the panel open. Current source confirms default `activeDrawerTab='plony'`, non-selected tab panels carry `hidden`, and the `.civ-cs-tab` listener updates `activeDrawerTab` and rerenders after a normal click.

The structural self-test reproduces this behavior by creating a `plony`-selected tab, a hidden `miasto` panel, and a synthetic click handler that toggles `aria-selected` and hidden state. It then invokes the Playwright-locator-shaped host function for three fabricated snapshots: AI/1,000 before, Gracz/980 after, Gracz/980 readback. The imported validator accepts owner and delta. This demonstrates that the test harness follows a public-click-shaped path and does not manually expose the owner panel before read; it does not demonstrate a real product click or an actual ownership/balance change. Host functions accept supplied page objects and the file has no host-run command or actual Playwright integration.

The negative suite blocks a hidden or duplicate tab button, owner still hidden after clicking, foreign/hidden/duplicate city, missing title/owner, ambiguous owner, and wrong expected owner. One visibility limit remains: real host code relies on Playwright `isVisible()` for the tab and owner. `opacity:0` can still satisfy that predicate, and the code does not test ancestor `aria-hidden` or hit-target visibility. The synthetic locator likewise models visibility with layout rect presence only. Thus hidden-attribute cases pass, but all meanings of visually invisible are not covered.

The code pins selector/config/validator source, current UI source, and the build index file independently. There is no source-to-bundle provenance record or live DOM, so the pinned index hash plus current source does not prove that these selectors and tab behavior exist in the exact pinned build. This remains a required runtime/build link.

## Offline verification

- `node --check .../probe.cjs` — PASS.
- `node .../probe.cjs --self-test` — PASS (`PUBLIC_CLICK_TO_HOST_ADAPTER_SELF_TEST_PASS`). It prints synthetic validator results and negatives; it is not a game/runtime PASS. The test explicitly verifies the initially hidden owner is blocked and a synthetic click changes tab state before reading.
- No Chrome, WSL, Codex, product, or replay was used. Product session and turn were not accessed.

## Pinned inputs verified by self-test

- 7660 selector config: 1,340 bytes, `6bfd255d4cfcb89747cad5c4a6f5c6bea95bf954adee8385c074b4fab441a432`.
- 7660 selector test: 3,110 bytes, `6241f1669af31d14da5ceef7e8592198b1587ffcf0d76a0017916b7b6a48c52c`.
- 7680 validator: 6,317 bytes, `665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0`.
- `cityPanel.ts`: 649,023 bytes, `1d7aea797ed80ad4746db20e5715f40478fbf4b4223a2d671b8cef6d02878e2f`.
- `hud.ts`: 120,452 bytes, `d541de0edf60b6ba06ec700928ea00dccb729a94246dcc56829c5a7a862feb77`.
- `hudChip6c.ts`: 6,177 bytes, `696869709ea3f064dd6e09e4edc9350942c21de944fe35b3eebd9fff3c7fdbdd`.
- Pinned `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

Verdict: synthetic public-click path and validator integration PASS for covered cases; BLOCK for live UI, visually invisible owner cases beyond `isVisible()`, and exact-build compatibility. No game state was replayed or changed.
