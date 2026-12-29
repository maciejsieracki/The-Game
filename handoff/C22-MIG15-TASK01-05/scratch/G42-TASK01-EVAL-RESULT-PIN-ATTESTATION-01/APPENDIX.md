# C22/MIG15/TASK01/G42/EVAL/RESULT-PIN-ATTESTATION/01

## Read-only attestation

Observed file: `scratch/G42-TASK01-EVAL-RENDERED-BAR-CHECK-01/RESULT.md`

- Observed size: **4,168 bytes**
- Programmatically computed SHA-256: **`adb87bc54c4c99cf58733aa939402cb71ca097f09ed380aae3682210169482f2`** (64 hexadecimal characters)
- SQLite source: `scratch/C22-MIGRATION-20261227.sqlite`, event seq **8906**, key `C22/MIG15/TASK01/G42/EVAL/RENDERED-BAR-CHECK/01`
- Seq 8906 records path `scratch/G42-TASK01-EVAL-RENDERED-BAR-CHECK-01/RESULT.md`, size **4,168**, SHA field **`adb87bc54c4c99cf58733aa939402cb71ca097f09ed380aae3682210169482f`** (**63 hexadecimal characters**)

## Comparison

The recorded size agrees. The recorded SHA does **not** exactly match the computed SHA: seq 8906's value is one hexadecimal character shorter (63 vs 64). The original author final answer available in this conversation identified the result path and verdict but did not state a hash, so it cannot independently confirm the 64-character value.

**No correction is supported by this attestation.** Preserve seq 8906 and the original RESULT.md; do not emit `verified_sha256` or `verified_size` as a correction pair. Product/game verdict remains **BLOCK**; this appendix is only a pin discrepancy report and performs no product requalification.
