# Result — C22/MIG15/TASK04/G30/OP/HOST-FIRST-CITY-PURCHASE-PANEL/DEFENSE-01

- Result: offline defense PASS; host/runtime remains `BLOCK` / not run.
- UTC: 2026-12-28 19:58:36 UTC.
- New copy: `scratch/G30-TASK04-OP-HOST-FIRST-CITY-PURCHASE-PANEL-DEFENSE-01/`; primary OP runner 7872 and host dependency were not modified.
- `verifyBuild()` now runs from `--contract-check` against the real default frozen build directory (or `G30_FROZEN_BUILD`) and again in the host path before CDP attach or UI actions. Offline verification passed for all four pinned files. A wrong `index.html` SHA is rejected by the same comparator before any click.
- CDP safety: no `browser.close()` call is sent. The local adapter process exits after recording output, without sending a remote Browser.close command.
- Real DOM occlusion test is implemented for host use and called before both the city-exit and Army controls: it injects a temporary transparent overlay at the actual control center, verifies `document.elementFromPoint()` resolves to it, requires the 3×3 top-hit guard to reject the control, removes the overlay in a `finally` path, then requires the control to be topmost again. This host DOM test was not executed in this task because Chrome was prohibited.
- Tests: `node --check runner.cjs` PASS; `node runner.cjs --contract-check` PASS; all four actual frozen file pins and host dependency pin verified; wrong hash and wrong URL negatives block; no purchase, no navigation, attachAttempts=0.
- Host command and conditions are in `README.md`: approved host, host lock, pinned build directory, existing CDP endpoint, actual city name and city count. Runtime, city name/count, and overlay behavior remain unverified. Session/turn IDs: UNKNOWN.
