# G30 TASK04 public counter and quote probe

This isolated adapter defines the rendered public readback contract for the 12 and 42 city partial retry cases. It uses the same visible UI surface as the pinned TASK04 runner: row `[data-erp-queued]`, draft `[data-erp="qty"]`, and the visible `[data-erp-summary]` text containing the `Koszyk:` gold line. The one-unit remaining draft after partial acceptance makes the visible gold total the live per-unit retry quote.

`readPublicDOM(selectors)` is intended as a standalone Playwright `page.evaluate` callback. Its selector values are serialized as the argument; it reads `document` and has no captured outer variables. `assessCase` consumes only the returned rendered fields, checks counter transitions `11→12` and `41→42`, draft transitions `1→0`, takes the retry price from the visible quote itself, and requires the final quote to be zero. Missing/invalid counter or quote data throws `BLOCK`.

## Offline verification

```powershell
node --check scratch\G30-TASK04-OP-PUBLIC-PROBE\public-probe.cjs
node scratch\G30-TASK04-OP-PUBLIC-PROBE\public-probe.cjs
```

The self-test executes the serialized callback in an isolated VM document stub, verifies the no-closure callback shape, checks missing-counter and missing-quote BLOCK paths, and runs synthetic quote/counter records for N=12 and N=42. These tests are contract tests, not game observations.

## Runtime status

Runtime is `BLOCK`. The available diagnostic record says `window.__CFBE_OFFER_IDENTITY_OBSERVER__` is undefined; it does not report a live purchase counter. Although the pinned TASK04 source documents public DOM selectors for counters and quote text, no authorized host Chrome/CDP endpoint, host lock, or live prepared 12/42 partial-retry page was available to this probe. No browser was attached and no product navigation was attempted. The numeric 37 in the offline self-test is synthetic only; no actual quote, counter, purchase, or charge is claimed.

Only files in this new directory are written. Existing input files and the navigation attempt recorded as 7592 were not touched or replayed.
