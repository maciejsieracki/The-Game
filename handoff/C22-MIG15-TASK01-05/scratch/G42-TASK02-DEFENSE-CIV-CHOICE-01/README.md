# C22/MIG15/TASK02/G42/DEFENSE/CIV-CHOICE/01

## Scope and result

This defense prepares an isolated authorized-host flow that resolves the two civilization cards by exact public display name, verifies each public selected marker, and then checks that the public diplomacy row contains the Polish recipient label `RZYMIANIE`. The flow has no offer or send step. This child ran only offline pin and helper checks; no Chrome, host command, or product session was used. Host outcome remains unknown.

## Pinned evidence

| Input | Bytes | SHA-256 |
| --- | ---: | --- |
| `scratch/host-ready42-a/result.json` | 2,545 | `b50d70a7fe36f911823eb4825ab707c9b56983ebfbcdbdeff3d693b38f2f7f6f` |
| `scratch/G42-TASK02-OP-HOTSEAT-READY-UI-01/block-2026-12-29T09-18-57-093Z.png` | 533,735 | `8e66edec80268d6d19ae448eabf61d69287091d3a359898212991c85b816130f` |
| `scratch/G42-TASK02-OP-HOTSEAT-READY-UI-01/entry.cjs` | 12,325 | `a74d42e8dc4ccec703d01be64e9da031439c1daed806dfaa73f960202f277184` |
| `scratch/G42-TASK04-OP-LOOPBACK-API-INTEGRATION-01/ui14-driver.cjs` (event 8816 source) | 1,988 | `9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf` |

| Pinned build input | Bytes | SHA-256 |
| --- | ---: | --- |
| `index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

The host-ready result records URL `http://127.0.0.1:52423/index.html`, successful menu start/configure, and the block at first civilization selection because the generic card selector found 8 visible choices. Its screenshot shows eight cards labeled `GRECY`, `RZYMIANIE`, `CHIŃCZYCY`, `INKOWIE`, `ZULUSI`, `EGIPT`, `SUMEROWIE`, and `HARAPPA`.

Event sequence 8816 points to the pinned `ui14-driver.cjs` source above. That driver records the loopback `/index.html` navigation through the wizard and first turn. Its card-selection calls use `.first()` and do not establish which exact civilization or recipient was selected. This defense keeps the navigation sequence, requires a complete eight-card public inventory with unique labels, explicitly selects `GRECY` and then `RZYMIANIE`, and checks the public selected marker (`.card.sel`, also allowing selected ARIA attributes). It stops with BLOCK if the inventory, uniqueness, marker, or Polish recipient check does not match.

## Offline checks

`node scratch/G42-TASK02-DEFENSE-CIV-CHOICE-01/defense.test.cjs` passed: exact eight-card inventory, `GRECY` resolution, `RZYMIANIE` resolution, duplicate-name refusal, out-of-inventory refusal, and incomplete-list refusal.

`node scratch/G42-TASK02-DEFENSE-CIV-CHOICE-01/defense.cjs --offline-check` passed the result, screenshot, prior-flow, and four build-file pins. These are offline checks only, not host UI evidence.

The host flow waits up to 18 seconds for later-rendered unique controls and the complete civilization list, and up to 4 seconds for a selected marker after each choice. On BLOCK it captures URL, visible labels, console errors, and a screenshot with size and SHA-256. It does not use a first-match click and has no send/commit action.

## Child artifact pins

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `defense.cjs` | 12,409 | `b03dc2690759ec69ae0533e0ee3cd52d89d31923250e5772be417eccc18a13fc` |
| `defense.test.cjs` | 1,335 | `e1bcde7c3313fcf70165dbbb667f652e0e15fb98aa38fbf2e516c429feed6165` |

STOP and P8 HOLD remain in force.
