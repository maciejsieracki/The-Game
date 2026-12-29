# INT15 UI/IDB launcher defense 01

This is a new fail-closed copy using the v12 four-file build from `scratch/host-int15-wiki-03`. The previous `scratch/INT15-task01-launcher/launcher.cjs` was evaluated as HOST BLOCK and must not be run.

## Offline checks

```powershell
node --check scratch/INT15-task01-launcher-defense01/launcher.cjs
node --check scratch/INT15-task01-launcher-defense01/launcher.test.cjs
node --test scratch/INT15-task01-launcher-defense01/launcher.test.cjs
```

The tests check the copied v12 pins and reject a same-size wrong hash, visible Chrome arguments, missing mute, unsafe GPU/sandbox arguments, missing GPU sandbox evidence, foreign profiles, interactive input, absent or caller-forged supervised-slot receipts, and non-loopback routes. The tests do not launch Chrome and do not manufacture a positive runtime observation.

## Host command handoff

The only permitted host wrapper is Windows `node.exe` under the WSL flock. The script validates the actual Windows node path and exact `--host-run` argument vector; it does not treat an environment variable as proof of the lock. Example from the C22 root:

```powershell
wsl.exe -d Ubuntu --exec flock -n /workspace/scratch/c22-heavy.lock powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "& 'C:\Users\Maciej Sieracki\AppData\Local\hermes\tools\node-26.15.1-win32-x64\node.exe' 'C:\Users\Maciej Sieracki\C22-Recovery\migration-C22\scratch\INT15-task01-launcher-defense01\launcher.cjs' --host-run; exit `$LASTEXITCODE"
```

Do not run it yet. There is no authentic supervised slot receipt provider: the module accepts no slot ID from a command line, environment, or JSON file, and `hostPreflight()` blocks before requiring Playwright, creating a profile, serving assets, launching Chrome, or navigating. A future supported observation must mint the private in-process receipt after seeing exactly one new slot from a normal UI save in the empty one-time profile. No such observation/API is present in this scope.

If that gate is later qualified, the launch configuration is headless, audio-muted, Chrome sandbox enabled, and default GPU-disabling/software-renderer flags removed. The launcher obtains the actual Chrome command line through `Browser.getBrowserCommandLine` and GPU sandbox/renderer details through `SystemInfo.getInfo` before installing the loopback route or navigating. A missing actual flag or GPU proof is BLOCK. Profiles are unique under per-attempt scratch paths; any caller-supplied profile path is rejected. There is no interactive prompt or terminal input.

No Chrome or product was run in this scope.
