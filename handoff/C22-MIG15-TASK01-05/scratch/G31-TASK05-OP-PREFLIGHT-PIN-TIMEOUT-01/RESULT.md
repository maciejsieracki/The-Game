# C22/MIG15/TASK05/G31/OP/PREFLIGHT-PIN-TIMEOUT/01 — RESULT

Result UTC: 2026-12-28 21:09:36 UTC

## Offline fixture outcome

PASS for the offline mock only. `runner.cjs` read `scratch/G30-host-pw1561/node_modules/playwright-core/package.json` and matched version `1.56.1` and SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`. With the exact bytes, the mock connection callback ran once. After changing one byte in memory, the same preflight rejected the dependency and the connection callback stayed at zero calls.

The runner started its own hanging Node child, observed its `ready` marker, and killed it at the 400 ms deadline. The child closed with `SIGTERM` after 412 ms, within the fixture's 2.9 second bound.

## Scope limit

No Chrome or LIVE was used. This does not exercise host transport code or qualify the seq 7998 WIP, and it supplies no missing ACK/START/cleanup receipt for 7998. Seq 7998 remains BLOCK for runtime/startup-cleanup qualification pending a host-integrated fixture and its own receipts. No UNKNOWN replay, product edit, P8 action, or old evidence edit was performed.

## Artifact hashes

| File | SHA-256 |
|---|---|
| `runner.cjs` | `19884c309d2095d3b28fa720f29594af07b41c0a723b9480b673566900cc20bf` |
| `README.md` | `5b74910ff65e5fb5b5252c97555e806ae9a92273c7c6a3d8b10f8cc2c6ea1a8d` |
