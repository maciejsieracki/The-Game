# C22/MIG15/TASK04/G31/EVAL/ADAPTER-7945/02 — RESULT

- Result UTC: 2026-12-28 21:04:08 UTC
- SQLite authority: `scratch/C22-MIGRATION-20261227.sqlite`, read-only; max event seq 8031 at inspection.
- Assignment: seq 8010 RESERVED, 8011 SENT; ACK seq 8014 (2026-12-28T21:00:47Z); START seq 8015 (2026-12-28T21:00:50Z); native binding seq 8020 to child `01a2be74-9f1d-74e0-866f-c7875d19f286`, turn `01a2be74-9f81-7e41-91be-b558ff7b5851`, Luna high, item_33.
- Verdict: **BLOCK for public map-to-city adapter qualification and the requested negative-case proof.** The new captures provide a bounded UI observation for an empty-production card, with a matching `data-sp-open` value, but they do not establish or repair the absent public city-map marker.

## SQLite chain

Seq 7945 is `C22/MIG15/TASK04/G30/OP/HOST-MAP-CITY-ENTRY/DEFENSE-01`, RESULT/BLOCK: offline contract passed; no public marker host evidence; runtime BLOCK; the host session was unavailable; RESULT.md was absent and README was logged. The immediately prior public feasibility work is separately seq 7957–7958; seq 7979 records its BLOCK: static source link passed, public marker absent in source, city names ambiguous, runtime BLOCK, and ACK/START binding missing. I treated these as historical records, not as evidence of the current run. No DB rows were modified.

## Adapter and capture review

The host adapter's `markerGate` fails closed for zero public markers, similar/nonmatching names, duplicate exact names, hidden markers, and covered hit points. The offline contract function also includes synthetic duplicate-name and empty-marker cases. These are source-level/synthetic assertions only; no real map DOM is captured for them. The adapter requires an explicit public marker carrying `data-city-name`, while the existing static scan found the map badges are canvas/WebGL sprites and did not find that marker. Thus the absence case remains the live boundary, not a passed runtime case.

`G30-host-ui-13.json` shows one visible `Produkcja: Ateny / Kolejka pusta` card in the captured state. Its companion script requires exactly one button matching the “Otwórz” accessible name and records that button's `data-sp-open` as `prod-empty-city0`, then clicks it. `G30-host-ui-14.json` repeats that same path, opens the production panel, finds exactly one enabled `Buduj` control, and records a `Pałac` row before clicking it. The capture is useful evidence that this build can expose and open that one empty-city production card.

Limits: the scripts do not count every element with `data-sp-open="prod-empty-city0"` or verify that the selector value is unique in the whole DOM; the `getByRole(... /^Otwórz/)` count is narrower. Neither capture exercises two identical city names, duplicate exact public markers, a similar-name marker, or the no-marker path. The captures use a new-game flow and do not establish map marker availability or ownership. These production-card observations cannot be used as evidence for the map-city-entry adapter's requested negatives.

## Exact inspected artifact identities

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `scratch/C22-MIGRATION-20261227.sqlite` | 4,509,696 | `c0570f53f1b39449a2870945f50c1aa88897033276cf1aa4c799d47d3b9161ed` |
| `scratch/G30-TASK04-OP-PUBLIC-CITY-ENTRY-FEASIBILITY/RESULT.md` | 994 | `b59a988a46b908d9acb2b84400f2d412023fa1f7e7be9887b8aa52bc9cc1a614` |
| `scratch/G30-TASK04-OP-PUBLIC-CITY-ENTRY-FEASIBILITY/audit.cjs` | 5,295 | `d71ad37d60e52251a53daf8210638e7d8552f4d15f5d0cb1f590d0bf1ed221a2` |
| `scratch/G30-TASK04-OP-HOST-MAP-CITY-ENTRY-DEFENSE-01/runner.cjs` | 15,474 | `37ba7c17a51ab2d3c071813253a71cbc53c35b09249c6678412a35c8e510a762` |
| `scratch/G30-TASK04-OP-HOST-MAP-CITY-ENTRY-DEFENSE-01/README.md` | 3,151 | `3342040903b105cba0e55d34bdd8c6ee15dcf82aabb8bb4e4789480c3486884a` |
| `scratch/G30-host-ui-13.json` | 14,442 | `4281de04a4fd3220d5c579ac26ad208f2b571c384d5d5f35cf88f311c7624027` |
| `scratch/G30-host-ui-13.cjs` | 5,041 | `cd4ba5b4e5f92b007b4fcd2bc8ca5f4cbebf3058660ceefe030835d4ccef6490` |
| `scratch/G30-host-ui-14.json` | 16,234 | `6449cec747520860632a5451d6f55c13e7df27f42825e5f3667c33f1fa6ba3c8` |
| `scratch/G30-host-ui-14.cjs` | 5,886 | `847b133ad5a04f119d87fb431c46043c4900c6276af51eef4836af9c0165aa09` |

## Boundary

Read-only review only. No Chrome/host attach, LIVE, product changes, P8, or replay of UNKNOWN. No runtime test was run. The two UI JSON files are diagnostic captures (`diagnosticOnly: true`); their original host execution is not independently reproduced here. They are tied to the same pinned `index.html` SHA `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
