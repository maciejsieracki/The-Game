# C22/MIG15/TASK02/G30/OP/HOST-DOM-INTEGRATION/DEFENSE-01

Independent copy for the host DOM defense after EVAL 7988. The original `G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs` and prior integration are read-only pinned inputs.

The host run invokes the original `readHostPublicSnapshot` and `validateHostPublicSnapshots` against isolated pages built with real HTML/CSS and Playwright layout. It adds wrong-city-before-click, wrong-owner, wrong-balance, stale readback, and stale selected-but-hidden tab cases to the prior public click, overlay, opacity-zero target/ancestor, and aria-hidden ancestor checks. Rejections are asserted through the original code or original validator, with no mocks, game navigation, acceptance, or product mutation. It uses actual `elementFromPoint` for layout cases.

## Commands

Offline pins and case-contract check (no Chrome connection):

```powershell
node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION-DEFENSE-01/defense.cjs --contract-check
```

Host integration only, on approved host with existing Chrome and shared flock:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
node scratch/G30-TASK02-OP-HOST-DOM-INTEGRATION-DEFENSE-01/defense.cjs --host-run
```

The script closes only its new fixture pages and the client-side CDP transport; it never sends a remote browser-close command. It does not launch Chrome. Fixture results are not game/P7 evidence.
