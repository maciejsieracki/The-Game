# C22/MIG15/TASK04/G31/OP/DOM-MARKER-OBSERVER/01

Standalone offline observer for the G30-host-ui-14 production-decision path.

`inventoryDataSpOpen(document)` snapshots every `[data-sp-open]` element before any click, including hidden DOM copies, and returns a total count with marker ID and inferred city. `observeBeforeClick` requires an explicit city and exactly one marker bound to that city; missing or duplicate matches throw before the callback runs.

City binding first uses the nearest `[data-city-name]`. For the G30 text shape, it falls back to the nearest ancestor text containing `Produkcja: <city>`. The observer is a host-side diagnostic helper; it does not start Chrome, access a live host session, change product code, or make product claims.

## Offline verification

Run from the repository root:

```powershell
node scratch/G31-TASK04-OP-DOM-MARKER-OBSERVER-01/test.cjs
```

The fixture checks that a hidden duplicate is included and makes the target ambiguous, that two distinct cities are independently addressable, and that an unknown city cannot click.
