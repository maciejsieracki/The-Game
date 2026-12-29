# C22/MIG15/TASK04/G33/EVAL/LOCAL-MARKER/01 — RESULT

**Verdict: PASS_OFFLINE_WITH_NOTES**, scoped to the adapter and offline fixtures. No host/browser result is inferred. The requested hit-test property is not independently established by the fixtures.

## Inputs and byte verification

All four pinned OP artifacts matched their supplied lengths and SHA-256 values:

| Input | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G33-TASK04-OP-LOCAL-MARKER-01/launcher.cjs` | 5877 | `87a12f5c324c15cf3cff816bf2d729b2f26fd1c7f755f282deaba0d65e6d7191` |
| `scratch/G33-TASK04-OP-LOCAL-MARKER-01/local-marker-integration.cjs` | 3097 | `cc67dd515d6887a5528ca3faad5f1d6607836d2f47a65c33bd3e2ef187a8eccb` |
| `scratch/G33-TASK04-OP-LOCAL-MARKER-01/local-marker-integration.test.cjs` | 2615 | `f83084dcba5e7202c7023c4fb43cf4def628fcc6c9a7bda1fe56ec485237d1b0` |
| `scratch/G33-TASK04-OP-LOCAL-MARKER-01/RESULT.md` | 2098 | `b01a7bd1a0f768b0c19d411ebeea490c9c8cd470e14a27514e70970093fd0e0f` |

Additional inspected inputs:

| Input | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G31-TASK04-OP-DOM-MARKER-OBSERVER-01/dom-marker-observer.cjs` | 2122 | `ec572280f0cabd892e1d1374d6683f8d85786a97d57fd51195547b67f90a14eb` |
| UI14 host observation `scratch/G30-host-ui-14.json` | 16234 | `6449cec747520860632a5451d6f55c13e7df27f42825e5f3667c33f1fa6ba3c8` |
| UI14 build `scratch/host-task14-cfbe3ae0-02/index.html` | 21656369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |

## Independent checks

- `node --check` passed for all three OP JavaScript files.
- Re-ran `node scratch/G33-TASK04-OP-LOCAL-MARKER-01/local-marker-integration.test.cjs`: `PASS_OFFLINE`, 4 cases, 11 assertions.
- Observer routing: the fixture maps two visible city markers and verifies that the explicit `Sparta` request selects `prod-empty-city1`; only index 1's click callback runs.
- Duplicate marker: a visible and a hidden marker both map to `Sparta`; observer includes both in the match count and rejects the ambiguous request before the fixture records any click. This is fail-closed behavior.
- Wrong panel: `assertProductionPanelIdentity('Sparta', 'ATENY…')` throws; the matching `SPARTA` panel passes.
- UI14 correspondence: the pinned host observation records the actual UI14 path's unique `data-sp-open=prod-empty-city0`, parent/card text `Produkcja: Ateny`, and opened panel `ATENY`. This supports the adapter's expected DOM shape and city identity for that observed single-city state. It does not show two markers or a duplicate in UI14.

## Findings and limits

`8072` is only copied through as `EXPECTED_EVENT_ID` / `eventNumber`. It is not a port, selector, or marker ID and does not influence marker selection. The reviewed UI14 evidence uses `prod-empty-city0`; it does not establish any relationship between that DOM marker and `8072`. Treat `8072` as an external event/record label only, not as the observed DOM event ID.

The fixture's `click()` increments a counter after the adapter calls the fake locator. That proves callback/index routing and refusal cases, but not a browser's hit-testing or whether the real UI element receives a physical click. The launcher uses Playwright `locator.click()`, which would exercise browser actionability/hit-testing if run, but it was not run here. The offline fixtures also do not exercise asynchronous DOM replacement between inventory and click; the launcher checks the selected marker ID again, though it does not re-check city or visibility after the snapshot.

No Chrome, browser runtime, WSL, Codex, POST, or product write was used. No host runtime / P7 claim is made.

## Output pin

This report is the only file created for this evaluation. Its SHA-256 is recorded after write in the keyed result message.
