C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-07 BLOCK 2026-12-28 20:22:35 UTC

Session and turn identifiers: unavailable in this worker context. Live browser/game result: BLOCK. Chrome, WSL, Codex, and product runtime were not used; no CDP connection was made.

Created a fresh copy at `scratch/G30-TASK05-OP-PROBE-DEFENSE-07/` from DEFENSE-06. No product or input file was changed. The previous callback, identity checks, and clipping logic were retained.

## Changes

Both host paths now go through `connectHostPage`. A simulated `connectOverCDP` rejection before browser-handle return propagates without any local or remote close call. If `newPage` fails after a handle exists, the helper closes only the local Playwright connection before propagating the error. Normal returned handles still use local detach in outer cleanup. The probe contains no `browser.close()` call.

The local hook is guarded by exact byte and SHA-256 pins for the installed Playwright Core 1.56.1 package and modules `Browser.js`, `connection.js`, `browserType.js`, and `channelOwner.js`, which participate in browser handle ownership and close behavior. The test verifies these pins offline before exercising fake lifecycle cases.

## Checks (Windows host)

- `node --check scratch/G30-TASK05-OP-PROBE-DEFENSE-07/probe.cjs` — PASS.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-07/probe.cjs --cdp-teardown-test` — PASS: no remote browser close call; both host paths use guarded attach/page creation and final local detach; connect rejection yielded 0 local/0 remote close calls; newPage rejection yielded 1 local/0 remote; success plus detach yielded 2 local/0 remote.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-07/probe.cjs --callback-test` — PASS, closure-free callback and 17 negatives.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-07/probe.cjs --contract-check` — OFFLINE_CONTRACT_PASS for the pinned build; runtime DOM was not observed.
- No host browser command was run. Live CDP and game outcomes are BLOCK.

## Artifact hashes

- `probe.cjs`: 37,776 bytes; SHA-256 `89e178cfd3c82187916dcf362ffaa4e59045b9b99aa4a2d75c37d018327ab4c2`
- `README.md`: 2,375 bytes; SHA-256 `e954156b57353c0331cdad4ea1840a452005b25d58fe32a15b1de62443e7d05b`

Playwright module pins verified by the offline test:

- `package.json`: 1,454 bytes; `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`
- `lib/client/Browser.js`: 6,105 bytes; `17be22b81b9aaed6dd9cb9d7d774007ef1d911db986ce9ee597677f5b3ce3d29`
- `lib/client/connection.js`: 12,281 bytes; `c3c11953b34ca18ef2d28515fab5d2806944474694d55805f73f8d2abafa94a2`
- `lib/client/browserType.js`: 8,961 bytes; `a5c3aa4c7580393175b900c6931ba1c7fc28d65757d46d9bf8b22080475961c2`
- `lib/client/channelOwner.js`: 7,703 bytes; `7052cae26b3fc156572494b9cf8a6cdddc8d3845aea7dec9ef7642f44f866c7e`
