# Result — C22/MIG15/TASK04/G30/OP/PARTIAL-PURCHASE-COUNTER/01

- Result: `BLOCK` for product/runtime; `ORACLE_ONLY PASS` for local expected-arithmetic checks.
- UTC: 2026-12-28 18:42:09 UTC.
- Scope: isolated 12-city and 42-city partial purchase/retry probe definition. Expected counters are 11→12 and 41→42. Retry must charge exactly one remaining unit; total first-plus-retry gold debit must equal `N × live unit quote`, and previously purchased queue entries must remain unique.
- Baseline gap: existing `scratch/MIG15-CFBE/TASK04/runner.cjs` uses full-purchase cases for 12/42 and a three-city partial retry case. It does not execute this specific partial-retry/counter scenario at 12 or 42 cities.
- Offline checks: `node --check oracle.cjs` passed. `node oracle.cjs` printed `ORACLE_ONLY PASS N=12 counter=11->12 retryDebit=37 total=444`, `ORACLE_ONLY PASS N=42 counter=41->42 retryDebit=37 total=1554`, and `PRODUCT_RUNTIME NOT_RUN`.
- What is proven: the local arithmetic oracle checks the expected counter/charge/unique-queue relationships for synthetic unit price 37. It does not call game code, observe a rendered counter, or validate a purchase.
- Runtime restrictions: no Chrome/CDP session or live game runtime was used; no product navigation was replayed. Runtime evidence is absent, so the public counter and actual charge behavior remain unverified. A future host run needs the approved frozen-build pins, host lock, host CDP endpoint, rendered counter, exact balance readback, and queue identity observer.
- Session/turn IDs: UNKNOWN; no browser or host session was opened.
