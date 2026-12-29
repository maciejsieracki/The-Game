# G31 host-only instruction

Offline preparation passed. The host must hold the shared C22 host flock and use only its own isolated Chrome profile. The agent/sandbox must not start Chrome.

1. In a separate PowerShell window on the host, start a fresh Chrome profile bound to loopback only:

```powershell
$profile = Join-Path $env:TEMP 'C22-G31-host-fixture-isolated-01'
Start-Process -FilePath 'chrome.exe' -ArgumentList @('--remote-debugging-address=127.0.0.1','--remote-debugging-port=9222',"--user-data-dir=$profile",'about:blank')
```

2. In the host's C22 checkout, while holding the host flock, run:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
node .\scratch\G31-TASK02-OP-FIXTURE-ISOLATED-01\defense.cjs --host-run
```

The host command only attaches to that host Chrome and creates isolated local fixture pages. It does not navigate to or modify the product page. It writes `scratch/G31-TASK02-OP-FIXTURE-ISOLATED-01/host-report.json`.

3. Then close that host Chrome and close the single report:

```powershell
node .\scratch\G31-TASK02-OP-FIXTURE-ISOLATED-01\runner.cjs --close
```

A successful close writes the combined result to `report.json`. If the host report is absent or not a PASS, closure is BLOCK.
