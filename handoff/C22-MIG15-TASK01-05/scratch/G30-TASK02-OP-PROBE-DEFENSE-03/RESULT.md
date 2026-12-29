# C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-03 — RESULT / BLOCK

UTC: 2026-12-28 19:41:35 UTC

## Result

**BLOCK for product runtime; source-shaped DOM contract test PASS.** Corrected city selectors now follow the pinned source renderer: visible `.civ-cs-drawer[role="dialog"][aria-label="Panel miasta"]`, its `#cname`, and the visible Miasto-tab owner badge with a direct `b.gold`. The old `#cs-miasto` selector was confirmed to match zero nodes in the constructed source-shaped DOM. The configured balance selector from 7660 is connected through its parent public chip `aria-label` to the 7680 validator.

## Tests

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-03/probe.cjs` — PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-03/probe.cjs --self-test` — PASS for a source-shaped structural DOM call path and compact exact balance text (`1 000 → 980 → 980`, owner `AI → Gracz → Gracz`).
- Expected rejects/blocks: foreign city, wrong owner, hidden panel, hidden owner, missing city name, missing owner badge, ambiguous owner badge, duplicate matching city panel.
- No Chrome, WSL Chrome, or product runtime was used. UI state and session turn remain unobserved.

## Limits and identity

The structural DOM model matches the source renderer's element relationships but is not a browser-rendered product DOM. The pinned build `index.html` file hash and source checkout HEAD were verified; no runtime behavior is inferred from searching for strings in the built bundle. Public owner text still distinguishes only `Gracz` and `AI`, not individual AI civilizations.

Product session ID: `UNKNOWN`. Product turn ID: `UNKNOWN`.

## New artifacts

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `probe.cjs` | 15559 | `a36a512283534f94a925dfc4700e24e8ccde24b2e73998798993d249c61ee692` |
| `README.md` | 2170 | `5fdf50b5c64dd801c25722c74b8e6b3776a9ee4c7fda4f8349cb8dde9d0a8fa7` |

## Read-only input pins

| Input | Bytes | SHA-256 |
| --- | ---: | --- |
| 7660 `selectors.json` | 1340 | `6bfd255d4cfcb89747cad5c4a6f5c6bea95bf954adee8385c074b4fab441a432` |
| 7660 `selector-config.test.cjs` | 3110 | `6241f1669af31d14da5ceef7e8592198b1587ffcf0d76a0017916b7b6a48c52c` |
| 7680 `probe.cjs` | 6317 | `665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0` |
| `The-Game/gra/src/ui/cityPanel.ts` | 649023 | `1d7aea797ed80ad4746db20e5715f40478fbf4b4223a2d671b8cef6d02878e2f` |
| `The-Game/gra/src/ui/hud.ts` | 120452 | `d541de0edf60b6ba06ec700928ea00dccb729a94246dcc56829c5a7a862feb77` |
| `The-Game/gra/src/ui/hudChip6c.ts` | 6177 | `696869709ea3f064dd6e09e4edc9350942c21de944fe35b3eebd9fff3c7fdbdd` |
| pinned `index.html` | 21656369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |


C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-03 RESULT/BLOCK 2026-12-28 19:41:35 UTC; session=UNKNOWN; turn=UNKNOWN; artifacts: probe.cjs 15559 bytes SHA-256 a36a512283534f94a925dfc4700e24e8ccde24b2e73998798993d249c61ee692, README.md 2170 bytes SHA-256 5fdf50b5c64dd801c25722c74b8e6b3776a9ee4c7fda4f8349cb8dde9d0a8fa7; tests: syntax PASS, source-shaped public DOM call PASS, foreign/hidden/missing/ambiguous negatives BLOCK as expected, expected owner/balance delta/readback PASS; limits: structural synthetic DOM only, no product runtime.
