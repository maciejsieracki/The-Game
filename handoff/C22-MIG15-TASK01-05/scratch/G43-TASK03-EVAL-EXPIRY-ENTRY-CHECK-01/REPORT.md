# C22/MIG15/TASK03/G43/EVAL/EXPIRY-ENTRY-CHECK/01

**Verdict: PASS WITH NOTES — offline adapter contract only.** The host observation paths remain unrun; no host or product qualification is claimed.

## Exact OP artifact pins checked

Each value was independently recomputed from `scratch/G43-TASK03-OP-EXPIRY-HOST-ENTRY-01` and matched its `SHA256SUMS.txt` entry:

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `runner.cjs` | 8,929 | `95fd2cf7738acabffc0ead4de0676553cc0e4a449b033983b5a7e35ebf2d530b` |
| `test-runner.cjs` | 1,735 | `c9d4fb6ed489807a03160ec765a5448b7afe26bb116bf50d194046ae6178a36d` |
| `package.json` | 241 | `08c168f2a0247aabe185aaaafe82a517ddd57ef2f16a0fb1c34520a45db62dfc` |
| `README.md` | 2,474 | `d70d3b8f5f4eaaa499080c73e5c521c64244bb87df3c8e3fef7a51aaf5b22364` |
| `RESULT.md` | 2,730 | `ac3763b485b89db086aa3253a862b018cc7b95e0193e0546480f78a20b3fee8a` |
| `SHA256SUMS.txt` | 457 | `ecad478eac0f2bde463b02d518c3748c8da6dbfd4e3c396b3fdda0824d67e24d` |

## Checks performed

`node --check` succeeded for both OP JavaScript files. The OP's `node test-runner.cjs` completed 10 synthetic negative/observation cases; `runner.cjs --contract-check` returned `OFFLINE_CONTRACT_OK`, `hostPass: false`, and verified its four frozen-build assets plus input availability/pins.

The independent runner here completed 11 checks (`G43_EXPIRY_ENTRY_EVAL_OK 11`): exact OP pins; exact frozen build hashes; TASK02 runner/package pins and `playwright-core` 1.56.1; exact guarded-reader and pinned-EVAL-report hashes; the frozen audience source/build selector and public ID fields; missing/mismatched/duplicate offer handling; mode separation; blocked reader/unsupported path; and static read-only and host diagnostic behavior. The exact public offer ID must occur once in the reader's visible offer list. The reader's selector matches `.da-card.them`, `.da-col-negot`, `.da-meta`, and `data-negot-id` in both the frozen audience source copy and the pinned build.

Static review confirms host mode requires the flock marker and an existing CDP endpoint and connects with `connectOverCDP`. It calls the pinned reader once and has no click, navigation, or turn-advance call. On an attached-page BLOCK it attempts `diagnostic.png` and writes a JSON receipt. These host-only diagnostic effects were checked in source, not exercised against Chrome. No CDP endpoint or flock was set; no browser, host command, or runtime diagnostic was run; the OP `runs` directory was not created.

## Notes and limits

`refusal`, `expiry`, and `war-return` are distinct observation labels. A match returns `OBSERVED_ONLY`; it cannot establish that the refusal/expiry/war transition occurred. In particular, `war-return` accepts an exact offer match even when `warText` is empty, so this adapter does not validate war state. This is consistent with the OP's documented narrow contract and should not be read as war-return evidence. Missing offer, absent/mismatched ID, or duplicate visible ID blocks.

The offline contract passed. Real-host state, visible runtime integration, diagnostic screenshot capture, and product behavior remain unverified.

## Reproduction

From the repository root:

```powershell
node --check scratch/G43-TASK03-EVAL-EXPIRY-ENTRY-CHECK-01/test-runner.cjs
node scratch/G43-TASK03-EVAL-EXPIRY-ENTRY-CHECK-01/test-runner.cjs
```

The evaluator created only its own `test-runner.cjs` and this report. OP artifacts were read only.
