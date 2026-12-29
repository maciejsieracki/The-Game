# C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-01 — RESULT / BLOCK

UTC: 2026-12-28 18:58:33 UTC

## Result

**BLOCK for product qualification; defense logic self-tests PASS.** This new isolated copy enforces one exact owner reading, a fixture-specified expected owner, an exact expected balance delta for a paid offer, and no balance movement between acceptance and readback. It rejects the four requested negative cases. `scratch/G30-TASK02-OP-PUBLIC-PROBE/` was not modified.

## Tests

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-01/probe.cjs` — PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-01/probe.cjs --self-test` — PASS for the synthetic valid case; expected rejections: wrong owner, two owner readings, unchanged balance on a paid offer, and second debit after readback.
- Callback source serialization — closure-free PASS; closure-dependent REJECTED.
- Product runtime / public DOM integration — BLOCK / NOT RUN. The self-test's snapshots are synthetic. No Chrome, CDP session, or product fixture was used.

## Limits

The current city owner panel exposes generic `Gracz` / `AI` labels; it may not distinguish individual civilizations. A host fixture must provide an expected label that the public panel can disambiguate. Compact balance text is accepted only when the HUD's public accessible label exposes its exact value. This artifact validates state assertions but does not connect to the product or prove settlement in production.

## Artifact integrity

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `probe.cjs` | 6317 | `665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0` |
| `package.json` | 191 | `c33c5d2dc1b63fb4050fb0b5899e2b6a20ede7646ab6988ae45a79c253836b9a` |
| `README.md` | 2000 | `81f84898061c6afdcc46e9aad7b01613f229ef564ee23e06ddebe12a5d53faa8` |
