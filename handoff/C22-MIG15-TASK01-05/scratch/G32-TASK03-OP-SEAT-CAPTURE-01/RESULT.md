# C22/MIG15/TASK03/G32/OP/SEAT-CAPTURE/01 — BLOCK

Status: **BLOCK — runtime capture not run**  
Run UTC: 2026-12-28 21:21 UTC (preparation only)

## Reason

The requested public seat labels were not captured. The referenced source script `scratch/G30-host-ui-14.cjs` calls `chromium.launch({channel:'chrome', ...})` and performs creator/game UI clicks. Its execution would launch Chrome, which is expressly prohibited by this task's offline-only / no-Chrome boundary. The task also prohibits LIVE runtime and product changes. No labels are inferred or asserted.

The only available `8057` reference in the inbox text is the pointer in `HOST-INBOX-G32.md` to the procedure; no separate 8057 artifact was identified in the inbox file. No attempt was made to reconstruct its missing details.

## Isolated artifacts

| Path | Bytes | SHA-256 | Notes |
| --- | ---: | --- | --- |
| `scratch/G32-TASK03-OP-SEAT-CAPTURE-01/G30-host-ui-14-copy.cjs` | 5,886 | `847b133ad5a04f119d87fb431c46043c4900c6276af51eef4836af9c0165aa09` | Byte-identical copy of source script; not executed |
| `scratch/G32-TASK03-OP-SEAT-CAPTURE-01/RESULT.md` | See file | See below | This block report |

Source inspected: `scratch/G30-host-ui-14.cjs`, 5,886 bytes, SHA-256 `847b133ad5a04f119d87fb431c46043c4900c6276af51eef4836af9c0165aa09`.

## Commands and evidence

- `Get-Content -Raw -LiteralPath 'HOST-INBOX-G32.md'` — read G32 v70 assignment (file also contains a v71 header; this task was kept to its assigned v70 scope).
- `Get-Content -Raw -LiteralPath 'scratch/G30-host-ui-14.cjs'` — confirmed the script launches Chrome and writes `scratch/G30-host-ui-14.json`.
- `Copy-Item -LiteralPath 'scratch/G30-host-ui-14.cjs' -Destination 'scratch/G32-TASK03-OP-SEAT-CAPTURE-01/G30-host-ui-14-copy.cjs'` — copied the source into the required new isolated directory.
- `node --check .\scratch\G32-TASK03-OP-SEAT-CAPTURE-01\G30-host-ui-14-copy.cjs` — PASS (syntax only; script was not run).
- `Get-FileHash -Algorithm SHA256 -LiteralPath 'scratch/G30-host-ui-14.cjs','scratch/G32-TASK03-OP-SEAT-CAPTURE-01/G30-host-ui-14-copy.cjs'` — both hashes match the value above.

## Limitations

No creator labels, post-Palace labels, or player-swap negative result are available. No Chrome, browser, game, or LIVE runtime was launched. Existing source or prior evidence files were not edited. A host-provided procedure compatible with the offline/no-Chrome limit, or authorization to perform the prescribed host run, is needed to obtain runtime evidence.
