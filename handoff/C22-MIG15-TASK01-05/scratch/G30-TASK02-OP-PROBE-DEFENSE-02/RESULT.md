# C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-02 — RESULT / BLOCK

UTC: 2026-12-28 19:08:32 UTC

## Result

**BLOCK for product/UI runtime qualification; integrated synthetic call-path test PASS.** This new copy loads the pinned public selector configuration/reader from 7660 and validator function from 7680 without modifying either. The exercised path is configured DOM selector read → public snapshot extraction → validator.

## Tests

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-02/probe.cjs` — PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-02/probe.cjs --self-test` — PASS. The synthetic read path accepts `balance 100 → 80 → 80`, owner `AI → Gracz → Gracz`, expected delta `-20`.
- The configured owner selector matching two visible badges is BLOCKed by the imported 7660 `readUniqueVisible` before reaching the validator.
- An unchanged paid-offer balance (`100 → 100`) is rejected by the imported 7680 validator as delta `0` instead of `-20`.
- Input pins verified: selectors JSON 7660 (1340 bytes, SHA-256 `6bfd255d4cfcb89747cad5c4a6f5c6bea95bf954adee8385c074b4fab441a432`); selector reader/test 7660 (3110 bytes, SHA-256 `6241f1669af31d14da5ceef7e8592198b1587ffcf0d76a0017916b7b6a48c52c`); validator 7680 (6317 bytes, SHA-256 `665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0`).

## Limits

The DOM elements used in the test are synthetic. This verifies integrated function wiring and ambiguity/delta behavior, not selector uniqueness or text availability in a live product panel. No Chrome or product runtime was used. The public city panel may report generic `Gracz` / `AI`, which may not identify a particular AI owner.

## New artifact integrity

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `probe.cjs` | 7460 | `2942c30f8f027a07eeea506bfd6ac7a3c2b94c23a2c4873c2e2a9fbf853c98a6` |
| `README.md` | 2082 | `a63f84ed9fd969cb4b3ed741263fffd119240d51cfd2626e83d4e40a0d4327bc` |
