# C22/MIG15/TASK01/G30/OP/PUBLIC-OFFER-DOM-PROBE/DEFENSE-01

This is an isolated defense copy. Inputs under `G30-TASK01-OP-PUBLIC-DOM-02` were not overwritten.

## Changes

- Reject duplicate event IDs as well as duplicate offer IDs.
- Reject empty offer and event IDs.
- Verify a visible old action button cannot substitute when the event row is missing.
- Move the actual callbacks passed to Playwright `evaluateAll` into named, closure-free functions. Offline tests serialize those exact callbacks through a separate VM context.
- Verify row identity comes from the `data-id` attribute, not visible title text.

## Offline commands

```powershell
node --check .\scratch\G30-TASK01-OP-DOM-DEFENSE-01\probe.cjs
node --check .\scratch\G30-TASK01-OP-DOM-DEFENSE-01\test.cjs
node --test .\scratch\G30-TASK01-OP-DOM-DEFENSE-01\test.cjs
node .\scratch\G30-TASK01-OP-DOM-DEFENSE-01\probe.cjs --contract-check
```

The contract check verifies the four pinned v37 build files. The tests use isolated local fixtures and never open Chrome or mutate product data.

## Runtime boundary

The inherited `--host-run` path remains read-only and attaches only to an existing approved host Chrome CDP endpoint. No runtime was performed for this defense. A runtime PASS requires a real visible disposable offer fixture; no runtime behavior is inferred from these local checks.
