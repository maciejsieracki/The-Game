# G37 TASK04 — Save discovery

Key: `C22/MIG15/TASK04/G37/OP/SAVE-DISCOVERY/01`

## Result

BLOCK for identifying a real compatible save in the permitted project/build files. A recursive, read-only extension scan of `The-Game/gra` and `scratch/host-task14-cfbe3ae0-02` found no `.civ6save`, `.save`, or `.sav` files. No private profile was read. The build directory contains the game bundle and build logs, not save-slot data. Project source confirms the public load dialog renders `.civ-sl-row` with a slot ID, label, and context string whose city count is produced by `formatMiastaCount`.

The host-ready runner opens the public “Wczytaj grę” button, reads rows from that dialog, requires exactly one requested slot whose displayed city count matches the expected count, selects it, and submits the dialog. It fails closed for an empty list, unreadable or incompatible count, and ambiguous candidates. No host command was run, so there is no runtime or loaded-game PASS claim. Since no real compatible slot was present in the inspected project/build files, the real 12/42 save path remains blocked pending host-side save availability through the public menu.

## Offline checks

Commands run from the workspace root:

```powershell
node --check scratch/G37-TASK04-OP-SAVE-DISCOVERY-01/save-discovery.cjs
node scratch/G37-TASK04-OP-SAVE-DISCOVERY-01/save-discovery.cjs --offline-test
```

Both succeeded. The offline checks cover one matching slot, no save rows, an incompatible city count, an unreadable city count, and ambiguous matching rows. The synthetic rows are contract fixtures only; they are not represented as real game saves.

## Host command (host only; not run here)

From the migration-C22 workspace root, with the host's local game and CDP listener already available:

```powershell
$env:C22_PLAYWRIGHT_MODULE = 'C:\Users\Maciej Sieracki\C22-Recovery\gpu-check\node_modules\playwright-core'
node .\scratch\G37-TASK04-OP-SAVE-DISCOVERY-01\save-discovery.cjs --endpoint http://127.0.0.1:<host-cdp-port> --expected-cities 42
```

Add `--slot-label '<exact public-menu label>'` if the menu lists more than one 42-city save. The command does not create, import, or modify saves.

## Artifact pins

`save-discovery.cjs`: 6,160 bytes, SHA-256 `57ceeddf768a116b56ea9ebc84f6ba0cabef79610e6108a69112f73ca085a0f8`.

`RESULT.md` is pinned by byte count and SHA-256 in the keyed RESULT message.
