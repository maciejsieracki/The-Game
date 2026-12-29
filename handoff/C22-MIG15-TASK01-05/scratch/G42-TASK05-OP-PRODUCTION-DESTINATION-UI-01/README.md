# C22/MIG15/TASK05/G42/OP/PRODUCTION-DESTINATION-UI/01

## Scope

Prepare an offline-tested, host-only Playwright read step that binds the general selected in the visible recruitment panel to that general's visible army stack, records the exact visible count of one unit type for that general and a separately named second general, observes a one-unit composition increase on the selected general, then rereads both counts. It never clicks production, queue, send, unit-selection, or other game controls. A selection change with no composition delta is an explicit negative case and cannot pass as delivery.

The probe uses only rendered public DOM: recruitment buttons `[data-erp="gen"][data-gen][aria-pressed="true"]`, army stack roots `.civ-army-stack`, commander cards with public `data-commander="true"` and `data-unit`, and visible `.ash-card-name` text. It reads no globals, storage, framework state, network data, or app internals.

## Pins

- Candidate Git HEAD: `0168941e3d084207402bd8fc4c21457764b3f703`
- Candidate index tree: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`
- Frozen build directory: `scratch/host-task14-cfbe3ae0-02`
- Frozen output pins:

| File | Bytes | SHA-256 |
|---|---:|---|
| `index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

The source selectors are pinned to `gra/src/ui/armyStackHud.ts` (22,210 B, `f69bb9444a67cbc809dc57b74a241b29c3bfc809d0a87a76f4dd91441193b2eb`) and `gra/src/ui/empireRecruitPanel.ts` (30,087 B, `4d078ffbcd9acd73a9fa7b854aad8c0cc0c51c5c2faaad2da15d1e263e516e7a`). The runner verifies these source identities and all four built output pins before host use.

## Offline command

From the migration root:

```powershell
node --check scratch\G42-TASK05-OP-PRODUCTION-DESTINATION-UI-01\production-destination-ui.cjs
node scratch\G42-TASK05-OP-PRODUCTION-DESTINATION-UI-01\production-destination-ui.cjs --offline-test
```

The synthetic checks require target composition `+1`, the second general unchanged, reread counts preserved, and reject a selected-general switch with unchanged compositions.

## Host-only command

Use only on the approved host. Supply its existing Playwright module path and CDP endpoint. Open the pinned `index.html` in the approved Chrome first and have the game state already show exactly two separate army stacks, the selected general's recruitment panel selection, and production naturally approaching completion. Set the exact public commander ID of the second general and exact visible unit name being counted. The script attaches to the already-open pinned-build tab and reads only; it creates no page and performs no navigation or clicks. It writes `host-result.json` in this task directory with exclusive creation. It blocks if either general's one-commander stack is not uniquely visible, if the selected general does not gain exactly one requested unit within 180 seconds, if the second changes, or if the reread counts differ.

```powershell
$env:C22_PLAYWRIGHT_MODULE = 'C:\absolute\host\path\node_modules\playwright-core\index.js'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_SECOND_GENERAL_ID = 'exact-public-commander-unit-id'
$env:C22_PRODUCTION_UNIT_TYPE = 'exact-visible-unit-name'
node scratch\G42-TASK05-OP-PRODUCTION-DESTINATION-UI-01\production-destination-ui.cjs --host-run
```

No Chrome/Playwright host run was performed in this workspace. The script does not use a private page global and does not infer a delivery from the recruitment selector changing.
