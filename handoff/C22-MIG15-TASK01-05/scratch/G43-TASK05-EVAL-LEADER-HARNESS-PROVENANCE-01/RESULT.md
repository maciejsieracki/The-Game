# Independent EVAL — TASK05 leader harness provenance

Key: `C22/MIG15/TASK05/G43/EVAL/LEADER-HARNESS-PROVENANCE/01`
Status: **BLOCK_HOST_EXECUTION; provenance resolved; no product PASS.**

## Recomputed OP pins (SQLite events 14078–14082)

| Event | Artifact | Bytes | SHA-256 | Recomputed |
|---|---|---:|---|---|
| 14078 | `scratch/G43-TASK05-OP-LEADER-HOST-HARNESS-01/adapter/leader-host-adapter.cjs` | 13,763 | `0fb6d73019ca828eb41bc595d10ff489603657adfaaada53883f3cbf7642d11e` | match |
| 14079 | `scratch/G43-TASK05-OP-LEADER-HOST-HARNESS-01/isolated-gra/src/main.ts` | 3,118,332 | `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7` | match |
| 14080 | `scratch/G43-TASK05-OP-LEADER-HOST-HARNESS-01/isolated-gra/tools/army-auto-recruit-general-live-test.cjs` | 8,132 | `2a04a41cd72a7e40942808f0387901b006e2fe48c9f88ae376b6825b19f7692c` | match |
| 14081 | `scratch/G43-TASK05-OP-LEADER-HOST-HARNESS-01/HOST-PLAN.md` | 4,870 | `5aa65166cbdd03da56c9e72bde51eb394a3674c6a972096f4008319f3729832f` | match |
| 14082 | `scratch/G43-TASK05-OP-LEADER-HOST-HARNESS-01/RESULT.txt` | 1,969 | `ba9b350de937d2c0419eb4d6662a6fefd681e26a4978875111d40d8f6dfc7b3c` | match |

## Official harness provenance and comparison

The official source exists in the already-local frozen repository object at `cfbe3ae0d762634ad423cfb641ab46e4d3675f81:gra/tools/army-auto-recruit-general-live-test.cjs`. Read-only `git ls-tree`/`git show` succeeded without network access or fetching. The frozen official source is 8,132 bytes, SHA-256 `2a04a41cd72a7e40942808f0387901b006e2fe48c9f88ae376b6825b19f7692c`; the copied OP candidate is byte-identical. Therefore the OP note that official-source provenance remained unresolved is superseded by this local evidence.

The official harness is a standalone runner that invokes Vite build to `/dev/shm/arglive-<pid>`, requires Playwright, launches Chromium, visits a `file://...index.html?playtest=mapa&civTest=1` page, writes fixed slot `arg-live-slot`, then removes its build directory. It is not a safe host-page adapter and must not be run as the host test: it launches a browser itself and its save-slot name is fixed.

The actual frozen `gra/src/main.ts` is pinned by event 14079. The frozen built index inspected locally is 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`. This proves only that a local build artifact exists; it does not prove which bundle a real page loaded.

## Adapter and evidence boundary

The adapter accepts a caller-owned page and checks the requested test URL/profile attestation; it does not establish loaded-bundle provenance by itself. Its hook readbacks expose queued intent (`id`, `followGeneral`, `rallyGeneralId`) and player rally units (`id`, target, coordinates, planned march). The production code stores `typeId: rec.id` and carries `rallyGeneralId` into a produced unit. The test hook does not expose a queue-entry ID tied to a produced unit, the produced unit `typeId`, or owner/type fields in `rallyUnits`.

Most importantly, a newly observed unit ID with a `rallyGeneralId` and planned march proves target assignment/readback, not delivery, arrival, or successful handoff to a commander. The hooks do not observe explicit delivery confirmation, do not verify commander liveness at completion, and cannot reorder the RuntimeUnit/stack sequence. `killGeneral` is a test-only array removal and is not evidence for ordinary death processing. Therefore adapter pass-like observations are not delivery proof and cannot yield real-page/product PASS.

## Safe host prerequisites / current block

Host execution remains blocked. A future host owner would first need an explicitly authorized, exclusive disposable host profile and isolated build; verify exact source and loaded bundle hashes in that profile; use a unique run ID and slot; attest that the profile contains no user save; retain a lease until the report is pinned; and destroy the entire disposable profile afterward because the adapter has no save-slot deletion operation. The exact existing page must be supplied by the host owner and confirmed to be the disposable scratch instance. A stronger delivery test also needs a real observable delivery/arrival signal and stable unit type/owner/queue-entry identity; current hooks lack those observables. No browser, page, or product execution was performed in this EVAL.

Native completion provenance: OP completion event 14085 identifies child `01a2c133-ee3e-75c2-b5f1-3f7875c40a6f` and turn `01a2c1f8-fa9f-7f10-b8ab-7a1151b58c37`. This EVAL current native bind: child `01a2c140-144a-78c0-bc86-1fcd1ab52801`, turn `01a2c20a-051c-73b1-8e12-390a89a214bd`.

P8 HOLD. Workflow STOP.
