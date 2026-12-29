# C22/MIG15/TASK05/G31/EVAL/PREFLIGHT-PIN-TIMEOUT/01 — RESULT

Result UTC: 2026-12-28 21:11 UTC

## Verdict

**PASS for the offline mock checks; BLOCK for a host-integrated preflight/timeout qualification.** I independently ran the exact `runner.cjs` bytes. It exited 0 and printed `PASS for offline preflight fixture only`. No Chrome, LIVE, product code, P8, or replay was used. This result makes no statement about seq 7998 or its ACKs.

## Checks observed

- The preflight hashes the bytes read from the local `playwright-core/package.json` before invoking the supplied callback. The observed SHA-256 was `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`; identity was `playwright-core@1.56.1`. The matching case invoked the mock callback once.
- Flipping one byte in a copied in-memory buffer caused the hash check to throw before the mock callback; its count remained zero. This demonstrates rejection for that in-memory package-manifest substitution.
- The runner spawned a hanging Node child itself, received `ready`, and its 400 ms timer killed that child. It observed `SIGTERM` and close after 408 ms, within its 2900 ms assertion.

## Limits and failure risks

- The pin covers only `package.json` bytes, not the installed Playwright JavaScript files or the full dependency tree. An altered implementation with the same manifest is not rejected by this fixture. The mutation test changes bytes in memory rather than replacing the on-disk dependency or loading a substituted package.
- The callback is a mock. No actual preflight-to-host connection path, transport timeout, or host cleanup path runs, so the result cannot show that an actual connection cannot falsely pass after dependency substitution.
- Timeout cleanup is limited to the exact child handle created by `spawn`; no process-tree or host-owned Chrome cleanup is exercised. The test only confirms that this child closed in this run. `child.kill()`'s return value is ignored, and if the child did not close, the fixture's secondary deadline rejects without another cleanup attempt. That leaves a possible orphan process on a kill failure.
- The secondary `setTimeout` in `Promise.race` is not cleared after the child closes. The direct invocation returned after about 3.9 seconds despite the child closing in about 0.4 seconds, due to that pending watchdog timer.
- Thus these bytes establish the narrow offline behaviors above, not reliable host integration, full dependency integrity, or general timeout cleanup.

## Artifact hashes

Input `runner.cjs`: `19884c309d2095d3b28fa720f29594af07b41c0a723b9480b673566900cc20bf`  
Input `README.md`: `5b74910ff65e5fb5b5252c97555e806ae9a92273c7c6a3d8b10f8cc2c6ea1a8d`  
Input `RESULT.md` (pre-existing): `8de8811208610808481f434a7807111e842cda761d435c4e781afbdc8bd1c26d`
