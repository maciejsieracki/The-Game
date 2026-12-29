# C22/MIG15/TASK05/G37/OP/QUEUE-ACTION-DRIVER/01

Status: OFFLINE_PASS; host UI run not performed. Workflow remains STOP, P8 HOLD, no LIVE.

## Driver

`queue-action-driver.cjs` attaches only to an existing host `/gra/` tab over CDP. It provides public UI actions for cancelling an exact production or recruitment queue entry, saving through the open save dialog, and loading an exact visible slot through the open load dialog. `--snapshot` captures current public DOM state and a G35 observer snapshot. `--observe-completion` checks that the produced unit or building became visible independently of the queue row disappearing, then validates the post-production snapshot with the G35 observer. The G35 handoff binds recruitment rows; a production/building queue does not qualify for that observer handoff and returns BLOCK.

Selectors are tied to the exact candidate build input `scratch/host-task14-cfbe3ae0-02/index.html`. Its SHA-256 is `6D5853D1CA02C34CE524687D13D26909B6AAF8500458E10E8D58FC0186E76C26`, matching the hash recorded in its build log. Checked strings present in that built file include `.qitem[data-recruit-idx]`, `.qitem[data-queue-idx]`, `cs-prod`, `cs-build`, `cs-owned`, `civ-sl-row-title`, `civ-sl-name`, and `civ-sl-primary`. UI source also confirms `.civ-sl-row[data-slot]` and `.ash-card` unit markers.

Source files reviewed for exact structure and callback behavior:

- `The-Game/gra/src/ui/cityPanel.ts` — 1D7AEA797ED80AD4746DB20E5715F40478FBF4B4223A2D671B8CEF6D02878E2F
- `The-Game/gra/src/ui/saveLoadDialog.ts` — 1526CB061FCB5EC2252ADC85163AC6DAB38583F65F50BE775027F4EBD7049564
- `The-Game/gra/src/ui/armyStackHud.ts` — F69BB9444A67CBC809DC57B74A241B29C3BFC809D0A87A76F4DD91441193B2EB

## Offline verification

```powershell
node --check scratch/G37-TASK05-OP-QUEUE-ACTION-DRIVER-01/queue-action-driver.cjs
node scratch/G37-TASK05-OP-QUEUE-ACTION-DRIVER-01/queue-action-driver.cjs --offline-test
```

Both succeeded. Negative cases reject a cancellation at the wrong queue index, a missing/wrong load slot, and a disappearing row without a new visible produced unit/building marker. A synthetic valid trace passes. No Chrome, WSL, Codex CLI/runtime, game, or host command was invoked.

## Host-only commands

Only the host should run these with its authorized Chrome, approved isolation/flock, and the absolute `C22_PLAYWRIGHT_MODULE` path. First open the intended city panel or the save/load dialog in the existing game tab. Use a fresh output filename for each invocation because output uses exclusive-create semantics.

```powershell
$env:C22_PLAYWRIGHT_MODULE = 'C:\absolute\host\path\node_modules\playwright-core\index.js'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_QUEUE_DRIVER_OUTPUT = (Join-Path (Get-Location) 'scratch\G37-TASK05-OP-QUEUE-ACTION-DRIVER-01\host-snapshot.json')
node scratch/G37-TASK05-OP-QUEUE-ACTION-DRIVER-01/queue-action-driver.cjs --snapshot
```

Production queue cancellation uses `C22_QUEUE_INDEX` and exact visible `C22_QUEUE_LABEL`; recruitment cancellation uses the recruitment row index. Save uses `C22_SAVE_LABEL`; load uses the exact visible `C22_SAVE_SLOT`. Example action forms:

```powershell
$env:C22_QUEUE_INDEX = '1'; $env:C22_QUEUE_LABEL = 'Swordsman'
$env:C22_QUEUE_DRIVER_OUTPUT = (Join-Path (Get-Location) 'scratch\G37-TASK05-OP-QUEUE-ACTION-DRIVER-01\host-cancel.json')
node scratch/G37-TASK05-OP-QUEUE-ACTION-DRIVER-01/queue-action-driver.cjs --cancel-production

$env:C22_SAVE_LABEL = 'G37 review save'
$env:C22_QUEUE_DRIVER_OUTPUT = (Join-Path (Get-Location) 'scratch\G37-TASK05-OP-QUEUE-ACTION-DRIVER-01\host-save.json')
node scratch/G37-TASK05-OP-QUEUE-ACTION-DRIVER-01/queue-action-driver.cjs --save

$env:C22_SAVE_SLOT = 'exact-slot-id-from-visible-list'
$env:C22_QUEUE_DRIVER_OUTPUT = (Join-Path (Get-Location) 'scratch\G37-TASK05-OP-QUEUE-ACTION-DRIVER-01\host-load.json')
node scratch/G37-TASK05-OP-QUEUE-ACTION-DRIVER-01/queue-action-driver.cjs --load
```

For completion observation, first take a `--snapshot` while the target unit is at the head of the recruitment queue, then use that file as `C22_BEFORE_STATE_JSON` after the turn completes. Set `C22_EXPECTED_CITY`, `C22_QUEUE_KIND=recruitment`, `C22_QUEUE_INDEX`, `C22_QUEUE_LABEL`, `C22_COMPLETION_KIND=unit`, and exact `C22_COMPLETION_LABEL`; run `--observe-completion` with a fresh output filename. A row disappearance without a newly visible unit marker fails. This command observes and validates; it does not advance the game or claim a runtime pass.

## Artifact pin

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `queue-action-driver.cjs` | 12,969 | `1913CDADE32CF4341AE6860D50A0B69672950C9F4252A19906A953BCC7493301` |
| Reviewed build `index.html` | 21,656,369 | `6D5853D1CA02C34CE524687D13D26909B6AAF8500458E10E8D58FC0186E76C26` |
