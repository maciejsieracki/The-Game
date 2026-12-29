# G42 TASK01 pin attestation appendix

Attestation key: `C22/MIG15/TASK01/G42/EVAL/PIN-ATTESTATION/01`
Observed UTC: `2026-12-29 08:51:57 UTC`

## Attested existing artifact

Read-only target (workspace-relative): `scratch/G42-TASK01-EVAL-PACKAGE-BAR-CHECK-01/eval-output.json`

Absolute path: `C:\Users\Maciej Sieracki\C22-Recovery\migration-C22\scratch\G42-TASK01-EVAL-PACKAGE-BAR-CHECK-01\eval-output.json`

Observed size: **1,890 bytes**  
Verified SHA-256: **`20dfe95a4aa7e22563a11680c157f851cccfd1d48e04fcb4809e5e410ecccc7f`**

## Comparison

The v103 inbox (`HOST-INBOX-G42.md`) states 1,890 bytes and SHA-256 `20dfe95a4aa7e22563a11680c157f851cccfd1d48e04fcb4809e5e410ecccc7f`. Both values match the bytes attested above.

Read-only SQLite source: `scratch/C22-MIGRATION-20261227.sqlite`, table `event`, `seq=8790`. The row is keyed `C22/MIG15/TASK01/G42/EVAL/PACKAGE-BAR-CHECK/01` and records path `scratch/G42-TASK01-EVAL-PACKAGE-BAR-CHECK-01/eval-output.json`, 1,890 bytes, SHA-256 `20dfe95a4aa7e22563a11680c157f851ccfd1d48e04fcdb4809e5e410ecccc7f`.

**Mismatch:** seq 8790's SHA-256 does not match the observed bytes or the v103 inbox hash. The existing G42 `RESULT.md` table repeats the seq 8790 hash, so its output hash claim is also inconsistent with the bytes. This appendix records the discrepancy; no CORRECTION was written because the attested bytes do not agree with seq 8790. The prior `eval-output.json` and `RESULT.md` were preserved unchanged.

No game qualification was performed.
