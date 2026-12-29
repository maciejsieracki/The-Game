C22/MIG15/TASK03/G43/OP/INDEXEDDB-RECEIPT-TEST/01

# IndexedDB receipt durability host test

This package prepares a real-browser save/load test for the exact cfbe+9537 source plus `save-receipt-persistence.patch`. The READY independent EVAL is `../G43-TASK03-EVAL-SAVE-RECEIPT-CHECK-01/REPORT.md` (PASS WITH NOTES); its serializer and receipt pins are verified by the runner. Native completion evidence 13859–13861 is the coordinator-provided completion for the preceding evaluation.

The host run checks the exact `HEAD` source pins, verifies that `git diff --binary HEAD` is byte-identical to the save patch, verifies corrected patch 9537, and checks a manifest covering all 3,703 non-dependency files in the isolated `gra` tree. It then builds from that already-present source, serves the build on a loopback-only random port, and opens a new disposable Chrome profile. The test uses the app's existing `__truceSaveLoadTestDebug.quickSave` / `loadSlot` hooks. Those call the game's `persistSaveToSlot` → real `saveToLocal` and `loadGameFromSlot` → real `loadFromLocal` paths; the runner also reads the browser's real `thegame-saves` IndexedDB object store directly.

It seeds four test card inputs in the disposable game state: one refusal receipt, a duplicate of that refusal ID, one expiry receipt, and one war-return receipt. It writes one newly generated slot only after checking that its IndexedDB and legacy localStorage keys do not exist. It confirms the serializer persisted exactly one of each receipt, closes Chrome, reopens the same new profile at the same loopback origin, reads the IndexedDB value again, then calls the production load path twice. It checks active-seat privacy through the game's filtered `allEvents()` view and checks the raw record's human-seat audience list.

Receipt transition creation is not qualified by this test. The seeded cards test persistence of real receipt-shaped records through the pinned serializer and storage path; the preceding runtime/EVAL evidence covers receipt transition logic. A `PASS_INDEXEDDB_DURABILITY_ONLY` would establish this disposable profile's IndexedDB round-trip only. It is not UI qualification, product qualification, release approval, or P8.

## Offline checks

Run from the repository root:

```powershell
node --check .\scratch\G43-TASK03-OP-INDEXEDDB-RECEIPT-TEST-01\host-runner.cjs
node .\scratch\G43-TASK03-OP-INDEXEDDB-RECEIPT-TEST-01\host-runner.cjs --contract-check
node --check .\scratch\G43-TASK03-OP-INDEXEDDB-RECEIPT-TEST-01\test-runner.cjs
node .\scratch\G43-TASK03-OP-INDEXEDDB-RECEIPT-TEST-01\test-runner.cjs
```

These commands do not start Chrome, install dependencies, write application saves, or touch `The-Game`. Synthetic assertions are contract checks only and must not be reported as host PASS.

## Host-only command

Use only the approved host environment when the exact locked Vite 5.4.21 and Playwright 1.61.0 dependencies and Chrome already exist in the isolated source copy. The runner does not install dependencies. It builds only into a new `runs/<unique>/build` directory and makes a separate new profile at `runs/<unique>/disposable-profile`; it never opens or changes a regular user profile or user save.

```powershell
node .\scratch\G43-TASK03-OP-INDEXEDDB-RECEIPT-TEST-01\host-runner.cjs --host-run
```

If the exact toolchain is absent, source/patch pins differ, the game cannot boot, the generated slot already exists, IndexedDB is unavailable, or a required test hook is missing, the run returns BLOCK and saves a diagnostic screenshot when a page exists. It does not fall back to localStorage or an in-memory substitute.

## Frozen inputs

- Isolated base commit: `a190ec0f06fec342e5c3d2a9b85dcf579d7ae6b8`.
- Corrected Task03 patch 9537: 3,459 bytes, SHA-256 `769ee78473a208a38eea09fe5a18e950b2754dc2c00a4dbb19f7c6d1d37e6900`.
- Save receipt persistence patch: 12,648 bytes, SHA-256 `8b9028e03b2e7e775a53d6bf530724f45237ab55834ad70249d13b7e8d16a24f`.
- EVAL report: 4,237 bytes, SHA-256 `326ec5e59d6335c8eafb720283414d80bd623699f20367a10571854f25a2767d`.
- The runner also pins the patched `save.ts`, `main.ts`, `sidePanelHud.ts`, native `idb-storage.ts`, package/lock, and Vite config. Full artifact hashes are in `SHA256SUMS.txt`.

Workflow remains STOP and P8 remains HOLD.
