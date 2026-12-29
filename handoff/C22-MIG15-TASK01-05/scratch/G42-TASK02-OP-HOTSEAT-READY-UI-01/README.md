# C22/MIG15/TASK02/G42/OP/HOTSEAT-READY-UI/01

## Scope

This child produced a host-ready, public-DOM Playwright flow to the pre-send diplomacy basket. It did not connect to Chrome, invoke a host command, touch the product, or click a send/commit action. `--host-run` is reserved for the authorized host under its flock and disposable copy.

## Prior evidence

`scratch/host-8892-a.json` is 2,662 bytes, SHA-256 `a0c6e4c610bb883b9040fa75408c872e207cd10a08a9edeb4b04dd9dc187610e`. It reports BLOCK at `main-menu-start`, count 0, for `button:has-text("ROZPOCZNIJ GRÄ")`. That evidence has no page URL, visible-label inventory, screenshot, or console-error capture. The label is visibly mojibaked in the artifact. The new flow matches the start button by a normalized, accent-insensitive visible label predicate and still requires exactly one visible, enabled match before clicking.

No 8816-named host file or direct 8816 reference was found among the top-level `scratch` artifacts available to this child. Therefore the exact 8816 URL, visible controls, and successful navigation steps are unavailable here. `scratch/host-8811-a.json` is available as a separate success artifact: it pins the same four build files below and records passage to the initial game turn and city-list read. It is not labeled or treated as 8816 evidence.

| Build file | Bytes | SHA-256 |
| --- | ---: | --- |
| `index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

The matching build pins and separate 8811 success show that the build identity agrees with a nearby successful public UI run. They do not prove the 8816 route or establish the correct 8892 page from URL evidence.

## Flow guards and diagnostics

- Every selector waits a bounded time for a later-rendered control.
- A control is clicked only when exactly one match is visible and enabled. Duplicate matches block before click.
- The start label is normalized so Polish diacritics and the mojibake visible in 8892 can be recognized without broad generic-button clicking.
- On BLOCK, the report captures the current URL, visible button/link labels, recent console and page errors, and a screenshot with byte count and SHA-256.
- The flow fills and reads the public gold amount, inspects the submit control, and stops without clicking it.

## Offline verification

`node scratch/G42-TASK02-OP-HOTSEAT-READY-UI-01/flow.test.cjs` passed four helper scenarios: delayed-render unique control, duplicate-control refusal, duplicate normalized-label refusal, and locale normalization.

`node scratch/G42-TASK02-OP-HOTSEAT-READY-UI-01/entry.cjs --offline-check` passed the four build-pin checks. Both commands ran offline without Chrome or product access. This is helper/build evidence only; it is not a host UI result.

## Child artifacts

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `entry.cjs` | 12,325 | `A74D42E8DC4CCEC703D01BE64E9DA031439C1DAED806DFAA73F960202F277184` |
| `flow.test.cjs` | 2,340 | `4EAC4B29B7DC3FA48C5DC53014CF6DAA3E9F5ACBDEB5A72AF5F7406197E2145C` |

STOP and P8 HOLD remain in force.
