# C22/MIG15/TASK01/G30/OP/HOTSEAT-RECIPIENT-SWITCH/01 RESULT/BLOCK

Result UTC: 2026-12-28 19:15:40 UTC.  
Runtime verdict: **BLOCK / not run**. This task forbids Chrome, WSL, Codex, and private APIs; no separate disposable game copy or host observation JSON was supplied. No game state was opened or changed. Offline negative tests passed locally.

## Scope

Prepared a Node-only observation gate for the order `normal UI hotseat handoff -> public visible active-seat proof -> inbox open`. It rejects the previous seat when it is still visibly active, rejects inbox access before recipient confirmation, and rejects any offer creation. It does not inspect offer IDs or compare inbox/diplomacy rows, so it does not duplicate 7697.

## Inputs

- Latest host instruction read: `HOST-INBOX-G30.md`, v44, SHA-256 `9fe1e6b9933ddb207dd37028db8c81015361d4ab77a2523e7e2d2b30d4d1de84`.
- Build identity from the v44 host diagnostic: index SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- The earlier 7713-associated UI artifact was diagnostic-only and shows the new-game wizard / seat 2 setup, not an inbox recipient observation. It is not treated as this task's runtime evidence.

## Runtime limitations and IDs

The host observation has not been produced. Runtime recipient switching and inbox access remain BLOCK. No offers were created. Session ID and turn ID are UNKNOWN in this subagent context; no game session or turn was accessed.
The gate validates host-entered observations only; it cannot authenticate that a typed label was visible in the running product.

## Offline test results and artifact SHA-256

- `node --check recipient-gate.cjs`: PASS.
- `node --check recipient-gate.test.cjs`: PASS.
- `node --test recipient-gate.test.cjs`: PASS, 6/6. Coverage: correct proof order; previous-seat rejection; inbox-before-proof rejection; offer-creation rejection; private proof-source rejection; missing copy ID BLOCK.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `recipient-gate.cjs` | 5,593 | `9bee81d4a0e9717613b7f0767b814e2f2481f24ae651f3a9ff572013657a330a` |
| `recipient-gate.test.cjs` | 1,965 | `4680353cfacf9c8df15977f7a3ad78784e53c080a3b703c218f23e40eb090faf` |
| `README.md` | 3,346 | `18eb5491d15a7c9755622b30f6443cf31adb43352e1a252a8df16962bf51a846` |
