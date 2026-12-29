# C22/MIG15/TASK01-03/INT15/OP/UI-IDB-LAUNCHER/01 RESULT

**Result:** READY for the isolated offline launcher and foreign-profile refusal contract. Host runtime remains NOT RUN; there is no owner-observed save-slot ID in this scope and Chrome is host-only.

## Implementation

Created a separate copy at `scratch/INT15-task01-launcher/`:

- `launcher.cjs` pins the copied helper and four build inputs, serves only the exact pinned local build, launches visible Chrome only on the approved Linux/WSL host, and creates a new profile below a unique attempt directory. It rejects a supplied `CFBE_PROFILE_DIR`, any profile path outside the attempt, and any already-existing profile before the browser factory is called.
- It requires an explicitly supplied owner-observed slot ID. After the owner loads the real save through the visible normal UI, it calls the existing pinned helper's `readIndexedDbSave`, which first checks `indexedDB.databases()`, refuses a missing DB or creation race, then performs a `readonly` `kv.get`. It does not inject state or call a game save API.
- `README.md` contains the host command, required inputs, restrictions, and result path. Per-run metadata is written only under `scratch/INT15-task01-launcher/runs/<timestamp-random>/result.json`.

## Pins

- Copied `ui-prepare.cjs`: 23,311 bytes, SHA-256 `B5B6F9BF04BB487A3F9E36A6A0A3F361C3FF1E6B98810089472F7E17847ECF9A`.
- The four copied build assets matched all pinned sizes and hashes in the helper: `index.html` 21,656,369 bytes / `6D5853D1CA02C34CE524687D13D26909B6AAF8500458E10E8D58FC0186E76C26`; `audio-pack-1.js` 39,803,262 / `98304F5A4289967484B478CEF405302961EEE11F6B97E46B7229E136D508991D`; `audio-pack-2.js` 39,999,512 / `9EEDDB614F7A4FF47D49C43A9369D1EAB551730AD31D530557C6DEEF959447E0`; `audio-pack-3.js` 11,556,324 / `68880C1DDF486519EAAD1F06583FD401191BCDEE7D3D7B35C4991059AE194ADB`.
- Existing supported persistent-context API evidence is `scratch/INT15-task10/prepare.cjs` SHA-256 `39321538A548476F6FF78CB1735FF336FA71D9A95BCBB3BC5C882A5EA23C2997`; its host path uses Playwright `launchPersistentContext`. The local TASK01 package pin is `playwright-core` 1.56.1 (`scratch/MIG15-CFBE/TASK01/package.json`, SHA-256 `55AEBA1982831D11CC1192250D46E8DCC0BDE574B335B8A1BC88C611E6920191`). The launcher resolves the same approved-host module path, `scratch/gpu-check/node_modules/playwright-core`; that host-only dependency is absent from this Windows workspace, so the real launch was not attempted here.

## Verification

`node --check` passed for both new JS files. `node --test scratch/INT15-task01-launcher/launcher.test.cjs` passed 4/4: exact copied pins; foreign profile refused before factory call; existing profile refused and preserved; outside-attempt profile path refused. Captured test output is `test-output.txt`, 432 bytes, SHA-256 `F52CC3C0285E5EF3D6D031BCE7A509B85D238F3AC4A69A85707554BD8F8D8082`.

## Host command and limits

From `C22_ROOT` on the approved Linux/WSL Chrome host, holding the shared flock, use the actual slot ID observed by the owner:

```sh
flock -n /workspace/scratch/c22-heavy.lock env CFBE_HOST_FLOCK_HELD=1 /workspace/node-v24.22.3-linux-x64/bin/node scratch/INT15-task01-launcher/launcher.cjs --host-run --slot '<HOST-OBSERVED-SLOT-ID>'
```

This was not run. Required host inputs are the pinned copied assets, installed host Chrome, pinned Playwright module, interactive terminal, held flock, and an owner-supplied actual slot ID. No session/turn or slot was guessed. The offline test establishes launcher guard behavior only, not a real Chrome profile or IDB read. No game product, P8, Robocza, or shared source was changed; the only browser profile the launcher may create is its own new scratch profile.
