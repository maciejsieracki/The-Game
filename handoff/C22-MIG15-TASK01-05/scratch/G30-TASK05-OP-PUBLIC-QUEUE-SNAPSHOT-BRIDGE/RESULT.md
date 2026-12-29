# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-SNAPSHOT-BRIDGE/01 — BLOCK

- ACK / START: 2026-12-28T19:09:05Z. First activity: locate the event-7715 public probe and event-7683 validator files.
- Runtime: BLOCK. No Chrome, WSL, product runtime, private API, or existing-validator run was used. The existing public probe result in this workspace is BLOCK before Chrome; it contains no live A-B-A read to join.
- Implementation: copied both source files into this new directory and added a strict bridge which verifies public A-B-A queue/leader snapshots, checks agreement with the validator's lost-general ID and A states, and writes a sidecar into a copied validator-input JSON. It never invokes the validator and does not infer unavailable save-slot/unit fields from DOM labels.
- Offline tests: `node --check bridge.cjs` PASS; `node bridge.cjs --self-test` PASS (synthetic valid join accepted; missing public `data-gen` field rejected; mismatched general rejected); `node bridge.cjs --contract-check` PASS (both source copies and all four build pins verified).
- Known session ID / game turn ID: UNKNOWN / UNKNOWN.

## Pinned sources

| Copy | Bytes | SHA-256 |
|---|---:|---|
| `public-probe.cjs` (event 7715 source) | 17,483 | `5cf0e1bdad986812f85aaaef10c4ecc99606fffd55514defc1082b4fc3fa487d` |
| `save-readback-validator.cjs` (event 7683 source) | 7,446 | `2e79b5dc70d611dda55435e14dfadc7a99647607c8b91d526eb2c80515d0aa54` |

Host invocation is documented in `README.md`. It requires an approved public probe result and a separate existing-validator input with public save/readback evidence. The bridge does not treat the city-switch B snapshot as the validator's lost-general negative B.
