# C22/MIG15/TASK05/G40/OP/QUEUE-INTENT-IDENTITY/01

**Result: offline implementation and synthetic regression PASS. Product/runtime qualification: BLOCK.** New isolated WIP; not a defense of G38/G39. No product files changed. No Chrome, WSL, runtime, browser, or product edits used.

## Baseline and reproduced defects

- Base: `scratch/host-task14-cfbe3ae0-02`; frozen The-Game `gra/src` tree `cfbe3ae0`.
- G38 seq 8390 module: `scratch/G38-TASK05-OP-BUILDING-COMPLETION-01/building-completion.cjs`, 13,569 bytes, SHA-256 `3aa43eeb89df7f628b9d11c744428945be2f906bc5aed3a82e7d247eed25116e`.
- G39 EVAL seqs 8441–8442 contain the independent failure record and test artifact. The new `regression-8441-8442.cjs` imports the exact G38 module and reproduces: template-label cross-binding; target city heading plus unscoped queue item; and accepted “success” with empty queue/intent/leader readback. It then verifies that the replacement blocks when structured identity evidence is absent.
- Frozen build pin recorded by G39 EVAL: `index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

## Replacement contract

`queue-intent-identity.cjs` is a standalone structured-evidence verifier with `--verify <structured-snapshots.json>`. It binds city ID/name, template ID/name, a unique queue ID at the head, `followGeneral` plus `rallyGeneralId`, the exact queue tail and intent after production and reload, selected leader, actual produced-unit city/template/leader IDs, and exact save slot/label. It rejects missing fields. `--offline-test` accepts one synthetic valid trace and rejects seven identity/intent/readback mutations.

The frozen public building queue exposes index and rendered labels in the prior G38 observer, not proven city association or stable template ID. The previous queue observer also lacks public persisted recruitment-intent and actual spawned-unit leader evidence. Consequently the verifier has no host evidence to consume yet. Result remains BLOCK for game behavior; no production completion or save/readback is claimed.

## Checks run

```text
node --check scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/queue-intent-identity.cjs
node --check scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/regression-8441-8442.cjs
node scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/regression-8441-8442.cjs
node scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/queue-intent-identity.cjs --offline-test
```

All four commands succeeded. The regression command printed `REPRODUCED_8441_8442_GAPS_AND_REJECTED_BY_REPLACEMENT`; offline contract test printed `OFFLINE_PASS`, with seven negatives rejected. This is synthetic and source-level scope only.

Host requirements and limits are in `HOST-INSTRUCTIONS.md`. Do not construct missing IDs from visible labels. An authorized product change may be needed before this contract can be fed by the product's public UI.

## Artifact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `queue-intent-identity.cjs` | 10,924 | `727e70704fb52c44c24bd0ae2e359c441686a0197d11f5b8ebfe9e395f22c163` |
| `regression-8441-8442.cjs` | 2,358 | `3381f2609a52b2f930a197c39cd7df23048d2af73306beb38988bc2815e6c314` |
| `HOST-INSTRUCTIONS.md` | 1,721 | `d151a1abf91167cc2e92f401229172956b86a577cad10cd05e9cea5763db90e9` |
