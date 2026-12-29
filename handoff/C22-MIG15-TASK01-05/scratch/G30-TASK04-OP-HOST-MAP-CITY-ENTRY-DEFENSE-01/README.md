# Host map-to-city entry — DEFENSE-01

Separate defense copy for the 7897 adapter after EVAL 7920. The original runner and product files are untouched. No browser was attached in this task.

## Exact identity and independent owner proof

The map marker gate only accepts a public, visible marker with an explicit `data-city-name` whose normalized full value equals the requested name. It never extracts a name from a label substring. Zero markers, similar names, duplicate exact names, hidden markers, and covered hit points all block before the marker click.

After the marker click, the adapter checks `.civ-v-w3-city-name` for the same exact name. It then uses the visible `button.civ-cs-tab[data-tab="miasto"]` control and reads the independent public owner badge at `.civ-cs-tab-panel[data-tab="miasto"] .mbadge`. The source template in `scratch/candidate-mig15/gra/src/ui/cityPanel.ts` shows the owner badge in the `miasto` tab. An absent, hidden, or non-player owner badge blocks.

The successful report is a `handoff.json` with exact city name, `owner: "Gracz"`, `nextRunner: "7872"`, and the four frozen build pins. Runner 7872's caller must set `G30_FIRST_CITY_NAME` to that exact same value. This copy's `--verify-7872-handoff` command checks the file and blocks on a similar name, non-player owner, wrong next runner, or mismatched pin array.

## Pinned contract and offline commands

From the migration workspace root:

```powershell
node --check scratch\G30-TASK04-OP-HOST-MAP-CITY-ENTRY-DEFENSE-01\runner.cjs
node scratch\G30-TASK04-OP-HOST-MAP-CITY-ENTRY-DEFENSE-01\runner.cjs --contract-check
```

The contract check verifies all four build file byte counts and SHA-256 values, Playwright 1.56.1 package path/version/SHA, and the negative for a wrong build hash and wrong active URL. It tests a similar city name, ambiguous and missing markers, overlay, missing/hidden/foreign owner, and an exact versus mismatched 7872 handoff. No attach attempt is made.

## Host-only command (not run)

Only on the approved host with the existing pinned map already open and the shared host lock held:

```powershell
$env:G30_HOST_FLOCK_HELD = '1'
$env:G30_CDP_ENDPOINT = '<existing approved host Chrome CDP endpoint>'
$env:G30_FROZEN_BUILD = (Resolve-Path 'scratch/host-task14-cfbe3ae0-02').Path
$env:G30_TARGET_CITY_NAME = '<exact visible city name>'
node scratch\G30-TASK04-OP-HOST-MAP-CITY-ENTRY-DEFENSE-01\runner.cjs --host-map-entry
```

Pass the produced handoff into the 7872 consumer before its UI action:

```powershell
$env:G30_CITY_HANDOFF = '<path to handoff.json>'
$env:G30_FIRST_CITY_NAME = '<same exact visible city name>'
node scratch\G30-TASK04-OP-HOST-MAP-CITY-ENTRY-DEFENSE-01\runner.cjs --verify-7872-handoff
```

This task did not run either host command because the assignment prohibits Chrome/host attach. The source scan found the map badge implementation uses `THREE.Sprite`/`CanvasTexture` and did not establish that the pinned live map exposes a qualifying public DOM marker. Runtime result is therefore BLOCK until an authorized host capture provides that state. The adapter does not close the connected CDP browser.
