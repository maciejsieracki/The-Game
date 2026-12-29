# C22/MIG15/TASK05/G42/OP/ARMY-RELOAD-BOUNDARY/01

**Result: OFFLINE PASS; LIVE SAVE/LOAD BLOCK / NOT RUN.** The Playwright wrapper and its protocol tests pass against synthetic callbacks. No Chrome/host/product action or product write was performed.

The wrapper is pinned to candidate HEAD `0168941e3d084207402bd8fc4c21457764b3f703`, index tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`, three save/load UI source files, and all four frozen G30 build outputs. It generates a unique manual save label, blocks overwrite confirmation, checks the exact new label in the public load UI with no stale-list warning, and invokes the post-load measurement callback only after the game's visible success toast names that same label. The callback's army measurement remains caller-owned; this task did not implement army counting.

The known seq 8255 boundary remains in force: this work does not convert the earlier no-save/load or dirty-index evidence into runtime proof. The public UI exposes a label and success toast, but not saved slot bytes/hash. No private global, test hook, direct IndexedDB read, or guessed provenance is used.

## Offline verification

```powershell
node --check scratch\G42-TASK05-OP-ARMY-RELOAD-BOUNDARY-01\reload-boundary.cjs
node scratch\G42-TASK05-OP-ARMY-RELOAD-BOUNDARY-01\reload-boundary.cjs --self-test
```

Self-test result: `OFFLINE_PASS`; valid same-label protocol accepted; overwrite prompt, foreign save label, ordinary DOM reread, foreign loaded label, missing load toast, and stale IndexedDB listing each blocked. Browser and product runtime were not used.

## Artifact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `README.md` | 4,369 | `10359edfd8cf62e8d7d71af5a1d7d8697469c06e5742cc6215c0252c36aa70cd` |
| `reload-boundary.cjs` | 19,050 | `3062512845c3ef3d262fe7a09f5589ad6f6d5fbb2ddc94918650ddee0408a39e` |
| `offline-test.log` | 598 | `b0e208f930facf0190e37f76b285015a72e833fb165f6badb812c65f97297b9b` |

`SHA256SUMS.txt` includes these files and this result report, with the final report pin.

The host run remains unexecuted. Any exact measurement/output pin from that run is therefore **UNKNOWN**.
