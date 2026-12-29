# Receipt save persistence check

This isolated copy uses corrected Task03 patch 9537. `persistence-regression.cjs` extracts exact source declarations from the copied `game/save.ts` and patched `main.ts`, writes `persistence-harness.mts`, and executes it with Node v26.15.1 native `--experimental-strip-types`.

The harness calls the actual receipt writer for refusal and expiry, then executes the exact war-return event branch from `truceEndPorts`. It passes those events with a minimal valid `SaveGame` shape to the actual `serializeGame`, writes the returned JSON to `roundtrip-save.json` inside this scratch folder, reads those bytes back, and calls actual `deserializeGame`. It also checks the actual `buildSaveGameSnapshot` declaration for event-log inclusion.

The serializer round trip is runnable without browser APIs, so it was exercised. The IndexedDB storage adapter (`saveToLocal`/`loadFromLocal`, backed by `idbSetItem`/`idbGetItem`) was not invoked: this Node run has no actual browser IndexedDB, and substituting an in-memory adapter would not prove disk persistence. No Chrome/host, user save, product files, or app storage was touched.
