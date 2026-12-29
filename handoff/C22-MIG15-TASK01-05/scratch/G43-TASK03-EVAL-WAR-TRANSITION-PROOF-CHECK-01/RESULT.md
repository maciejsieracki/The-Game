# Independent EVAL — war transition proof

Key: `C22/MIG15/TASK03/G43/EVAL/WAR-TRANSITION-PROOF-CHECK/01`  
Reservation: coordinator-supplied committed/read-back seq 9326.  
Status: **WIP_NOT_QUALIFIED**. The coordinator reports that this EVAL was not authorized before it was sent. Preserve the work as WIP evidence; it does not qualify the OP and carries no PASS verdict.

## Preserved scope

The OP's six-case script was run before the authorization correction. The isolated evaluator also completed 11 assertion cases over DOM-shaped fixtures and source text. These are retained only as WIP observations and are not an authorized evaluation result.

Cases cover the frozen template selectors/fields; same counterparty, exact offer ID and turn continuity; expiry after the public deadline plus changed public war status; expiry-turn boundary; offer still present; post-deadline disappearance without war-state change; party mismatch; wrong offer ID; missing turns; missing `warText`; malformed public deadline; and pre-deadline disappearance/refusal-like outcome. Explicit refusal is not an offer-linked cause exposed by this public snapshot/API, so it cannot be proven from these inputs; pre-deadline disappearance blocks.

The pinned frozen source was checked for the `.da-card.them`, `.da-civname`, incoming `.da-negot` row with `data-negot-id`, `.da-meta`, formal `Stan:` label, and visible expiry label. No browser, Chrome host, game runtime, action, or product was used. The pinned guard reader was exercised with offline DOM-shaped fixtures. No OP file was edited, and no 9255/9256/9287 chain was replayed or qualified.

## Reservation readback limitation

The local SQLite views available in this evaluator workspace do not contain seq 9326: `audit-civ6/CIV6.sqlite` tops at seq 4872, `recovery/C22/CIV6.sqlite` at 4900, and `scratch/readback/C22/CIV6.sqlite` at 6635. The coordinator supplied the reservation instruction; this evaluator does not claim independent readback of that sequence from these local snapshots.

## Exact input pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G43-TASK03-OP-WAR-TRANSITION-PROOF-01/war-transition-proof.cjs` | 4097 | `2eb404d3619876b145ed00b8e7f25bd76047fac72f91a0026eb208d2698ee610` |
| `scratch/G43-TASK03-OP-WAR-TRANSITION-PROOF-01/test-war-transition-proof.cjs` | 3569 | `474c19c2bce630587de7911983d1467e0d5ac1383a0091204c1116949ad46e1a` |
| `scratch/G43-TASK03-OP-WAR-TRANSITION-PROOF-01/README.md` | 1625 | `91e302256bf503c09ab78bb51de5d3241956355d0e36de07164d715d17468924` |
| `scratch/G43-TASK03-OP-WAR-TRANSITION-PROOF-01/RESULT.md` | 1374 | `7989967c5587020973d152ce5cf9435f3352cece786d22407bcb3a031d74e251` |
| `scratch/G43-TASK03-OP-WAR-TRANSITION-PROOF-01/SHA256SUMS.txt` | 727 | `76d3c3db68e521367c6b8179f840c2a37c2c1271f7ce8fb354b3ad679de3a2e2` |
| `scratch/G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs` | 4316 | `ec4c05bb082dbef2817df5c88acb58149aebea6c2103c9fcf3c8299dc85eaba0` |
| `scratch/G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/baseline-adapted-reader.cjs` | 10675 | `39df9b5d5d1e0b245a24d3eec3b698517eaf33790c833834843f3a746ab321d6` |
| `scratch/G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/public-expiry-input.cjs` | 9086 | `586f0b0bdb01852fce0946c87dbcb8a23cea2bc31c04ebaaca15bfd2509d6e8e` |
| `scratch/G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/frozen-diplomacyAudience.ts` | 152463 | `2de77210160bce550660b6a05d9198126c843b3043400910c39af034e5c8e14e` |

## Preserved evaluator artifacts

| File | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G43-TASK03-EVAL-WAR-TRANSITION-PROOF-CHECK-01/eval.cjs` | Recorded in `SHA256SUMS.txt` | Recorded in manifest |
| `scratch/G43-TASK03-EVAL-WAR-TRANSITION-PROOF-CHECK-01/RESULT.md` | Recorded in `SHA256SUMS.txt` | Recorded in manifest |

The script's emitted status is `WIP_NOT_QUALIFIED`. Do not use the prior execution as qualification or as a PASS result.
