# TASK02 public DOM wiring defense 02

This copy wires the exact selector configuration and `readUniqueVisible` implementation from seq7660 to the `validateTransaction` implementation from seq7680. It loads the two existing source files in isolated VM contexts and exposes only their functions for the test call. It does not modify either input. It does not repeat the separate setup/configuration task.

## Call path checked

`readPublicSnapshot(page, expectedCity)` reads the city name, owner badge, and balance value using the selectors from `selectors.json` and the input's `readUniqueVisible`. For compact balance text, it follows the configured value span to the public chip's accessible label/title and passes the public `Dokładnie:` amount when present. `validateFromPublicReads()` builds the before/accept/readback snapshots through that read function and calls the exact `validateTransaction` function loaded from 7680.

## Tests

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-02/probe.cjs` — PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-02/probe.cjs --self-test` — PASS on a synthetic DOM call path. The success case reads balances `100 → 80 → 80` and owner `AI → Gracz → Gracz`; the validator accepts the expected `-20` delta and stable readback.
- The same configured owner selector with two visible `.mbadge` rows is BLOCKed by the imported `readUniqueVisible` before validation.
- An unchanged `100 → 100` paid-offer balance is rejected by the imported validator as a zero delta instead of expected `-20`.
- Input bytes and SHA-256 are checked against the assignments for config 7660 and validator 7680 on every self-test.

## Limits

The fixture DOM is synthetic. These checks exercise the actual configured selector function and validator function in one call path, but do not prove that the configured owner selector is unique in a rendered game panel or that live HUD labels are available on a host. No Chrome or product runtime was used. The existing public city panel may still expose only generic `Gracz` / `AI` ownership labels.
