# C22/MIG15/TASK03/G34/OP/CITY-TO-SEATS/01

Status: BLOCK for the requested end-to-end offer refusal. The isolated browser runner is prepared; it was not run.

## Focused offline checks

- PASS: contract accepts two distinct seats and rejects one seat or duplicate player identity.
- PASS: production identity accepts a unique `data-sp-open` city marker and rejects duplicate city markers, a missing city, and a missing marker ID.
- PASS: post-production contract accepts a changed active player and rejects an unchanged active player or missing production city.
- PASS: `node --check` on the launcher and both contract files.
- BLOCK: `require.resolve('../../../gpu-check/node_modules/playwright-core')` from this target directory returned `MODULE_NOT_FOUND`.
- NOT RUN: Chrome/host execution, per instruction.

## Host command (prepared, not run)

```sh
flock -n /tmp/c22-mig15-task03-g34-city-to-seats.lock node scratch/G34-TASK03-OP-CITY-TO-SEATS-01/launcher.cjs scratch/G34-TASK03-OP-CITY-TO-SEATS-01/host-result-01.json
```

The runner requests headless Chrome with `--mute-audio` and `chromiumSandbox: true`, serves only the pinned build over `127.0.0.1`, and aborts all non-loopback page requests. The output path is separate and uses exclusive creation.

## Limits

The runner composes the two-seat creator, city founding, `data-sp-open` observation, city panel cross-check, and first production action from the supplied inputs. It records the post-production turn indicator. It does not manufacture or reject an offer: the deterministic first-turn fixture has no offer. Therefore the #43 refusal-of-offer behavior, actual active-seat transition, and host UI result remain unverified. Host execution also requires a resolvable Playwright installation at the specified path.
