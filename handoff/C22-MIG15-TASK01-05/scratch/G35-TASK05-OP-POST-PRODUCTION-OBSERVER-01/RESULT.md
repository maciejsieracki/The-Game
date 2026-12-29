# C22/MIG15/TASK05/G35/OP/POST-PRODUCTION-OBSERVER/01

**Offline result: PASS. Host run: NOT RUN.** This is a new independent observer in its assigned isolated directory. No product files or earlier reports were changed.

## Scope and behavior

The observer reads visible public DOM data from the already-open host game tab: visible city headings, recruitment queue rows, and selected general controls. It binds the unique head-of-queue row, city, and selected leader before production. It waits for that marked row to disappear, then requires the pre-production city and leader and the exact remaining queue tail after production and after page reload. A changed selected leader and a lost queued follow-on item are rejected by offline negative cases.

This does not establish that production completed in the game. The completion signal is only the public row disappearing. A real host run is still needed to determine whether the authorized G35 v80 UI exposes this transition and whether the fixture can reach it. No Chrome, WSL, product runtime, private application state, or P7/P8 gate was used here.

## Offline checks

Commands run from the repository root:

```text
node --check scratch/G35-TASK05-OP-POST-PRODUCTION-OBSERVER-01/post-production-observer.cjs
node scratch/G35-TASK05-OP-POST-PRODUCTION-OBSERVER-01/post-production-observer.cjs --offline-test
```

Both completed successfully. The offline result reports `OFFLINE_PASS` for a valid synthetic trace, changed leader rejection, and lost queue intent rejection. Browser use is false.

## Host command

Run only on the authorized host, with its approved G35 v80 Chrome already open to the game and its absolute Playwright module path supplied. Replace the three example values with the approved host values for this run:

```powershell
$env:C22_PLAYWRIGHT_MODULE = 'C:\absolute\host\path\node_modules\playwright-core\index.js'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_EXPECTED_CITY = 'City A'
$env:C22_EXPECTED_PRODUCTION_ROW = 'Swordsman'
node scratch/G35-TASK05-OP-POST-PRODUCTION-OBSERVER-01/post-production-observer.cjs --host-run
```

The observer attaches to an existing `/gra/` tab and writes `host-result.json` with exclusive-create semantics inside this task directory. It does not launch Chrome or perform in-game actions. A missing public production transition, changed city/leader, or changed remaining queue causes a non-PASS result.

## Artifact pin

| File | Bytes | SHA-256 |
|---|---:|---|
| `post-production-observer.cjs` | 10,078 | `190CEB297B0F703F35C044CE4FB1839FD665FFC18709EF1ADB769D912EB3BBDA` |

