# Result — G35 TASK04 OP EMPIRE INPUT

Key: `C22/MIG15/TASK04/G35/OP/EMPIRE-INPUT/01`

Status: `BLOCK` for public-UI scenario load and transaction capture; offline input contract delivered.

## Work completed

- Added `runner.cjs` to accept a save file path, parse a real serialized save, and validate exact 12/42 city count and unique city IDs.
- Added offline transition validation for costs and counters. The contract check rejects missing cities, duplicate city IDs, and a cost difference, and accepts a matching transition.
- Added the input format and host command in `README.md`.

## Block reason and scope

No host-provided existing 12/42 scenario save path was included with this assignment. The inspected game save UI loads local or remembered autosave slots and does not expose an arbitrary JSON file input in the available source. Without a save and a public-UI file-load path, a real load, post-action costs, and post-action counters cannot be captured here. The runner reports `INPUT_READY_HOST_UI_REQUIRED` after validating a supplied save; it does not claim that public UI has loaded it or that a transaction occurred.

No product files or old reports/evidence were changed. No Chrome, WSL, Codex-in-sandbox, or runtime/P7 PASS claim.

## Host command

On the authorized host, after the public UI file-load path is available and the actual save path is supplied:

```powershell
node scratch\G35-TASK04-OP-EMPIRE-INPUT-01\runner.cjs --file 'C:\absolute\host\path\scenario-save.json' --expected-cities 12
```

Use `42` for the 42-city scenario. Current command performs offline input validation only; the transaction needs an authorized public-UI capture stage.

## Offline verification

Run:

```powershell
node --check scratch\G35-TASK04-OP-EMPIRE-INPUT-01\runner.cjs
node scratch\G35-TASK04-OP-EMPIRE-INPUT-01\runner.cjs --contract-check
```

Exact artifact pins are listed below.

| File | Bytes | SHA-256 |
|---|---:|---|
| `runner.cjs` | 7731 | `7d91cda29c5360ce105f6105d7f3ba5af9985f24db10e0c2ba3c715a861acf6a` |
| `README.md` | 1771 | `ff50b0edf17a47e21d3c295a2387cdcdb343a3b0edb07bab774eb7abf43be1cf` |
