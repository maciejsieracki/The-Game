# Receipt transition runtime proof

This artifact executes the receipt transition paths from the isolated patched source copy with Node v26.15.1 and `--experimental-strip-types`. The patch is the corrected standalone Task03 patch from defense reservation 9537, copied byte for byte.

`runtime-regression.cjs` extracts exact declarations from the copied TypeScript source using brace-aware scanning, writes `runtime-harness.mts`, and runs it with Node's native TypeScript stripping. The harness executes the actual `truceEndTickPair` expiry core, the patched expiry wrapper and writer, `truceEndToWar` wiring, relation mutation/event logic, and the exact refusal branch from patched `main.ts`. Function and full-source SHA-256 pins are emitted in `runtime-output.txt`.

The engine's real maps and event journal are used. Renderer, treaty, and UI effects outside the transition assertions are stubbed as ports; this is a no-boot deterministic runtime check, not a game boot or browser qualification. Event-journal retention is verified in the live `warEventLog` collection, not disk-save persistence.

Scenarios cover two offer IDs at the exact expiry boundary, relation return to war, exact pending row removal, duplicate tick suppression, actual refusal branch execution, duplicate refusal suppression, party/cause/turn/status fields, and event-journal retention. No product files were edited.
