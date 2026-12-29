# C22/MIG15/TASK02/G43/EVAL/SOURCE-TRACE/01

Audit only. This folder records an independent raw Git source trace for the Task02 page-session adapter and the `mainTsSha256` value in its `input-pins.json`.

`source-trace.cjs` reads pinned blobs directly with `git cat-file`; it does not use a browser, host, or product runtime and does not modify the source evidence. It verifies the Task02 input-pins file and raw `main.ts` byte count, blob ID, and SHA-256, then records exact source references for the wizard, menu, map toolbar, HUD, hot-seat handoff, interhuman diplomacy overlay, and map-loading overlay.

Run from the migration root:

```powershell
node --check scratch/G43-TASK02-EVAL-SOURCE-TRACE-01/source-trace.cjs
node scratch/G43-TASK02-EVAL-SOURCE-TRACE-01/source-trace.cjs
```

The audit does not qualify OP 9376 or 9479. It does not replay the adapter or edit any evidence. See `RESULT.md` and `source-trace.json`; exact output pins are in `EVAL-SHA256SUMS.txt`.
