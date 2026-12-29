# C22/MIG15/TASK05/G33/EVAL/QUEUE-PREFLIGHT/01 — RESULT

Result UTC: 2026-12-28 (EVAL execution; UTC clock at start 22:11:31; exact completion time recorded by coordinator on receipt)

## Verdict

**PASS for the pinned offline checks, with scope limits.** I independently verified the seven pinned OP inputs byte-for-byte, reviewed the manifest and launcher logic, and ran the exact pinned `selftest.cjs` from this EVAL directory. No OP artifact was edited.

## Findings and reproduction

- Manifest completeness: `verifyBeforeLaunch` walks the package recursively, rejects symlinks/non-regular entries, computes SHA-256 and size for each regular file, and compares missing, added, and changed paths. The pinned installed `playwright-core` package matched all **340** manifest entries and content digest `167ba45d12bc0d2bf40cac487929ed19ef00a21c45abc48da03e93eac450bf47`.
- Dependency substitution: the selftest first exercises a matching synthetic package, then changes its `index.js` while keeping the manifest fixed. Verification rejects with `REFUSE_CONTENT_MISMATCH` and the launch callback count remains at one (the successful control only). The changed dependency is refused before that callback.
- Hung child: the runner's owned Node child emitted `ready`, timed out at 350 ms, and closed with `SIGTERM`; measured elapsed time was **451 ms** in this run. The selftest passed its 2 s outer assertion.
- Termination scope: implementation calls `kill()` only on the `ChildProcess` handle created by its own `spawn`. It does not search by PID/name or target the attached host browser. The probe's `browser.disconnect()` detaches instead of closing that browser. This demonstrates direct-child scope only; it does not demonstrate process-tree cleanup.

Reproduction command: `node scratch/G33-TASK05-EVAL-QUEUE-PREFLIGHT-01/selftest.cjs`

Observed output: `verdict=PASS_OFFLINE`, `fileCount=340`, expected content digest, substitution rejected, `mockConnectCalls=1`, `timedOut=true`, `signal=SIGTERM`, `elapsedMs=451`, `chrome=false`, `cdp=false`.

## Limits

This is offline evidence only. The launch callback is mocked; no Chrome, CDP, host launcher, or product runtime was started. Manifest verification is synchronous and has no deadline around filesystem traversal. There is also a time-of-check/time-of-use interval between package verification and child module loading; these checks do not prove the dependency cannot change in that interval. The timeout covers the spawned direct child only, not descendants it may create. If `child.kill()` fails or the child never emits `close`, this implementation has no secondary cleanup deadline. No P7, LIVE, or P8 qualification is implied.

## Input pins

Repository-relative paths, bytes, SHA-256:

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/queue-preflight-launcher.cjs` | 3847 | `34f6df67cead44a56448da66f8afa8db580d66611b97fe5368859b9e53507ffb` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/selftest.cjs` | 3106 | `e21e1a941976b926eda446a3cc279a0c1645e2b1b64a8cc234659f7fd8a2b459` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/g30-task05-queue-probe.cjs` | 11723 | `2bcde29f517e53b730dd7de4a7b1079888f1a47af67ad7f663396ffaccb85ff9` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/pw-content-manifest.cjs` | 3611 | `f6dab5238168f889f2c6dcb955553ead0509b4b208ba8bbb28c459dfef405f1a` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/playwright-core-manifest.json` | 56547 | `3bb2052683f90626cdd067067ef5ee81301da4a3939f69a04e81a34779ef633e` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/g31-runner-source.cjs` | 3396 | `19884c309d2095d3b28fa720f29594af07b41c0a723b9480b673566900cc20bf` |
| `scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/RESULT.md` | 2824 | `081ab8c91beabe04ebef5044dd32b4072399a0b34de750f94505c7b6dadda3a6` |

## Output pin

`RESULT.md` in this EVAL directory is the independent result artifact. Its SHA-256 is to be recorded by the coordinator after this write.
