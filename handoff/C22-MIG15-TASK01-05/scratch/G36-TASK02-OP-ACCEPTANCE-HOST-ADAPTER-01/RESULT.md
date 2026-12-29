# C22/MIG15/TASK02/G36/OP/ACCEPTANCE-HOST-ADAPTER/01

**BLOCK — offline adapter delivered; host capture is blocked by the selector/fixture mismatch.**

## Artifacts

| File | Bytes | SHA-256 |
|---|---:|---|
| `host-adapter.cjs` | 8,400 | `D37E64596BC83F93B676400F9E52741CA0B60FC46DF3FEDE6D7CB8BE3961C404` |
| `offline-check.cjs` | 1,365 | `793972BCA1EEF1B0A10ABE61DA6B886E187E9186D7AA204529533A978F08D8EC` |
| `SELECTOR-MISMATCH.md` | 1,346 | `1F529F201F6EF6AA7C2AACD863728F567B72E8DAF90585D6DA72714328EA1A24` |

The adapter pins the producer to 5,477 bytes and SHA-256 `3b9b1e37f6d6d856a304fd2614226f49e7800cf70efc8c05850ceefd9e4e5a12`. It serves only the TASK14 directory after checking `index.html` identity (21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`), requires an absolute existing `C22_PLAYWRIGHT_MODULE`, enforces the documented flock attestation, launches headless/muted Chrome with its default sandbox and a fresh isolated profile, binds a dynamically allocated port to loopback, and creates the result with the producer's `wx` writer.

## Checks run

- `node --check scratch/G36-TASK02-OP-ACCEPTANCE-HOST-ADAPTER-01/host-adapter.cjs` — PASS.
- `node --check scratch/G36-TASK02-OP-ACCEPTANCE-HOST-ADAPTER-01/offline-check.cjs` — PASS.
- `node --check scratch/G34-TASK02-OP-ACCEPTANCE-CAPTURE-01/producer.cjs` — PASS; producer pin separately verified.
- `node scratch/G36-TASK02-OP-ACCEPTANCE-HOST-ADAPTER-01/offline-check.cjs` — PASS: absent selector map, missing selector entry, duplicate selector strings, DOM count 0, DOM count 2, valid map, and callback source serialization round trip.
- TASK14 `index.html` static checks — `data-fixture-id: false`, `data-measure: false`, `__CFBE_ACCEPT_TRADE_CESSION_OBSERVER__: false`.
- `rg -n -F "data-fixture-id" The-Game/gra/src`, same check for `data-measure` and `__CFBE_ACCEPT_TRADE_CESSION_OBSERVER__` — no matches. The combined command returned exit 1 because all three searches found no match; this is the recorded mismatch evidence.

## Selector mismatch

The pinned producer requires `main[data-fixture-id="g32-fixture-host-isolated-01"]` and actual visible UI selectors for gold, cession, trade, and read. TASK14 is the game build, not the isolated fixture. No exact, unique selector map for those four values was identified in TASK14 or game sources. Adapter does not inject a fixture, add markup, infer values, or substitute text selectors. It will BLOCK before browser launch when the selector map is absent; if supplied, it checks fixture and measurement selector counts before capture.

## Exact host command (not run)

```powershell
wsl.exe -d Ubuntu --exec flock -n /workspace/scratch/c22-heavy.lock powershell.exe -NoProfile -NonInteractive -Command "$env:C22_HOST_FLOCK_HELD='1'; $env:C22_HOST_FLOCK_ATTESTATION='wsl-flock:/workspace/scratch/c22-heavy.lock'; $env:C22_PLAYWRIGHT_MODULE=(node -p `"require.resolve(require('node:path').resolve(process.cwd(),'../gpu-check/node_modules/playwright-core'))`"); node .\scratch\G36-TASK02-OP-ACCEPTANCE-HOST-ADAPTER-01\host-adapter.cjs --result .\scratch\G36-TASK02-OP-ACCEPTANCE-HOST-ADAPTER-01\host-result.json"
```

The host command was not run. It has no valid measurement selector map because the pinned game build lacks the required observability contract. No Chrome, WSL, Codex, game/runtime, or host command was started. There is no host/P7/P8 qualification and no acceptance evidence.
