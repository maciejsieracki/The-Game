# Result — C22/MIG15/TASK03/G37/OP/TWO-HUMAN-BOOT/01

Status: **offline artifact complete; host runtime not run**. Workflow remains **STOP**, **P8 HOLD**, no LIVE, and no product edits.

## Delivered

- `two-human-boot.cjs`: host-only Playwright CDP runner for the public UI sequence: new-game wizard, second hot-seat toggle, distinct second civilization, game start, first-seat observation, ordinary handoff, second-seat observation, and opening the offer composer without submitting.
- `two-human-boot.test.cjs`: offline unit tests for two distinct human seats, incomplete/duplicate human seats, and rejection of an AI assignment overlapping a human seat.
- `README.md`: host command, offline checks, and runtime limits.

## Offline verification

Commands run:

```text
node --check scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.cjs
node --test scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.test.cjs
node scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.cjs --offline-check
node scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.cjs --offline-check --invalid-ai
```

Result: syntax check succeeded; 3 tests passed; the two CLI negatives rejected duplicate human seats and an AI assignment overlapping a human seat. No Chrome, CDP endpoint, host command, game, WSL, Codex CLI/runtime, or product runtime was invoked. These are offline checks only, not a runtime PASS.

## Build evidence inspected

The runner’s public UI selectors and step ordering were checked against `scratch/host-task14-cfbe3ae0-02/index.html`. Exact input pin: **21,656,369 bytes**, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`. The build describes the `.civ-newgame` wizard, `.seat2-toggle-btn` labeled “Dodaj drugiego gracza (hot-seat),” the second-seat `.epoch-navhint`, the `Rozpocznij grę` transition, and public `.hot-seat-handoff-overlay` controls. This static inspection is not proof of runtime behavior.

## Host command

```powershell
$env:C22_PLAYWRIGHT_MODULE = '<absolute host-provided path to playwright-core>'
$env:C22_CDP_ENDPOINT = '<host-owned CDP endpoint>'
$env:C22_TWO_HUMAN_BOOT_OUTPUT = 'scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/host-result-<unique>.json'
node scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.cjs --host-run
```

Host execution is not performed by this task.

## Artifact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `two-human-boot.cjs` | 10,356 | `2c906182e83b7a05618849cc35dab76dcaa17ce6bc9486b746eccb91ffc14b2b` |
| `two-human-boot.test.cjs` | 823 | `f5a246a8472c7de4b441414aa9037cebc10f9573f9cac5f1008c64e6cf1d90da` |
| `README.md` | 1,901 | `c086e65da9bfe71dc6f3b42c5f1ba0229e8f42ec9bca39528adb2268bd39eac4` |
