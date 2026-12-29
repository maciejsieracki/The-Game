# C22/MIG15/TASK04/G38/OP/NATIVE-SLOT-PREPARATION/01

## Result: BLOCK for native scenario preparation; UI save adapter prepared

Offline source inspection established the real persistence path: the public **Zapisz grę** dialog chooses a fresh slot ID from a new label and calls the game's save callback; `persistSaveToSlot` builds the live snapshot and calls `saveToLocal`; `saveToLocal` stores new saves in IndexedDB (`thegame-saves`, store `kv`). `localStorage` is legacy-read compatibility and settings, not the new-save backend. The frozen task14 artifact is the built HTML and audio sidecars, so bundled text alone is not treated as source proof; source references below were inspected separately.

The requested module is an executable host adapter for a game already open in host Chrome. It uses only visible game UI: public pause menu, public Load dialog empty-state/disabled explanation, visible city-count text, and public Save dialog. It will refuse a wrong count, an unrecognized count, a nonempty profile, or an occupied label. It does not create/found cities. The inspected game has no public setup control for a deterministic 12/42 player-city scenario; the founding flow is an in-game action after starting a match. Therefore neither target's actual preparation feasibility was demonstrated offline. Twelve cities may be reached through ordinary play when sufficient settlers and valid locations exist; 42 cities cannot be certified feasible from the inspected public setup path. Host runtime remains NOT RUN.

## Artifacts

- `prepare-native-slot.cjs` — host-attached, UI-only adapter. Does not launch Chrome or manipulate game state/storage directly.
- `offline-negative.cjs` — negative checks for wrong counts, occupied/case-colliding labels, and ambiguous total count.

## Offline checks

```powershell
node --check scratch\G38-TASK04-OP-NATIVE-SLOT-PREPARATION-01\prepare-native-slot.cjs
node scratch\G38-TASK04-OP-NATIVE-SLOT-PREPARATION-01\prepare-native-slot.cjs --contract-check
node scratch\G38-TASK04-OP-NATIVE-SLOT-PREPARATION-01\offline-negative.cjs
```

These validate syntax and the fail-closed guards only. They do not prove the target UI selectors, city-count presentation, save completion, IndexedDB contents, or 12/42 feasibility.

## Host command

Run only in the host environment with host-owned Chrome already open on the game and CDP available at `127.0.0.1:9222`. Set the host-supplied absolute module path exactly as provided by the host; do not substitute a local guessed path.

```powershell
$env:C22_PLAYWRIGHT_MODULE = '<host supplied absolute C22_PLAYWRIGHT_MODULE>'
node scratch\G38-TASK04-OP-NATIVE-SLOT-PREPARATION-01\prepare-native-slot.cjs --host-run --cities 12
```

For 42, replace `12` with `42`. Adapter output `UI_ACTION_COMPLETED_UNVERIFIED` means only that the public Save button was clicked and the dialog closed; a host must separately verify the slot appears in the public Load UI. A selector/city-count mismatch returns BLOCK before save. The module cannot manufacture missing cities, so reaching a target remains a prerequisite.

## Source basis

- `scratch/host-task14-cfbe3ae0-02/build.log`: frozen build reports the cfbe3ae0 tree and `dist/index.html` artifact; this directory has no source tree.
- `../candidate/gra/src/ui/saveLoadDialog.ts`: distinct new label maps to `uniqueSlotIdFromLabel`; matching label triggers an explicit overwrite confirmation; dialog's Save button invokes the game save callback.
- `../candidate/gra/src/main.ts`: `persistSaveToSlot` checks gameplay save gates and calls `saveToLocal(slotId, buildSaveGameSnapshot(label))`.
- `../candidate/gra/src/game/save.ts` and `idb-storage.ts`: new saves use IndexedDB through the game storage wrapper.
- `../candidate/gra/src/ui/gamePauseMenu.ts`: public pause controls use `data-act="save"` and `data-act="load"`; Load is disabled with a no-save title when the public profile has no save.

No Chrome, WSL, Codex CLI, or product runtime was used.
