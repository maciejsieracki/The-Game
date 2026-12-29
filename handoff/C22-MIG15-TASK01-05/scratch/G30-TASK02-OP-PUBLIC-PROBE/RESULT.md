# C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/01 — RESULT / BLOCK

UTC: 2026-12-28 18:48:49 UTC

## Result

**BLOCK — no product runtime was exercised.** The adapter has real public DOM reads for the visible empire balance, city panel city name, and owner badge. The available checkout/host evidence does not expose a reviewed public selector for the exact cession offer, its acceptance action, or the supported save/readback action. The no-balance fixture is also absent. I did not synthesize or click a fixture, and did not connect to product Chrome: the attempted `--host-run` stopped at its flock guard (`C22_HOST_FLOCK_HELD=1` missing) before connecting.

## Checks

- `node scratch/G30-TASK02-OP-PUBLIC-PROBE/probe.cjs --contract-check` — PASS. Pinned build bytes and SHA-256 verified. Callback source serialization test passed: closure-free callback reconstructed and ran; callback requiring an outer closure was rejected.
- `node scratch/G30-TASK02-OP-PUBLIC-PROBE/probe.cjs --host-run` — BLOCK / exit 2 at flock guard. No browser connection, game click, save, or state mutation occurred.
- Acceptance balance/owner transition and UI readback — BLOCK / NOT RUN: no approved fixture selectors/action and no active host flock/CDP endpoint were provided.
- Refusal with insufficient balance — BLOCK / NOT RUN: no visible insufficient-balance fixture or public refusal reason was available.

## Limits

This adapter captures public text; it cannot establish a production transaction ledger identity or prove settlement atomicity from DOM text alone. It records a city name with each owner read so owner values are tied to the selected city. A future host run must supply exact selectors from a disposable fixture, preserve the shared flock, and retain separate transaction/readback evidence if ledger settlement is in scope.

## Artifact integrity

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `probe.cjs` | 10267 | `473e6ca396ba28dc464b087df5a2569f3cb8d00bf6c2dab0a18676b9df6be6e8` |
| `package.json` | 219 | `4afed59ed5e5ab3c6be457b5202a7e6da4d4fa24735116a3b5928d2d7228e7b4` |
| `README.md` | 2476 | `41664559be2d0152b5085e77a034e07d29619dbd2239d3bc442442c70d8c0536` |
| `runs/20261228T184752812Z-cbe49a1c/result.json` | 593 | `b4f6c1d9561e7ce4fb670a0cf880913abbc7aaa9898eecbbb91c5e0944caa572` |
