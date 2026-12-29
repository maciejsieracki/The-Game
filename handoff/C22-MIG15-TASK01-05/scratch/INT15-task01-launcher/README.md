# INT15 UI/IDB launcher

This copy prepares a host-only read path against a byte-pinned local build. It does not modify the game files, use a caller-supplied profile, inject observer state, create a fixture, or write a save. It launches visible Chrome only from the approved Linux/WSL host, in a newly created profile below this run's scratch directory. The pinned UI helper checks that the save database already exists and performs a `readonly` object-store `get` only.

## Offline checks

```powershell
node --check scratch/INT15-task01-launcher/launcher.cjs
node --check scratch/INT15-task01-launcher/launcher.test.cjs
node --test scratch/INT15-task01-launcher/launcher.test.cjs
```

The tests verify copied asset/helper pins, refusal of an explicitly supplied foreign profile before the browser factory is called, refusal of an existing profile without deleting its contents, and refusal of a profile path outside a fresh attempt. These are offline checks; no Chrome was started.

## Host command

Run only on the approved Linux/WSL Chrome host while holding the shared flock. From `C22_ROOT`, provide a save slot ID that the owner observed; the command does not guess it:

```sh
flock -n /workspace/scratch/c22-heavy.lock env CFBE_HOST_FLOCK_HELD=1 /workspace/node-v24.22.3-linux-x64/bin/node scratch/INT15-task01-launcher/launcher.cjs --host-run --slot '<OWNER-OBSERVED-SLOT-ID>'
```

The launcher requires `playwright-core` 1.56.1 at `scratch/gpu-check/node_modules/playwright-core`, an installed Chrome on that approved host, and an interactive terminal. It serves only the four copied pinned assets on a loopback ephemeral port, blocks other page requests, opens the visible local build in a newly allocated Chrome profile, and waits while the owner loads the real save through the normal game UI. It then uses the copied `ui-prepare.cjs` read-only IndexedDB helper for the supplied slot ID. `CFBE_PROFILE_DIR` being set is a BLOCK; the launcher never adopts it. Any missing database/slot, changed page origin, or pin mismatch is a BLOCK.

Per-run metadata is written to `scratch/INT15-task01-launcher/runs/<timestamp-random>/result.json`. The launcher records only slot ID, byte count and SHA-256 for the read save, not the save contents. No host runtime was run in this task.
