# C22/MIG15/TASK02/G43/EVAL/WIZARD-DIPLOMACY-CHECK/01

**Verdict: PASS WITH NOTES — offline wrapper behavior only.** The actual `guideExistingPageToDiplomacy` wrapper was exercised with fake page objects. No Playwright browser, Chrome, host, install, product page, or save was used.

## Exact OP artifact pins independently recomputed

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `existing-page.cjs` | 19,624 | `4c95181416090615b828c6b0cb5e00fc8a693b89b228c54c414f8174e8d81008` |
| `existing-page.test.cjs` | 11,250 | `74b065a940b4b7c98749ad7e0b9bc98ee1cb02cf8ffc6095c9963aa872df57b6` |
| `input-pins.json` | 1,399 | `00267b6ceac792dfa9b6ded45664b3f7d6a2183747579e32dcc2d0995e45519e` |
| `README.md` | 3,070 | `e5686093cde8d05dc15f9766fe599b116ca757d1663810187deea0dc57a8e6cf` |
| `RESULT.md` | 2,468 | `01e378eb47482aa563219bed5e72ed70b3ceef335ee4c83c5661fa89084852ac` |
| `source-verification.json` | 1,417 | `6e68eee63bce26d5a99fdad3adefd41b4790b0e7e1000de3a1990cf14f9f32e4` |
| `verify-frozen-source.cjs` | 1,693 | `aa54234124b834ccb7b0ed65dbbab22a1c595484d397d4f8a03fe5adf0677eb9` |
| `artifact-pins.json` | 1,093 | `c68b344477627606eec18e9f2a7ce592d035c475ebf2a2360b813056dd4c898a` |

## Frozen source checks

The source root reports HEAD `0168941e3d084207402bd8fc4c21457764b3f703`. The pinned frozen root object `cfbe3ae0d762634ad423cfb641ab46e4d3675f81` is a tree object. For every path in `input-pins.json`, I independently checked the tree's blob ID, read its raw Git blob bytes, and recomputed the listed byte count and SHA-256:

| Frozen source path | Bytes | SHA-256 |
|---|---:|---|
| `gra/src/main.ts` | 3,118,332 | `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7` |
| `gra/src/ui/newGameFlow.ts` | 147,287 | `4d5de240495ba1af78eab940cafb0f8bd05847533b4822fe0216ef21a2cca473` |
| `gra/src/ui/mapLoadingOverlay.ts` | 8,678 | `6e9ff0da19cacda6fa5adb969bbf733a88802bd18778a4b7471dbc6039795cd9` |
| `gra/src/ui/interHumanDiplomacyHud.ts` | 14,541 | `f48b6d382c00118ee3d7fc3180ab765627e4b49d297af50878f9b15f1f28d32d` |
| `gra/data/e-start-params.json` | 4,250 | `28ac51fcfaa37a23eab8cc11c2496a9ef17519301331e5aabe38b8e2c3fc3979` |

The input record's prior claimed `main.ts` digest `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78` still does not match the recomputed raw blob digest. The OP package already records this caveat. I did not run its source verifier because it writes into the OP folder; source pins above were checked independently without changing OP artifacts.

## Offline execution

Both OP JavaScript files passed `node --check`. The OP fake-page test passed and reported 12 cases, with browser and host use false. The independent runner also executed the OP test and passed seven additional direct wrapper checks using fake pages, including:

- delayed loading observations followed by stable map evidence;
- exact wizard action sequence, from start through two human civilization selections and opening the interhuman diplomacy view;
- uniqueness rejection for duplicate visible start controls before any click;
- failed trial hit test blocks before actual click;
- AI seat selection, hotseat handoff, covered map, empty turn, and generation timeout each block;
- the proposal submit control is only trial-hit-tested and never actually clicked;
- the identical caller-owned page object is returned on success and block, with no `close()` call.

The successful path reports `offerClicked`, `mapClicked`, `sendClicked`, `commitClicked`, `turnChanged`, and `pageClosed` all false. This establishes wrapper behavior against the synthetic pages only, not host UI behavior.

## Reproduction

```powershell
node --check scratch/G43-TASK02-EVAL-WIZARD-DIPLOMACY-CHECK-01/test-runner.cjs
node scratch/G43-TASK02-EVAL-WIZARD-DIPLOMACY-CHECK-01/test-runner.cjs
node --check scratch/G43-TASK02-OP-WIZARD-TO-DIPLOMACY-01/existing-page.cjs
node --check scratch/G43-TASK02-OP-WIZARD-TO-DIPLOMACY-01/existing-page.test.cjs
node scratch/G43-TASK02-OP-WIZARD-TO-DIPLOMACY-01/existing-page.test.cjs
```

Only this EVAL folder was written.
