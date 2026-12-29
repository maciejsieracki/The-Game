# C22/MIG15/TASK03/G43/EVAL/SAVE-RECEIPT-CHECK/01

**Verdict: PASS WITH NOTES.** The independently redirected runtime test executes exact extracted production serializer/deserializer and receipt/visibility/dismissal declarations from the pinned OP source. P8 remains HOLD; workflow remains STOP.

## Exact OP pins and provenance

Independently recomputed all 12 entries in OP `SHA256SUMS.txt`; manifest bytes are 1,510, SHA-256 `df217a3aab99af213794f8eb72edf6349284f7fc5047fe4980f29360ea9cd283`. The save patch is 12,648 B, SHA-256 `8b9028e03b2e7e775a53d6bf530724f45237ab55834ad70249d13b7e8d16a24f`. It equals the byte output of `git diff --binary HEAD` for the isolated `gra` repo's three changed source paths. The working tree patch base's `HEAD:src/game/save.ts` matches the 9941 baseline: 57,213 B, SHA-256 `5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c`.

The corrected Task03 9537 patch is 3,459 B, SHA-256 `769ee78473a208a38eea09fe5a18e950b2754dc2c00a4dbb19f7c6d1d37e6900`; it matches the defense patch byte for byte. The isolated save patch base `HEAD:src/main.ts` matches the earlier verified cfbe+9537 runtime source byte for byte (3,120,181 B, SHA-256 `bfe79cbb55c7bb3d0ca7f2708be0b5c743c6f38fe842fc4038b8fe120dcb7998`). Patched save/main/side-panel source pins also match the OP manifest.

## Independent execution

An EVAL-local copy of the OP regression runner was executed with source reads kept on the pinned OP files and every generated harness/output/round-trip file redirected into this EVAL folder. The runner differs from OP only in output paths. Its actual RED/GREEN output is byte-identical to OP. Node v26 native `--experimental-strip-types` executed the actual extracted serializer, deserializer, receipt writer, war-return branch, restore/dismiss helpers, and save-event selector. The existing physical-file case wrote and reloaded a scratch JSON file using `serializeGame` and `deserializeGame`.

Checks passed for refusal, expiry, and war-return records; exact IDs and party/cause/turn/status labels; repeated save/load/restore without duplicates; legacy missing-field behavior; malformed, wrong-type, and unauthorized records; the eight-event cap; dismissal/removal followed by a save/load; and active-seat privacy. For privacy, I ran the exact `eventsVisibleToOwner` source helper over the actual serialized records with active seat sequence 1 then 2. Seat 1 saw its refusal and the joint war-return, but not seat 2's expiry; seat 2 saw its expiry and war-return, but not seat 1's refusal; nonparty owner 8 saw no card. Source inspection confirms the actual event collector passes `ME()`, and `ME()` returns `humanSeats.activeHumanOwnerId`.

## Limits

The file round-trip proves production JSON serializer/deserializer behavior in this harness. It does not exercise IndexedDB, browser save UI, or an end-user save path, so no IndexedDB or user-save durability claim is made. Receipt persistence after restart is only covered through this actual serializer/file round-trip. No product file, user save, host, or browser was accessed or changed.

## EVAL artifact pins

| EVAL artifact | Bytes | SHA-256 |
|---|---:|---|
| `test-runner.cjs` | 8,526 | `9d9b222b186460bed4002e144b3c4f09a7693785a97148df48b69053afddab4d` |
| `save-receipt-regression.cjs` | 15,052 | `cda94674edc96412bfb590adf740383b450addee4bc2749c0c7770fcc7d47e6b` |
| `persistence-red.mts` | 12,335 | `5d56ab41b98f20a8d7f3ee5d2a5310ea791e90f1ecad06e5e19ce8a113d96903` |
| `persistence-green.mts` | 26,026 | `171bfb30584a8de36eff83d8f45d5016a3a0329f44c5ce0767d444c55acadcd2` |
| `save-receipt-output.txt` | 1,946 | `ec15d00dde2ab69ba93f2f725c0583fa024ab956f3ad0c0ea48add294a52df97` |
| `roundtrip-save.json` | 853 | `560a90d378d1b1961e9d9ac6ef7a068d0742b14621a796365db8c7523e5d8288` |
| `seat-privacy-check.mts` | 2,025 | `0a3169aacac128bfb9edb4965c1d7ab1261924a2b300ea72b54d17b234e24704` |
| `seat-privacy-output.txt` | 227 | `64c03f0d90fdc3e338c3dcadbf968c21a15067f56ab8dd8466821f0cf6463fa4` |

## Reproduction

```powershell
node --check scratch/G43-TASK03-EVAL-SAVE-RECEIPT-CHECK-01/test-runner.cjs
node scratch/G43-TASK03-EVAL-SAVE-RECEIPT-CHECK-01/test-runner.cjs
```

Only this new EVAL directory was written.


