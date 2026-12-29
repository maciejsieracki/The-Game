# RESULT

**BLOCKED for persistent receipts; actual serializer round trip completed and failed the persistence requirement.**

The actual Task03 refusal and expiry receipt writer and actual war-return branch produced three events. The real `serializeGame` wrote them into a scratch JSON file. The real `deserializeGame` returned a load whose `meta.diplomacyPairMeta` survived, but whose `warEventLog` was `undefined`.

The missing path is exact:

- `main.ts::buildSaveGameSnapshot` does not put `warEventLog` in its `SaveGame` result (exact extracted declaration: 28,052 bytes, SHA-256 `387e8d535e50fed361b5299014e30b24220090d20ffdf1b6a2e50945bcfbe96d`).
- `save.ts::deserializeGame` constructs a new object from an explicit field list and does not restore `warEventLog`. Even a test payload with a top-level `warEventLog` serialized successfully was dropped on load.
- After load, the pre-save receipt ID is unavailable to the dedupe check. Re-recording emits that ID into the new in-memory log; a further same-process repeat is suppressed. That does not preserve the original receipt across save/load.

The negative lost-data case also passed: deleting `warEventLog` from the saved JSON still loads successfully with no receipt log. This confirms missing event data is silently accepted.

The serializer path was exercised by actual source functions and scratch-file I/O. Browser IndexedDB `saveToLocal`/`loadFromLocal` was not run because actual `idbSetItem`/`idbGetItem` require browser IndexedDB; no substitute was used to claim application-storage durability. No user save was read or written, and no product, build, browser, or host changes were made.

Run: `node scratch/G43-TASK03-OP-RECEIPT-PERSISTENCE-01/persistence-regression.cjs`

Machine result and source/function pins: `persistence-output.txt`. Artifact hashes: `SHA256SUMS.txt`.
