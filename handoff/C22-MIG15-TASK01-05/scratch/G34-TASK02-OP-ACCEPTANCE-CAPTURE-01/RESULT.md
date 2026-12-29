# C22/MIG15/TASK02/G34/OP/ACCEPTANCE-CAPTURE/01

**Status: BLOCK for host acceptance capture; offline producer and incomplete-data checks are ready.** No Chrome or product runtime was started. This directory contains a new producer contract and an offline test; it does not change the existing G33 validator or its authorship.

## Producer behavior

`producer.cjs` exports `capturePublicUi(page, chrome, measurementSelectors)`, `validateArtifact`, and `writeArtifact`. Capture reads the fixture's real `innerText()` and each named reading (`gold`, `cession`, `trade`, `read`) directly from unique public-UI selectors. It records source, URL, selector, and UTC observation time for each reading. Validation blocks absent/empty text, malformed or impossible UTC, missing Chrome measurements, invalid/forbidden remote debugging ports, or any missing one of the four readings. `writeArtifact` creates a new result file only (`wx`) to avoid overwriting evidence.

The contract currently pins the fixture ID/text from the 8089 isolated-fixture basis. The capture API is compatible with a Playwright page supplied by a host adapter. It does not launch Chrome or connect to a product UI by itself.

## Focused offline checks

- `node --check` on `producer.cjs`: PASS.
- `node --check` on `test.cjs`: PASS.
- `node test.cjs`: PASS. A complete fixture plus four measurements is accepted; missing fixture text, empty cession text, missing read measurement, invalid UTC, and port 9222 are BLOCKed. A mock page check confirms the producer preserves actual `innerText()` as `fixture.text`.
- These are contract checks with an in-memory page double. They do not prove a Chrome process, public product UI, real gold/cession/trade/read values, save/load behavior, or any runtime acceptance result.

## Source pins

| Source | Bytes | SHA-256 | Use |
|---|---:|---|---|
| `HOST-INBOX-G34.md` | 3771 | `0e3d234c120b2ad19d8d278a636780d062b3b4edb72e84bca34d58be154c024c` | v79 task wording; names 8217 and 8089 |
| `scratch/C22-MIG15-R3/TASK02/acceptance-scenario-revised.md` | 11448 | `97babda61b62f29b84cfce972b2bca157cbf5cd5d11fa7db8e82875e0e4d967e` | gold, cession, trade, readback scenario requirements |
| `scratch/G32-TASK02-OP-FIXTURE-HOST-01/launcher.cjs` | 14025 | `c4c31f401dab65332c70b415d0b6b94b7944a38afa2004c8f53247d2680602da` | 8089 host fixture and Chrome launch basis |
| `scratch/G33-TASK02-OP-FIXTURE-ASSERTIONS-01/fixture-assertions.cjs` | 3689 | `e6bc2be8fef1353976bcafad058d74ccd4741368b4c9154d9ecd84a9d1566e36` | read-only defect context; not imported or modified |
| `scratch/G33-TASK02-EVAL-FIXTURE-ASSERTIONS-01/RESULT.md` | 3369 | `3ea413fff4d9040ea74db6cc67ccf60439d7f5773a81bfbde0d7637d5c8decf8` | evidence for launcher fixture.text mismatch and UTC/Chrome validation gaps |

The handoff refers to “8217” but no corresponding 8217 artifact or unambiguous source path was found in the accessible workspace. The available #43 gold/cession/trade/read scenario basis is the R3 acceptance document above. This pin gap remains a limitation.

## Host command preparation

Intended host invocation shape, **not executed** (and not yet executable as written because a host adapter that supplies the real public-UI page and selector map is not part of this offline delivery; see `HOST-COMMAND.txt`):

```powershell
wsl.exe -d Ubuntu --exec flock -n /workspace/scratch/c22-heavy.lock powershell.exe -NoProfile -NonInteractive -Command "$env:C22_HOST_FLOCK_HELD='1'; $env:C22_HOST_FLOCK_ATTESTATION='wsl-flock:/workspace/scratch/c22-heavy.lock'; $env:C22_RESULT_FILE='scratch/G34-TASK02-OP-ACCEPTANCE-CAPTURE-01/host-result.json'; node .\scratch\G34-TASK02-OP-ACCEPTANCE-CAPTURE-01\host-adapter.cjs --headless=new --mute-audio --remote-debugging-address=127.0.0.1 --remote-debugging-port=0 --result $env:C22_RESULT_FILE"
```

The eventual adapter must write only to the separate `host-result.json`, keep the public UI host-owned and isolated, and pass observed runtime metadata plus the page to this module. This command is a handoff template, not runtime evidence.

## Limits

Host UI measurements are absent; runtime status therefore remains BLOCK. The `8217` source pin is unresolved. The host command needs its real adapter and exact public-UI selectors before execution. No result here establishes gold settlement, city cession, trade, or readback behavior.
