# C22/MIG15/TASK05/G43/EVAL/DELIVERY-DEFENSE-CHECK/01

## Verdict

**PASS WITH NOTES for the offline evidence gate; product remains UNVERIFIED.** The new validator separates a stable four-read view from delivery evidence and blocks the required negative cases. No OP or product files were edited. No host, browser, or product runtime was used.

## Byte pins

The independent harness verified these current files against the hashes and byte counts recorded by the prior EVAL and the defense handoff:

| Source | Bytes | SHA-256 |
|---|---:|---|
| OP `runner.cjs` | 7,568 | `aa4d30877e04af46711d5a4603125d9cb8a1d9de533a2afb492f57ff70124de5` |
| OP `test.cjs` | 4,360 | `e3e848a41b406cfc51f46d6777875c7c3f7d39a26786926a0a176a128ad01605` |
| OP `README.md` | 2,209 | `e62dff83ab7592079c7a30b716ca8ad71e107bdf00153531fa1942b6dcc345d2` |
| Prior EVAL `eval.cjs` | 4,831 | `005da2d0281d26c653a28181413b0a568d68a92a708f0d1a9e73fd399795a677` |
| Prior EVAL `eval-test.log` | 1,222 | `db3207c8fdf7b4a3ca34779ee0f5011402b050d1437ac7042283aae4b9b8c702` |
| Prior EVAL `RESULT.md` | 2,630 | `b6beeeddd8d27e2fbceaae306321c87fcf1e7b88c8ed49780b8317f313703cb4` |
| Prior EVAL `manifest.sha256` | 252 | `cb85f2464c579aab5f4c0e08b69cee60c929656877e2f6aa9efdc533da58de78` |
| Defense `defense.cjs` | 6,419 | `ce177b2cd90cfc720871e5cc845f48603a4a8f2663b6e89aa1ef4e0fedf8eb29` |
| Defense `test.cjs` | 6,941 | `820e511b92f680afe7ff9d565a1898ecbba51ae41edc29722de7327a338c57ee` |
| Defense `README.md` | 2,328 | `5a4b98ca9dbd5f2713c23b767c3ffabba9e9eff9fab98f20904c78f9acfbdd29` |

The prior EVAL records the OP artifacts at seq 9153–9155 and its EVAL artifacts at seq 9210–9213. The task handoff cites OP pins through seq 9158 and the earlier BLOCK at seq 9214–9216. The current `audit-civ6/CIV6.sqlite` snapshot ends at seq 4872, so those later event rows were not independently readable here; the table above confirms the declared source bytes, not those unavailable event records.

## Checks

The defense's supplied suite passed 8/8. The independent harness passed 6/6:

- Stable four-read output with no delivery signal still BLOCKs as delivery evidence.
- Mapping a member to a visible non-commander card BLOCKs.
- A receipt whose acknowledged unit disagrees with visible active-unit readback BLOCKs; an ambiguous receipt state BLOCKs.
- A card count without exact ordered membership BLOCKs.
- All OP, prior EVAL, and defense source pins match the recorded size and SHA-256.

The synthetic complete-contract case in the defense suite returns only `CONTRACT_EVIDENCE_VALID` and explicitly keeps `productVerdict: UNVERIFIED`. The validator checks supplied evidence shape and binding; it cannot authenticate that a real page produced a receipt.

## New EVAL artifacts

`eval.cjs` contains independent byte-pin and regression checks. `eval-test.log` and `defense-test.log` record the independent and supplied offline suite runs. `manifest.sha256` pins those files and this result.
