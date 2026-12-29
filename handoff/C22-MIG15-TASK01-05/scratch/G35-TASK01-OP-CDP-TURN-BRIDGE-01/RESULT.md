# C22/MIG15/TASK01/G35/OP/CDP-TURN-BRIDGE/01 — RESULT

## Verdict

**PASS_OFFLINE_CONTRACT; BLOCK for authorized host execution and runtime observation.** The isolated launcher composes G32's pinned original-response capture with the G33 UI14 driver. It records DOM-visible state before and after the initial-game to first-turn city-placement transition and subscribes to actual CDP `Page` and `Runtime` events during the driver call. Changed main-frame identity, missing prompt evidence, or an observed main-frame cross-document navigation blocks the result. It does not replay HOST-RESPONSES.

## Verification

- `node --check` passed for `launcher.cjs` and `launcher.test.cjs`.
- `node --test scratch/G35-TASK01-OP-CDP-TURN-BRIDGE-01/launcher.test.cjs`: **5 passed, 0 failed**.
- Offline cases cover stable identity and before/after UI observations; a navigation event injected during the turn driver; final loader change; missing prompt; host preflight; absolute dynamic Playwright module resolution.
- No Chrome or host run was performed. The mock navigation interruption case establishes the offline gate only. It does not establish CDP delivery, Playwright host resolution, actual UI behavior, response retention, runtime, or P7.

## Host command

In the authorized host environment, after the host confirms the shared flock is held and supplies its absolute Playwright module entry path:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_DISPOSABLE_COPY_ID = '<host-assigned-disposable-copy-id>'
$env:C22_PLAYWRIGHT_MODULE = '<absolute-path-to-host-playwright-core-entry>'
node .\scratch\G35-TASK01-OP-CDP-TURN-BRIDGE-01\launcher.cjs --host-run
```

## Artifact pins

| Path | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G35-TASK01-OP-CDP-TURN-BRIDGE-01/launcher.cjs` | 10,838 | `a9be8bd0c2c1cba4aef82e8e9fa799b7ad650dd7f6e2912093524c129729ce52` |
| `scratch/G35-TASK01-OP-CDP-TURN-BRIDGE-01/launcher.test.cjs` | 3,769 | `511068461bade53e3277b613984becb5ba08f95b15db99dce384861db685f900` |
| `scratch/G35-TASK01-OP-CDP-TURN-BRIDGE-01/README.md` | 2,032 | `d30c020dde016fa4b0afcb7bf6a105cf48fea5ee1336e7e85bcc65f59d75cf9e` |
| `scratch/G35-TASK01-OP-CDP-TURN-BRIDGE-01/RESULT.md` | See keyed RESULT message for final self-pin | See keyed RESULT message for final self-pin |

Pinned source dependencies:

| Path | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G32-TASK01-OP-CDP-BUFFER-01/launcher.cjs` | 12,641 | `387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1` |
| `scratch/G33-TASK01-OP-TURN-CONTINUITY-01/ui14-driver.cjs` | 1,988 | `9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf` |

No product or prior report files were changed.
