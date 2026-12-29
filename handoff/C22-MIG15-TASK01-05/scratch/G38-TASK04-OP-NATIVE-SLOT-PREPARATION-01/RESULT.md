# RESULT/BLOCK — C22/MIG15/TASK04/G38/OP/NATIVE-SLOT-PREPARATION/01

**Result: BLOCK for creating the requested 12/42-city scenarios.** I inspected the actual save path and prepared a fail-closed public-UI save adapter. This offline work cannot create/found the cities or prove either target scenario feasible. No host Chrome/runtime run occurred; no runtime PASS is claimed.

The saved-game mechanism is IndexedDB, not a file inferred from a suffix: public Save dialog -> `persistSaveToSlot` -> `saveToLocal` -> IndexedDB database `thegame-saves`, object store `kv`. Save UI derives a new slot ID for a new label; same-label save triggers an overwrite confirmation. The adapter verifies empty profile through the public Load UI, requires a visible explicit player-city count of exactly the requested value, fills a unique label and clicks public Save. It will BLOCK if the public UI does not expose a count in an accepted form, if the profile is not visibly empty, if count differs, or if label collision is detected. It never uses debug hooks or direct state/storage access.

12 could be reached by ordinary gameplay if settlers and valid locations are available, but this was not executed or verified. The inspected public setup path provides no deterministic 12/42 city-count setting; 42 is not established as reachable by this preparation path. The current module only saves an already prepared, publicly visible exact-count game state and does not itself found cities. Host needs an additional UI-only founding workflow before this can satisfy scenario creation.

## Offline negative checks

- `node --check ...prepare-native-slot.cjs`: PASS (syntax).
- `node ...prepare-native-slot.cjs --contract-check`: PASS_OFFLINE_CONTRACT; accepts the two requested counts only. No UI/runtime.
- `node ...offline-negative.cjs`: PASS_OFFLINE_NEGATIVE; rejects 11 and 43, rejects exact/case-insensitive occupied labels, and rejects generic ambiguous city totals. No UI/runtime.
- Host browser command was not run; `C22_PLAYWRIGHT_MODULE` was not supplied in this environment.

## Host command

```powershell
$env:C22_PLAYWRIGHT_MODULE = '<host supplied absolute C22_PLAYWRIGHT_MODULE>'
node scratch\G38-TASK04-OP-NATIVE-SLOT-PREPARATION-01\prepare-native-slot.cjs --host-run --cities 12
```

Use `--cities 42` for that scenario. This attaches to existing host Chrome at CDP `127.0.0.1:9222`. The result `UI_ACTION_COMPLETED_UNVERIFIED` records only the click and dialog closure; the host must verify the new slot through public Load UI. Host command limitations: a public player-city count must be visible in recognized UI text, game must already be in progress, all slot UI checks must pass, and the adapter does not create cities. No runtime evidence exists.

## Artifact pins

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `prepare-native-slot.cjs` | 6048 | `34673ABCE09A4A13F7EFFE6F853D213CD7345EA42189786176A304F84D733D88` |
| `offline-negative.cjs` | 852 | `9033F4AB4B80BC6FE06EA44899FDBD8EB9793CCE8BC57277ACD14B7C2EE432C7` |
| `README.md` | 3988 | `4DB5C2333047126A3472FF11DB3C02B07CADBEAE5FB021E4826B97BC71C35304` |

`RESULT.md` is this report and is excluded from the pin table to avoid self-reference. The exact frozen build under `scratch/host-task14-cfbe3ae0-02` was inspected; source references were inspected under `../candidate/gra/src` read-only. Product files and previous evidence were not modified.
