# C22/MIG15/TASK01/G31/OP/HOST-BYTES-LAUNCHER/01 — RESULT/BLOCK

- UTC start: 2026-12-28T21:07:03Z.
- Scope: executable host-only loaded-byte measurement launcher, using the G30 producer pinned at SHA-256 `5c63c4d1d3e1a4c2155404f2cc74936dd626e5587e9f40dce001e6053ba56503`.
- Host run: not performed here. The launcher is intentionally restricted to the host with the C22 flock held; Chrome was not started in the sandbox.
- Offline checks: `node --check` passed for launcher and tests; `node --test` passed 6/6.
- Checked inputs: all four local build assets match their byte-count and SHA-256 pins; the G30 producer matches the required `5c63c4d1…` SHA-256.
- Artifact SHA-256: `launcher.cjs` `76f3160a2418a4e1cb1a211243f1a92ffd6b2eb1e1a4bf391b5b198a83c7faa5`; `launcher.test.cjs` `3c10f902eb440782a7145e3e469b1d7fce22c8c581e2ab3257ba41ced327737f`; `README.md` `8184b542029f8e42fc652c3f6613414f942bc39aba08bda808f13f9bc2222ff6`.

The launcher serves the four pinned build files on a dynamically assigned `127.0.0.1` port, starts one isolated muted headless Chrome, requires exactly one blank page target, and arms the G30 CDP response capture before its first navigation. It aborts non-loopback page requests and closes the owned browser and server on both success and failure. It does not invoke the G30 bridge.

No live loaded-byte evidence was produced. Keep loaded-byte qualification BLOCK until the host run returns a report for the intended disposable copy. The launcher artifact itself is ready for independent review and host execution under the existing host flock wrapper.
