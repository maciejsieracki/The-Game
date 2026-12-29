# Result — C22/MIG15/TASK04/G30/OP/HOST-MAP-CITY-ENTRY/01

- Result: `BLOCK` for live map-to-city entry; offline adapter and guards prepared.
- UTC: 2026-12-28 19:53:14 UTC.
- Static source finding: `scratch/candidate-mig15/gra/src/render/cities.ts:955` creates a city badge with `makeCityMapBadgeSprite` and adds a `THREE.Sprite`. `scratch/candidate-mig15/gra/src/render/cityMapStatChip.ts:940,1075` paints the badge to an `HTMLCanvasElement` and wraps it in `THREE.CanvasTexture`. The static scan found no unique public DOM marker carrying city name plus owner cue. A canvas/WebGL badge alone is not accepted by this DOM-only adapter.
- Required UI state for a successful host step: existing pinned map page; no city-founding prompt and no city view already open; one public, visible, accessible DOM marker for an already-founded player city with exact name and `Gracz`/`Twoje` ownership cue; no overlay over its hit point. If only a canvas badge exists, the host runner returns `BLOCK_NO_PUBLIC_CITY_MARKER` and records this requirement.
- Offline negatives: overlay → `BLOCK_OVERLAY`; duplicate name → `BLOCK_AMBIGUOUS_CITY_MARKER`; AI/foreign marker → `BLOCK_FOREIGN_CITY`; absent marker → `BLOCK_NO_PUBLIC_CITY_MARKER`; wrong pinned page URL also fails. The positive synthetic owned marker is `READY_TO_OPEN`.
- Tests: `node --check runner.cjs` PASS; `node runner.cjs --contract-check` PASS; `attachAttempts=0`, `purchaseOrFoundAction=false`.
- Pins: before host attach, checks all four frozen-build file sizes/SHA-256 and Playwright 1.56.1 package SHA `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`.
- Runtime: BLOCK / NOT RUN, as requested. No Chrome/WSL, product runtime, 7755 replay, or host session. Session/turn IDs: UNKNOWN.
