# G42 TASK02 isolated CDP host entry

Key: `C22/MIG15/TASK02/G42/OP/ISOLATED-CDP-HOST/01`

This directory contains a copied entry adapted to this G42 key and an isolated launcher. The launcher binds the frozen CFBE build only to `127.0.0.1` on a dynamic port, checks all four pinned build files, starts a separate sandboxed Chrome with audio muted and GPU enabled, and sets up its own CDP endpoint. The entry connects only to that endpoint, checks actual Playwright exports (`chromium.launch` and `chromium.connectOverCDP`), and drives public UI controls until it finds the first absent, hidden, ambiguous, or disabled control. It never clicks the offer send/commit control. No shared CDP endpoint is accepted.

## Offline checks

`node scratch/G42-TASK02-OP-ISOLATED-CDP-HOST-01/launcher.cjs --offline-check`

This imports the actual copied entry and launcher modules, checks their exports, verifies the frozen asset pins, and exercises negative selector and host-preflight cases. It does not bind a socket or launch Chrome. Passing this check establishes module and contract behavior only; it is not a product UI result.

## Host invocation

Run this only inside the host's existing flock wrapper with an isolated disposable copy. The wrapper must set `C22_HOST_FLOCK_HELD=1` only after holding the lock, set `C22_DISPOSABLE_COPY_ID`, and set `C22_PLAYWRIGHT_MODULE` to an absolute path for the host's `playwright-core`. Optional `C22_BUILD_DIR` defaults to the pinned build adjacent to this directory. Do not provide `C22_CDP_ENDPOINT`; this launcher creates its own.

`node scratch/G42-TASK02-OP-ISOLATED-CDP-HOST-01/launcher.cjs --host-run`

The host run's report includes `firstUnavailableControl`, or `PRE_SEND_READY` if all prerequisites through the basket are present. No host run was performed from this workspace, so the first control not available on the live page remains undetermined here.

## Transport evidence and limitations

The 8595 evidence (`scratch/host-8595-a/result.json`) shows a dynamic `127.0.0.1` port serving the four same-size/SHA frozen assets with one original response each and no refetch. This launcher reuses that loopback-and-pinned-input pattern but creates a fresh browser, port, profile, and CDP endpoint for each disposable run. The old 8595 result is transport precedent only; it does not qualify this new UI run.
