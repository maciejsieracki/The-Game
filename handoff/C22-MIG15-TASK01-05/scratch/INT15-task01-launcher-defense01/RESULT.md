# C22/MIG15/TASK01-03/INT15/OP/UI-IDB-LAUNCHER/DEFENSE-01 RESULT/BLOCK

**Result:** BLOCK — the previous launcher remains prohibited. A separate v12-pinned defense copy now fails closed on the missing authentic supervised-slot receipt; no Chrome or game was launched.

## Basis

- Read `HOST-INBOX-29.md` v15 instruction to use the v12 pins and not run the old launcher. Current inbox SHA-256: `64AACFB639B58FEFBAC917E97F9993C1BDD766F840F01A50DCF47A39C2C7F4B2`.
- Read `C22-SCOPE-STOP15.md` (Chrome headless, muted, loopback and under flock).
- Verified EVAL result `scratch/INT15-eval-task01-launcher/RESULT.md` (3,670 bytes); its required SHA-256 is `1D09ED9CD60592CCDA8696A53245D2A2D87AF189AFB8D847A451B8EE2C5C40A3`. Finding: do not run the old launcher; it used visible unmuted Chrome and rejected the actual Windows `node.exe` host. No Chrome was run for this defense.

## New copy and v12 pins

New copy: `scratch/INT15-task01-launcher-defense01/`. Inputs copied from `scratch/host-int15-wiki-03/`; the `SHA256SUMS` sidecar is 323 bytes, SHA-256 `AB0CB1501E3A9C157A328A93A7E9F632F87F2309F78CE164F43AF3AA1E9D399A`.

- `index.html`: 21,656,445 bytes, `FFCEE3463A304F9797DE72C38057C1CD6FCFA28D4B65D1760E449B6237F1DF00`.
- `audio-pack-1.js`: 39,803,262 bytes, `98304F5A4289967484B478CEF405302961EEE11F6B97E46B7229E136D508991D`.
- `audio-pack-2.js`: 39,999,512 bytes, `9EEDDB614F7A4FF47D49C43A9369D1EAB551730AD31D530557C6DEEF959447E0`.
- `audio-pack-3.js`: 11,556,324 bytes, `68880C1DDF486519EAAD1F06583FD401191BCDEE7D3D7B35C4991059AE194ADB`.

## Defense controls

`launcher.cjs` validates the actual Windows `node.exe` path and exact `--host-run` arguments, requires a noninteractive process, rejects caller-supplied profiles, and refuses a slot receipt unless it is a private in-process receipt. None can currently be issued: there is no supported observation provider for a single slot created by a normal UI save in the empty profile. As a result, host preflight stops before loading Playwright, creating a profile, starting a server, launching Chrome, or navigating; supplied CLI, environment or JSON text cannot spoof supervision.

The future launch path is encoded with headless mode, `--mute-audio`, `chromiumSandbox: true`, removal of GPU-disabling/software-renderer defaults, a loopback-only server, a unique one-time profile and no interactive prompt. Before any future navigation it reads the actual browser command line with `Browser.getBrowserCommandLine` and actual GPU sandbox/renderer data with `SystemInfo.getInfo`, then rejects visible, unmuted, unsafe, or software-rendered Chrome. This code was not exercised against a real browser.

## Tests

`node --check` passed for both JS files. `node --test scratch/INT15-task01-launcher-defense01/launcher.test.cjs`: **11/11 offline tests passed**, covering v12 pins, same-size bad SHA, visible/unmuted/unsafe Chrome command-line refusals, launch policy, GPU proof refusal, foreign profile, interactive terminal, missing/caller-forged slot receipt, loopback restrictions, one-time profile allocation, and check ordering before navigation. These are unit/static checks only, not host or IDB evidence.

- Launcher: 11,184 bytes, SHA-256 `CB8EA3FC5CABB650EE4888814428C0DCAF402ACAA210468EC515C36BFBEA36CD`.
- Tests: 5,006 bytes, SHA-256 `1518CA02E4EFC2E9AD6D7DFCA8CE73AD7944D4D2D411D321EE6DDD139B16BFCD`.
- Output: `test-output.txt`, 982 bytes, SHA-256 `0BF1670B36CFBF15CDDD91F6D0D5E98AD2C4A3CB0D11868215378B0D97E0F327`.
- README: `README.md`, 2,634 bytes, SHA-256 `649CD4DF37803F75FAFF7DA4605C6447C08538B270E74465AE049E101A804FD6`.

## Host command and limits

The Windows node is intended to run only as a child of a WSL command holding `/workspace/scratch/c22-heavy.lock`; `README.md` contains the exact PowerShell handoff. No environment-variable assertion is used as lock proof, and the handoff was not run. No supervised slot receipt exists, no slot was guessed, and there is no real command-line/GPU readback, Chrome run, IDB read, UI save observation, session or turn. Runtime result path is therefore not created; offline artifacts are under `scratch/INT15-task01-launcher-defense01/`.
