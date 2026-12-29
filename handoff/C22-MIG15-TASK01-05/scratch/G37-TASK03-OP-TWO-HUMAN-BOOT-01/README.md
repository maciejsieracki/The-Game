# C22/MIG15/TASK03/G37/OP/TWO-HUMAN-BOOT/01

Host-side public UI runner for the missing two-human setup stage. It connects only to an already-open host Chrome CDP endpoint. Through the public game UI it enters the new-game wizard, enables the second hot-seat player, selects a distinct second civilization, starts the game, observes the first seat and the ordinary seat handoff, observes the second seat, then opens the inter-human offer composer without filling or submitting an offer.

The runner stops with `BLOCK` or `REJECTED` when an expected public UI control, seat label, or handoff is absent or ambiguous. It never uses game internals, private profiles, direct game storage, injected DOM changes, Chrome launch arguments, or a start-game API. This task was checked offline only; it has no runtime PASS claim.

## Host command

Run only in the authorized host environment after the host has prepared the existing Chrome CDP endpoint and absolute Playwright module path. This command does not launch Chrome.

```powershell
$env:C22_PLAYWRIGHT_MODULE = '<absolute host-provided path to playwright-core>'
$env:C22_CDP_ENDPOINT = '<host-owned CDP endpoint>'
$env:C22_TWO_HUMAN_BOOT_OUTPUT = 'scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/host-result-<unique>.json'
node scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.cjs --host-run
```

Use a unique output path for each invocation; output is created exclusively. The host command was not run here.

## Offline negative checks

```powershell
node --test scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.test.cjs
node scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.cjs --offline-check
node scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.cjs --offline-check --invalid-ai
```

The negative AI case rejects an AI seat that aliases a configured human seat. Synthetic checks do not establish browser or product runtime behavior.
