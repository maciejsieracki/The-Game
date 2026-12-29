# C22/MIG15/TASK01/G42/OP/RENDERED-BAR-HOST/01

This is a host-only Playwright test for a local rendered fixture. The fixture contains the package-wide bar and incoming offer row classes/attributes found in the pinned frozen `cfbe3ae0` index. It runs the pinned action-bound helper through real Playwright `page.evaluate` in a new blank tab. The only click listeners append `accept-package` or `reject-package` to an in-page fixture array; no game API, URL, product tab, or send action is used.

The runner does not launch Chrome. `--host-run` attaches to the approved existing host Chrome over loopback CDP, creates temporary blank tabs, populates only local fixture HTML, and disconnects. The approved host must run headless, keep the Chrome sandbox enabled, and mute audio. The code checks the host-provided `CFBE_HOST_HEADLESS=1`, `CFBE_HOST_SANDBOX=1`, and `CFBE_HOST_MUTE=1` declarations before attaching; the host launcher remains responsible for those actual Chrome process flags.

## Offline check

From the migration root:

```powershell
node --check scratch\G42-TASK01-OP-RENDERED-BAR-HOST-01\runner.cjs
node scratch\G42-TASK01-OP-RENDERED-BAR-HOST-01\runner.cjs --contract-check
```

The contract check verifies the frozen index and copied helper pins, relevant source markers for the real `_Tt` package actionbar and `qTt` incoming offer row, and `playwright-core` 1.56.1. It does not open a browser or claim product behavior.

## Approved host invocation

Use the approved host only, with the existing Chrome already started headless with its sandbox enabled and audio muted. Keep the shared lock held for the complete invocation. Set `CFBE_CDP_ENDPOINT` to the approved loopback CDP endpoint. Example for the existing Windows/WSL host setup:

```powershell
wsl.exe -d Ubuntu --exec flock -n /workspace/scratch/c22-heavy.lock powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "Set-Location -LiteralPath 'C:\Users\Maciej Sieracki\C22-Recovery\migration-C22'; `$env:CFBE_HOST_FLOCK_HELD='1'; `$env:CFBE_HOST_HEADLESS='1'; `$env:CFBE_HOST_SANDBOX='1'; `$env:CFBE_HOST_MUTE='1'; `$env:CFBE_CDP_ENDPOINT='http://127.0.0.1:9222'; & node '.\scratch\G42-TASK01-OP-RENDERED-BAR-HOST-01\runner.cjs' --host-run; exit `$LASTEXITCODE"
```

The child runner never calls `chromium.launch`, never navigates to the game, and only uses CDP to create local fixture tabs. A missing lock declaration, host flag declaration, loopback endpoint, dependency, or artifact pin produces `BLOCK`. Output is written to a new `runs/<UTC>-<nonce>/result.json` directory under this task.

## Cases

The positive cases invoke the actual Playwright `page.evaluate` path for both accept and reject. Each must return `CLICKED` and append exactly one matching fixture event.

The negative cases substitute the rendered player, substitute the paired diplomacy offer ID, pass a reject selector for a bound accept intent, or add a second incoming offer row. Each must return `BLOCK` and leave the safe event counter empty.

Any `HOST_FIXTURE_OK` result means only that this rendered fixture test ran successfully. `productClaim` is always false; it is not a game or product PASS.

## Pins and result

| Artifact | Bytes | SHA-256 | Source / meaning |
|---|---:|---|---|
| `scratch/host-task14-cfbe3ae0-02/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` | Frozen build input |
| `runner.cjs` | 12,034 | `2496ea41c2f2233920be76685a9023aee09ab80697b147070a808bc2531ba986` | Host fixture runner |
| `package-action-bound-click.cjs` | 6,962 | `9a842464142c958035554cddc7ec4c30acc7848f801a878c07f5ba09aca4547b` | SQLite event 8749 artifact, copied byte-for-byte |
| `baseline-source.cjs` | 8,118 | `39be266affbe275350f1a42d5c1933c194a68241dd3a0309794cf36aa50df844` | Pinned dependency required by event 8749 helper |
| `scratch/G30-host-pw1561/node_modules/playwright-core/package.json` | 1,454 | `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27` | Playwright dependency package; version 1.56.1 |

Offline status: `OFFLINE_CONTRACT_OK`; `node --check runner.cjs` and `--contract-check` completed. Host runtime status: **NOT RUN** in this child environment. No Chrome/WSL host was used and no product result is claimed.
