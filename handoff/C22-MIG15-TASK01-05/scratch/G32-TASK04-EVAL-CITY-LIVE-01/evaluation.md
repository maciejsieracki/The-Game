# G32 TASK04 EVAL: CITY-LIVE/01

Key: C22/MIG15/TASK04/G32/EVAL/CITY-LIVE/01
Verdict: BLOCK

## Pinned input verification

All four supplied inputs matched the stated byte count and SHA-256:

| Input | Bytes | SHA-256 |
|---|---:|---|
| `G30-host-ui-14.source.cjs` | 5886 | `847b133ad5a04f119d87fb431c46043c4900c6276af51eef4836af9c0165aa09` |
| `observer-8072.cjs` | 4054 | `03fba8ac6ebf1191e923caa9bdfaa99e2024fa42491ef9e5dcb9c5319a4273ff` |
| `test-offline.cjs` | 2040 | `62a71d70a8857d5922eb7e653bdee4cd23063c2d074152c236ccada92372cb06` |
| `host-result.json` | 2626 | `addf45bacb9b7a7766cfcaf585df5b3b2b2ffc5a14f5e6c697d9c65d6d90f975` |

## Independent findings

- Re-ran `node scratch/G32-TASK04-OP-CITY-LIVE-01/test-offline.cjs`: exit 0, `PASS_OFFLINE_LOGIC_ONLY`; all five synthetic cases passed (single expected marker ALLOW; duplicate, wrong-city, missing, and hidden marker BLOCK).
- The observer's `DOM_INVENTORY_EXPRESSION` is written to enumerate all `[data-sp-open]` nodes and record each node's visibility/actionability and nearest short `Produkcja:` ancestor. This is a plausible inventory expression, but the pinned host source does not invoke it or connect it to the observer endpoint.
- `test-offline.cjs` calls only `inspectInventory` with hand-authored arrays. It does not evaluate the DOM expression, start the HTTP observer, POST an observed inventory, or exercise any browser DOM.
- The host harness identifies an `Otwórz` button and its city text, then clicks it. It does not snapshot all marker nodes before that click, so it cannot establish that the target is unique among hidden and visible copies or bound to the intended city before the action.
- The offline duplicate fixture has two markers both bound to Roma; the wrong-city fixture has one Ateny marker against expected Roma. Neither is a live two-city UI check. No live hidden-copy check is evidenced.
- `host-result.json` explicitly records no live DOM inventory / no real click and a loopback POST failure (`EACCES`). Thus actual-DOM-before-click evidence and the requested hidden-copy/two-city negative evidence are absent.

## Gaps required to clear BLOCK

A permitted host run must capture the complete pre-click marker inventory from the actual DOM, including hidden markers, and demonstrate the observer's real transport path. Evidence must include at least a hidden duplicate and a marker/city mismatch or two-city case being blocked before any city marker click, plus the single intended city being allowed. Current inputs establish only offline guard behavior.
