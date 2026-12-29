# G35 TASK04 Empire Input

Key: `C22/MIG15/TASK04/G35/OP/EMPIRE-INPUT/01`

`runner.cjs` accepts an existing game save by absolute path. It checks JSON parsing, the actual `cities` array, unique scalar city IDs, and exact 12 or 42 city count. It does not create or alter a save. The offline contract check includes 12/42 positive inputs and negative missing-city, duplicate-ID, and mismatched-cost cases.

## Input format

Pass the existing serialized game save JSON directly. The required shape is the game save object with a top-level `cities` array; each city must have `id` (or `cityId`). Optionally set `empireInput.expectedCityCount` to `12` or `42` in the input. Otherwise pass the expected count on the command line. The save is not copied into this directory.

Example command:

```powershell
node scratch\G35-TASK04-OP-EMPIRE-INPUT-01\runner.cjs --file 'C:\absolute\host\path\scenario-save.json' --expected-cities 12
```

The host run must load the same file through the app’s public UI and then record a public-UI before/after snapshot for costs and counters. The current checked source has a save-slot UI for local/remembered autosaves, but no arbitrary JSON file input. This runner therefore reports `INPUT_READY_HOST_UI_REQUIRED`; it does not fabricate a load, click, cost delta, or counter delta. No Chrome session was opened in this task.

## Offline checks

```powershell
node --check scratch\G35-TASK04-OP-EMPIRE-INPUT-01\runner.cjs
node scratch\G35-TASK04-OP-EMPIRE-INPUT-01\runner.cjs --contract-check
```

`validateTransition(before, after, expected)` is the offline oracle for a later observed action: costs are debits (positive expected amount), counters are increments. It rejects any cost or counter delta that differs from the declared action.
