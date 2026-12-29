# G31 fixture defense host handoff

Keep host execution blocked until the host follows this exact procedure. This directory is a separate byte set from the initial G31 handoff. The agent/sandbox does not start Chrome.

## Host Chrome setup

In a host PowerShell window, use only a newly created temporary profile. Stop if the directory already exists. This starts the host's own Chrome on loopback with one blank page:

```powershell
$profile = Join-Path $env:TEMP 'C22-G31-host-fixture-isolated-defense-01'
if (Test-Path -LiteralPath $profile) { throw "Refusing reused Chrome profile: $profile" }
New-Item -ItemType Directory -Path $profile | Out-Null
$chromeCandidates = @(
  (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
  (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
  (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
)
$chrome = $chromeCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $chrome) { throw 'Installed host Chrome was not found' }
Start-Process -FilePath $chrome -ArgumentList @('--remote-debugging-address=127.0.0.1','--remote-debugging-port=9222','--enable-automation',"--user-data-dir=$profile",'--no-first-run','--no-default-browser-check','about:blank')
```

## Locked host run

From the workspace root, use the Windows Node installation already present on this host. WSL's `flock -n` acquires `/workspace/scratch/c22-heavy.lock` before it starts PowerShell and keeps it held until Node exits. If acquisition fails, no host runner starts.

```powershell
wsl.exe -d Ubuntu --exec flock -n /workspace/scratch/c22-heavy.lock powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "Set-Location -LiteralPath 'C:\Users\Maciej Sieracki\C22-Recovery\migration-C22'; `$env:C22_HOST_FLOCK_HELD='1'; `$env:C22_HOST_FLOCK_ATTESTATION='wsl-flock:/workspace/scratch/c22-heavy.lock'; `$env:C22_CDP_ENDPOINT='http://127.0.0.1:9222'; `$env:C22_EXPECTED_PROFILE_DIR=(Join-Path `$env:TEMP 'C22-G31-host-fixture-isolated-defense-01'); & 'C:\Users\Maciej Sieracki\AppData\Local\hermes\tools\node-26.15.1-win32-x64\node.exe' '.\scratch\G31-TASK02-OP-FIXTURE-ISOLATED-DEFENSE-01\defense.cjs' --host-run; exit `$LASTEXITCODE"
```

The runner attaches only to that loopback Chrome. Before creating local fixture pages it checks the observed Chrome command line, exact fresh profile, one context, and one untouched `about:blank` page. It rejects every other starting page/context. It then uses only isolated fixture pages and closes only pages it created. It does not navigate a product page. It writes `host-report.json` even on a BLOCK.

After the run, close the host Chrome yourself. Then close the report:

```powershell
node .\scratch\G31-TASK02-OP-FIXTURE-ISOLATED-DEFENSE-01\runner.cjs --close
```

Closure checks exact immutable input pins, all ten expected case names and statuses, timestamps, product/page invariants, the WSL flock marker, CDP loopback endpoint, observed profile command line, and the initial blank-page audit. Missing or partial host evidence remains BLOCK.
