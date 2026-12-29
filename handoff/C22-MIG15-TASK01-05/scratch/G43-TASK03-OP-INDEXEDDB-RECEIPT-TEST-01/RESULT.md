C22/MIG15/TASK03/G43/OP/INDEXEDDB-RECEIPT-TEST/01 RESULT

Status: host test prepared; host runtime NOT RUN. The app/test build has not been produced, Chrome was not launched, and no dependency was installed. No product files, `The-Game` files, or user saves were changed.

The host runner is deliberately separate from offline assertions. It can only return `PASS_INDEXEDDB_DURABILITY_ONLY` after it builds the exact pinned source in a new run directory, starts a loopback server and a disposable Chrome profile, writes a unique nonexisting slot through the production save path, closes Chrome, reopens the same profile at the same origin, confirms the exact IndexedDB payload is still present, and loads it through the production app load path. A browser save receipt does not establish UI qualification or product qualification. Workflow remains STOP and P8 remains HOLD.

## Accepted inputs

- Coordinator supplied READY EVAL outcome: PASS WITH NOTES; native completion evidence 13859–13861 accepted as predecessor completion.
- EVAL report: 4,237 bytes, SHA-256 `326ec5e59d6335c8eafb720283414d80bd623699f20367a10571854f25a2767d`.
- Isolated base commit: `a190ec0f06fec342e5c3d2a9b85dcf579d7ae6b8`.
- Corrected Task03 patch 9537: 3,459 bytes, SHA-256 `769ee78473a208a38eea09fe5a18e950b2754dc2c00a4dbb19f7c6d1d37e6900`.
- Save receipt patch: 12,648 bytes, SHA-256 `8b9028e03b2e7e775a53d6bf530724f45237ab55834ad70249d13b7e8d16a24f`. Offline preflight confirmed the source-tree binary diff matches these exact bytes.
- Pinned dependency lock: Playwright 1.61.0 and Vite 5.4.21. `node_modules` is absent in this workspace; host run was not attempted and does not install it.
- Full isolated source manifest: 3,703 files, 638,741 bytes, SHA-256 `be20fdc51dd9bea66faf55c66dbdc56a669b1a14edb55d1b845e56444100c396`.

## Test design

1. Recheck all patch, baseline, source, lockfile, EVAL, and full-tree pins.
2. Build from the isolated patched source into a new unique run directory; serve only those build files over a random `127.0.0.1` port.
3. Use a newly created persistent Chrome profile and boot a disposable game. Generate a random slot and read both IndexedDB keys and legacy localStorage keys to establish that no target exists before writing.
4. Seed test-only receipt-shaped inputs (refusal, expiry, war-return, and a duplicate refusal) via the source's game fixture hook. This exercises persistence only; it does not claim that a refusal or expiry transition occurred in this run.
5. Save through the existing `quickSave` production path, which calls `persistSaveToSlot` and the real `saveToLocal`. Inspect the actual `thegame-saves` IndexedDB object store and assert one receipt per ID, expected receipt kind, and human-seat audience filtering.
6. Close Chrome, reopen the same new profile and unchanged loopback origin, confirm the IndexedDB raw-payload hash is unchanged, and call the existing `loadSlot` production path, which uses `loadGameFromSlot` and real `loadFromLocal`. Load twice and verify receipt IDs remain unique. Check the visible event projection for the saved active human seat.

The host runner refuses an existing profile path, preexisting target slot, mismatched source, absent pinned build dependencies, missing IndexedDB, or missing app hooks. It never uses localStorage/in-memory substitutes as evidence. Browser results are saved below `runs/<unique>/result.json`; a diagnostic screenshot is attempted on failure when a page exists. Each profile is created only inside that same new run directory and is retained for review.

## Offline verification

- `node --check host-runner.cjs` — passed.
- `node host-runner.cjs --contract-check` — `OFFLINE_CONTRACT_OK`, `hostPass:false`; verified the exact input pins, the 3,703-file source manifest, the source diff and dependency lock.
- `node --check test-runner.cjs` — passed.
- `node test-runner.cjs` — `INDEXEDDB_RECEIPT_OFFLINE_CONTRACT_OK 9; synthetic only; hostPass=false`.
- No `--host-run` command was executed.

## Artifacts

Exact byte counts and SHA-256 pins for the runner, offline contract suite, source manifest generator/manifest, README, and this result are listed in `SHA256SUMS.txt`.
