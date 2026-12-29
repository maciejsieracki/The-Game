# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/01 — BLOCK

- Result UTC: 2026-12-28 18:51:11 UTC.
- Runtime: BLOCK. `--host-run` stopped before opening Chrome because the approved host lock was not confirmed. No host CDP endpoint or fixture labels were available in this assignment, so no browser was connected and no city transition was performed.
- Public-source check: PASS. The pinned build contains public UI markup for city list buttons, recruitment queue positions, and selected-general buttons (`role=button`, `data-recruit-idx`, `data-erp="gen"`, `data-gen`, `aria-pressed`). This is source-level evidence only, not a rendered DOM observation.
- Offline contract check: PASS. All four pinned build files matched byte counts and SHA-256 values.
- Callback serialization: PASS for the exact `page.evaluate` callback serialized into a fresh `node:vm` realm with zero Node closure dependencies. This is a local callback regression check, not game evidence.
- Active-city A→B→A, live queue position, and leader indicator assertions: NOT RUN. They remain unverified pending approved host lock, CDP endpoint, and two distinct fixture city labels/queues.

## Commands

- `node --check scratch/G30-TASK05-OP-PUBLIC-PROBE/probe.cjs` — PASS.
- `node scratch/G30-TASK05-OP-PUBLIC-PROBE/probe.cjs --contract-check` — PASS (`OFFLINE_CONTRACT_PASS`).
- `node scratch/G30-TASK05-OP-PUBLIC-PROBE/probe.cjs --callback-test` — PASS (`callback-serialization-fresh-vm`).
- `node scratch/G30-TASK05-OP-PUBLIC-PROBE/probe.cjs --host-run` — BLOCK at missing approved-host-lock prerequisite; did not connect to Chrome.

## Artifact identity

See hashes in the keyed completion message. Build hashes recorded by contract check:

| File | Bytes | SHA-256 |
|---|---:|---|
| index.html | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| audio-pack-1.js | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| audio-pack-2.js | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| audio-pack-3.js | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |
