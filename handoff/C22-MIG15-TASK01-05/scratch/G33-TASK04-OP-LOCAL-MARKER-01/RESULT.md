# C22/MIG15/TASK04/G33/OP/LOCAL-MARKER/01 — RESULT/BLOCK

**Result:** `PASS_OFFLINE` for the local observer integration and identity checks. **Host/browser status:** NOT RUN. This is not a host-runtime or P7 result.

## Work done

- Created an isolated copy of UI14 at `scratch/G33-TASK04-OP-LOCAL-MARKER-01/launcher.cjs`.
- The copied launcher directly requires `scratch/G31-TASK04-OP-DOM-MARKER-OBSERVER-01/dom-marker-observer.cjs`, snapshots all real `[data-sp-open]` DOM markers, routes the explicit `C22_TASK04_CITY` through the observer, rechecks the selected marker ID, and clicks that marker. After the click it checks the visible panel text against the expected city.
- The copied launcher writes any future output only to its own `launcher-result.json` in this task directory.
- `8072` is recorded as an event number only; it is not used as a port.

## Verification

- `node --check` passed for `launcher.cjs`, `local-marker-integration.cjs`, and `local-marker-integration.test.cjs`.
- `node scratch/G33-TASK04-OP-LOCAL-MARKER-01/local-marker-integration.test.cjs` passed: `PASS_OFFLINE`, 4 cases, 11 assertions. It exercises city routing, only-selected-marker click, duplicate-city refusal before click, and wrong-city panel rejection.
- No Chrome, WSL, Codex, POST, live test, or product write was used.

## Artifact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G33-TASK04-OP-LOCAL-MARKER-01/launcher.cjs` | 5877 | `87A12F5C324C15CF3CFF816BF2D729B2F26FD1C7F755F282DEABA0D65E6D7191` |
| `scratch/G33-TASK04-OP-LOCAL-MARKER-01/local-marker-integration.cjs` | 3097 | `CC67DD515D6887A5528CA3FAAD5F1D6607836D2F47A65C33BD3E2EF187A8ECCB` |
| `scratch/G33-TASK04-OP-LOCAL-MARKER-01/local-marker-integration.test.cjs` | 2615 | `F83084DCBA5E7202C7023C4FB43CF4DEF628FCC6C9A7BDA1FE56EC485237D1B0` |

## Limits

The DOM-to-observer adapter and panel identity check passed against offline fixtures. The real UI14 launcher was not executed, so marker availability, browser timing, city rendering, and click behavior on the host remain unverified. No host-runtime/P7 claim follows.
