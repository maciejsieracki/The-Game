# C22/MIG15/TASK05/G43/EVAL/PERSISTENT-SEQUENCE-CHECK/01

## Verdict

**BLOCK for build/product qualification; offline sequence behavior checks pass.** The standalone patch applies after the prerequisite receipt and observer patches. The independent source review found that the patch never adds `cityRecruitOrderLastSequenceByCity` to the `SaveGame` interface, even though the snapshot builder and load code use that property. `buildSaveGameSnapshot` returns `SaveGame` with this extra object-literal field, and `saved` is typed as `SaveGame` at load, so the patch has a TypeScript contract gap. No `tsc` run was performed.

## Exact OP pins

Current bytes match SQLite events seq10029–10033:

| Seq | Artifact | Bytes | SHA-256 |
|---:|---|---:|---|
| 10029 | `scratch/G43-TASK05-OP-PERSISTENT-ORDER-SEQUENCE-01/persistent-order-sequence.patch` | 8,399 | `a82854e44ed2a6959607dbcafa849adba42a5c69925b8ec183cbe261a1becc8c` |
| 10030 | `scratch/G43-TASK05-OP-PERSISTENT-ORDER-SEQUENCE-01/queue-receipt.patch` | 3,091 | `f443312f44920708aba90f22f2aa8914f96f152c488bba775338d4b144cff545` |
| 10031 | `scratch/G43-TASK05-OP-PERSISTENT-ORDER-SEQUENCE-01/observer.patch` | 3,277 | `ba7d1c52fa7a1efdc2610c974e7288b958334d9aa223e22873f2de8d1aea60f3` |
| 10032 | `scratch/G43-TASK05-OP-PERSISTENT-ORDER-SEQUENCE-01/persistent-order-sequence.test.mjs` | 5,731 | `1d2e3148f39393365f91a50e15901b34b63a78da3c3623e9d213517ee1d09254` |
| 10033 | `scratch/G43-TASK05-OP-PERSISTENT-ORDER-SEQUENCE-01/RESULT.txt` | 2,748 | `01fdc42c5227f78b3abcf26d947802eb2e00808ed881a1228aeb88c014f6b820` |

## Independent checks

The frozen `cfbe3ae0d762634ad423cfb641ab46e4d3675f81` source blobs were read directly from the local Git object database and copied to this EVAL scratch directory. On that copy, the queue-receipt and observer prerequisite patches checked/applied with `--ignore-space-change --ignore-whitespace`. After them, the persistent patch passed default `git apply --check` and default `git apply` with no whitespace flags. No product tree was edited.

The OP suite passed 6/6; the independent EVAL suite passed 8/8. The EVAL extracts the exact `hashStr`, `mixSeed`, and `gameIdSuffix` bodies from frozen `game-rng.ts` and calls the new `prepareRecruitOrderBatch` helper.

- The old queue-length formula repeats its receipt when an empty queue is repurchased in the same turn with the same city/type/commander. The persistent per-city sequence produces sequence 2 after sequence 1, even when the prior queue was shortened.
- Invalid quantity/sequence values refuse without mutating supplied state. The purchase source validates the prepared batch before manpower/treasury writes and commits the sequence after queue insertion.
- The actual frozen `serializeGame` and `setAwareReplacer` function bodies were extracted and executed. The counter object, `RuntimeUnit` ID/type/receipt/commander fields, and Set conversion survive JSON serialization. `deserializeGame` field pass-through and `main.ts` counter restoration were checked statically; the full loader was not executed.
- Legacy missing-counter input leaves the runtime map clear and uses sequence 1 in the distinct `rr2_` namespace. Queue shortening has no sequence decrement/delete; only accepted order commit and load restore set the counter.
- Source and observer checks keep queued and produced unit binding on the originally recorded commander after current commander selection changes. This is static wiring evidence, not an actual production run.

The passed offline tests do not repair the missing `SaveGame` type declaration. Full TypeScript compilation, game runtime, real save/load, host/browser access, and product qualification were not performed. P8 remains HOLD; workflow STOP.

## Artifact map

`eval.test.mjs` and the four test/syntax logs record the independent reruns. `patch-repro2/` contains the isolated frozen-source copy after the three patches. `manifest.sha256` pins the EVAL artifacts and copied source files; it excludes itself to avoid self-reference. The manifest's own bytes and hash are sent to the parent.
