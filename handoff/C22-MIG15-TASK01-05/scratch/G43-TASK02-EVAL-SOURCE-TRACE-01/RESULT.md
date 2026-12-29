# C22/MIG15/TASK02/G43/EVAL/SOURCE-TRACE/01

## Result

**SOURCE_TRACE_CONFIRMS_SELECTOR_FAMILY; MAIN_SHA256_PROVENANCE_UNRESOLVED; WAITER_READINESS_NOT_PROVEN.** This is an offline source audit only. It does not qualify OP 9376 or 9479, and makes no live UI or runtime claim.

## Input hash discrepancy

The Task02 `input-pins.json` is 1,242 bytes, SHA-256 `a7abb0fb04d8a6e7267c579b97f30e2c125067b26b345e175aae061d64dbe7d2`. It claims `mainTsSha256` `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78`.

Raw `git cat-file cfbe3ae0:gra/src/main.ts` yields Git blob `f12b03f9613eb4487666a18c196b63fa9589b14c`, 3,118,332 bytes, SHA-256 `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`. The hashes differ. LF-normalized and UTF-8-BOM variants also do not match the claimed digest; CRLF conversion yields `0d5542873db4fb2721cb09290dc582faebbf9500b6f974dfa2414609c97c8eb2`. A read-only scan of 334 accessible local `main.ts` files under `The-Game` and `scratch` found no `b7c6...` match; one inaccessible temporary subtree was reported by `rg`. The claimed digest's origin remains unresolved.

## Source trace

The selector family is supported by the frozen source:

- `mainMenu.ts:425` renders the visible “Rozpocznij grę” control and binds it to `onNewGame`; `main.ts:31392-31399` opens `showNewGameFlow`.
- `newGameFlow.ts:2778-2779` renders `.cta-hero` and advances from intro step 1 to epoch step 2. Its `.nb.next` transition advances epoch to civilization and civilization to settings. It renders human `.civ-grid`/`.cn` cards separately from `.ai-civ-grid`, as well as `.seat2-toggle-btn` and `.seat2-dist-opt`.
- At step 4, the seat-2 path advances to step 5. `renderGenStep` invokes `cfg.onStart`, which calls `doStartGame` through `main.ts`.
- `mapToolbarHud.ts:163-175` creates `data-act="interhuman"` only when visible and maps its click to `onOpenInterHumanDiplo`. `main.ts:31844-31846` toggles the interhuman HUD. `hud.ts:1668` emits the `.turn` text, `hotSeatHandoff.ts:41-42` defines the probed handoff class and ID, and `interHumanDiplomacyHud.ts:219,279` defines `.ihd-new-submit` and `.civ-ihd-overlay`.

## Differences and evidence limits

`doStartGame` hides the wizard at `main.ts:53799` and creates the map-loading overlay at `main.ts:53818` before asynchronous map generation and scene construction. Completion goes through `finishMapLoadWithPerfReport` and `loading.hide`. The adapter waiter only requires the wizard to be hidden and any viewport-sized canvas to exist; it does not require the loading overlay to be absent or check an application-level map-ready signal. It then waits a fixed 250 ms and checks map visibility once. If the loader still covers the map, the map-uncovered check can block; the waiter does not retry that check until loading completes.

The offline adapter tests exercise pure validators and forbidden-selector checks. They do not prove live selector uniqueness, visibility, enabled state, or successful transition timing. No browser, host, or product runtime was used. No evidence files were edited.

Exact Git blob IDs, sizes, SHA-256 values, source line references, and the structured findings are in `source-trace.json`. Output artifact pins are in `EVAL-SHA256SUMS.txt`.
