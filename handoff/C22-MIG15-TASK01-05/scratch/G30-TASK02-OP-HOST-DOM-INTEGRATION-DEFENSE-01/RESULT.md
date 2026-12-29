# C22/MIG15/TASK02/G30/OP/HOST-DOM-INTEGRATION/DEFENSE-01

## Result

Status: **BLOCK** for host execution. The assignment forbids Chrome execution in this environment, so no real-browser run or game/P7 evidence is claimed. Product page and state were not touched. Host session and turn: **UNKNOWN**.

Created an isolated defense copy that calls the pinned original `readHostPublicSnapshot` and `validateHostPublicSnapshots`. It adds wrong-city-before-click, wrong-owner, wrong-balance, stale readback, and stale selected-but-hidden tab cases. Existing real-layout cases cover a public click, overlay hit testing with `elementFromPoint`, opacity-zero button/ancestor, and aria-hidden ancestor. Assertions expect the original reader/validator to refuse or reject the cases. The fixture is a test page, not P7.

## Verification run here

- `node --check scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION-DEFENSE-01/defense.cjs` — PASS.
- `node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION-DEFENSE-01/defense.cjs --contract-check` — PASS (`OFFLINE_CONTRACT_OK`); pinned inputs matched. Chrome was not launched; host cases remain NOT RUN.
- Host command, for an authorized host with its existing Chrome and shared flock:
  `node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION-DEFENSE-01/defense.cjs --host-run`
  Required environment: `C22_HOST_FLOCK_HELD=1`, `C22_CDP_ENDPOINT` set to the existing host CDP endpoint. This command was not run.

## Files

- `defense.cjs` — 12,982 bytes; SHA-256 `0b3c491321768759681f40c37cb80718a8d9bda6c8e7f9b8b7e385fa18b31f95`.
- `README.md` — 1,435 bytes; SHA-256 `994fc94f484f3160e252fc8c194b28bfa30ccafa56883cc8ba35e0cbf2c9fea6`.
- Pinned original probe — 33,249 bytes; SHA-256 `1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6` (unchanged).

Timestamp: 2026-12-28 20:25:59 UTC.
