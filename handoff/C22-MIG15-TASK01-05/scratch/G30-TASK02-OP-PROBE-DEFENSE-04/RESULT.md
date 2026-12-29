# C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-04 — RESULT / BLOCK

UTC: 2026-12-28 19:51:21 UTC

## Result

**BLOCK for product qualification; public-click host-adapter self-test PASS.** This new copy adds a visible public tab action before every owner read. The default source-shaped DOM has the Miasto panel hidden under the `plony` tab. The adapter finds the unique visible city dialog and name, locates the unique visible `Miasto` tab button, clicks it if not already selected, waits for the owner badge to be visible, then reads balance and owner into the pinned validator.

## Tests

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-04/probe.cjs` — PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-04/probe.cjs --self-test` — PASS. Source-shaped tree follows public click-to-tab path and validates `1,000 → 980 → 980`, `AI → Gracz → Gracz`, expected delta `-20`.
- Expected blocks: hidden or ambiguous public tab button; owner remains hidden after click; foreign or hidden city; missing city name or owner; ambiguous owner; duplicate city dialog. Wrong expected owner is rejected by the validator.
- No Chrome, WSL, product, or host session was used. The DOM is a source-shaped structural model with a Playwright-locator-shaped adapter, not a browser-rendered product DOM.

## Limits and identity

Current source `cityPanel.ts` shows the default tab `plony`, a public button with `data-tab="miasto"`, and a click handler that rerenders the selected tab. The source checkout and pinned build file hashes were verified independently, but there is no evidence connecting that source checkout to the pinned bundle or a live runtime. Therefore the product qualification remains BLOCK. Public owner text distinguishes only `Gracz` / `AI`.

Operator session ID: `UNKNOWN`. Product session ID: `UNKNOWN`. Product turn ID: `UNKNOWN`.

## New artifacts

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `probe.cjs` | 25415 | `d83c96ad96f30af12a639a04b3adc40cafe9cf022d04b7047733e2c90d3f8b14` |
| `README.md` | 2315 | `f90677477ed0a45af9b8f14d0493cc2e3be7d7e43c03b087238131c5c4ebbf48` |

## Read-only pins

| Input | Bytes | SHA-256 |
| --- | ---: | --- |
| 7660 `selectors.json` | 1340 | `6bfd255d4cfcb89747cad5c4a6f5c6bea95bf954adee8385c074b4fab441a432` |
| 7660 `selector-config.test.cjs` | 3110 | `6241f1669af31d14da5ceef7e8592198b1587ffcf0d76a0017916b7b6a48c52c` |
| 7680 `probe.cjs` | 6317 | `665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0` |
| `The-Game/gra/src/ui/cityPanel.ts` | 649023 | `1d7aea797ed80ad4746db20e5715f40478fbf4b4223a2d671b8cef6d02878e2f` |
| `The-Game/gra/src/ui/hud.ts` | 120452 | `d541de0edf60b6ba06ec700928ea00dccb729a94246dcc56829c5a7a862feb77` |
| `The-Game/gra/src/ui/hudChip6c.ts` | 6177 | `696869709ea3f064dd6e09e4edc9350942c21de944fe35b3eebd9fff3c7fdbdd` |
| Pinned `index.html` | 21656369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |

C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-04 RESULT/BLOCK 2026-12-28 19:51:21 UTC; operatorSession=UNKNOWN; productSession=UNKNOWN; productTurn=UNKNOWN; artifacts: probe.cjs 25415 bytes SHA-256 d83c96ad96f30af12a639a04b3adc40cafe9cf022d04b7047733e2c90d3f8b14, README.md 2315 bytes SHA-256 f90677477ed0a45af9b8f14d0493cc2e3be7d7e43c03b087238131c5c4ebbf48; tests: syntax PASS, public-click host-adapter path PASS on source-shaped DOM, hidden/ambiguous tab and hidden-owner negatives BLOCK as expected; limits: structural synthetic DOM only, source-build/runtime relationship unproven, no Chrome/WSL/product session.

