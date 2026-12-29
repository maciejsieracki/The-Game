# C22/MIG15/TASK05/G38/OP/BUILDING-COMPLETION/01

Status: OFFLINE_PASS. Chrome/runtime not run; no runtime PASS claimed.

Artifact: `building-completion.cjs`

Bytes: 13,569

SHA-256: `3aa43eeb89df7f628b9d11c744428945be2f906bc5aed3a82e7d247eed25116e`

Baseline verified: `scratch/G37-TASK05-OP-QUEUE-ACTION-DRIVER-01/queue-action-driver.cjs`, SHA-256 `1913cdade32cf4341ae6860d50a0b69672950c9f4252a19906a953bcc7493301`.

## Offline checks

`node --check scratch/G38-TASK05-OP-BUILDING-COMPLETION-01/building-completion.cjs` succeeded.

`node scratch/G38-TASK05-OP-BUILDING-COMPLETION-01/building-completion.cjs --offline-test` returned `OFFLINE_PASS`:

- cancellation / removed queue row without building rejected
- different visible city rejected
- queue disappearance alone rejected
- wrong save reread slot rejected
- synthetic exact-city production plus public save reread accepted

No browser, game runtime, WSL, or Codex CLI was used.

## Host command

Run on the host with an already-open game tab and host-provided absolute Playwright Core module path. Set `C22_EXPECTED_CITY`, `C22_EXPECTED_BUILDING`, `C22_QUEUE_LABEL`, `C22_QUEUE_INDEX`, and `C22_SAVE_LABEL` to exact visible values for the target city/production. Capture the pre-production baseline first, then after production run the observation command:

```powershell
$env:C22_PLAYWRIGHT_MODULE = 'C:\absolute\host\path\node_modules\playwright-core\index.js'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_EXPECTED_CITY = 'exact visible city heading'
$env:C22_EXPECTED_BUILDING = 'exact visible building name'
$env:C22_QUEUE_LABEL = 'exact visible production row'
$env:C22_QUEUE_INDEX = '0'
$env:C22_SAVE_LABEL = 'G38 building completion reread'
$env:C22_BUILDING_COMPLETION_OUTPUT = (Join-Path (Get-Location) 'scratch\G38-TASK05-OP-BUILDING-COMPLETION-01\before-production.json')
node scratch/G38-TASK05-OP-BUILDING-COMPLETION-01/building-completion.cjs --snapshot
$env:C22_BEFORE_STATE_JSON = (Join-Path (Get-Location) 'scratch\G38-TASK05-OP-BUILDING-COMPLETION-01\before-production.json')
$env:C22_BUILDING_COMPLETION_OUTPUT = (Join-Path (Get-Location) 'scratch\G38-TASK05-OP-BUILDING-COMPLETION-01\host-result.json')
node scratch/G38-TASK05-OP-BUILDING-COMPLETION-01/building-completion.cjs --observe-completion
```

The host run observes public DOM, waits for both target-row disappearance and building-count increase, then saves and reloads through public UI and checks the exact city/building again. It does not advance turns or alter production. Host runtime success remains unestablished until that command is actually run and its output reviewed.
