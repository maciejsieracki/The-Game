# G42 TASK02 result

Key: `C22/MIG15/TASK02/G42/OP/ISOLATED-CDP-HOST/01`

Status: `READY_OFFLINE`; product/UI result: `UNKNOWN` pending the authorized host command. This work contains an isolated `--host-run` path and validated offline module contracts. It does not claim that a real Chrome export or the first public UI control was exercised in this workspace.

## Implementation

- `entry.cjs` is copied into this new directory, assigned the G42 key, and exports its actual `hostRun`, `verifyBuild`, `firstUnavailable`, build, and key symbols.
- `launcher.cjs` builds its own pinned local HTTP server on `127.0.0.1` with an ephemeral port, launches a separate sandboxed Chrome with mute and GPU enabled, creates a local CDP endpoint, then hands that endpoint to the entry. It rejects externally supplied CDP endpoints, requires the host flock marker/disposable copy ID, checks the actual `playwright-core` module exports before launch, and leaves the entry's no-send boundary intact.
- The entry's first unavailable/hidden/ambiguous/disabled control is surfaced in the host result. It stops before the send/commit control.

## Verification

`node --check` succeeded for both JavaScript files. `launcher.cjs --offline-check` returned `PASS_OFFLINE`, with Chrome not launched and no send click. It imported the real local modules and checked the four pinned assets plus missing flock, missing disposable ID, preassigned CDP, absent/duplicate/invisible/disabled control cases. See `offline-check.json`.

The 8595 result proves its own prior capture only: four exact frozen assets, one original response each, dynamic loopback, and no refetch. It supports the transport design; it is not evidence that this new host-run succeeded.

## Pending host observation

No Chrome/WSL/live/shared-CDP activity was performed here. Therefore the first unavailable public control on the current host page is `UNKNOWN` until the authorized isolated host invocation runs. The command and host requirements are in `README.md`. The workflow never clicks send.

## Artifact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `entry.cjs` | 7912 | `17AD1D17D9C601956ACA776D0889FB08DE332EF0609DE65816C5703B05663451` |
| `launcher.cjs` | 7642 | `85E432F35465C662FF5230314018B1D6C53A66D9B1A5DC9D55C33A9583D1B8BB` |
| `offline-check.json` | 1343 | `18D7BA51965A51B7DE5F305CECCEA92DC4211B579CB855851D3DF72891766454` |
| `README.md` | 2360 | `5351FB930C3025A7F8A56A94B219A4E8821165FEEC545CDB6106E9A6311E3891` |

Frozen source/build pins checked by the offline verification: the four `host-task14-cfbe3ae0-02` assets (same byte counts and SHA-256 values recorded in `offline-check.json`).
