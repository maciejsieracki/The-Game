# RESULT — C22/MIG15/TASK04/G31/OP/DOM-MARKER-OBSERVER/01

**Verdict:** PASS_OFFLINE for the isolated observer contract only.

**Basis:** Read `audit-civ6/AUTOBOT-CODEX.md` including C22-FILL15, and `MIGRATION-01.md`. Reviewed the archived G30-host-ui-14 probe and handoff read-only. This work does not replay G30, open Chrome, access LIVE, modify product code, or claim a product result.

**Implementation:** Before a click callback can run, the observer queries every `[data-sp-open]` in the supplied document and reports the total, marker IDs, inferred city bindings, and hidden state. It requires an explicit city selection and exactly one matching marker. Zero or multiple matches throw before click. City inference uses nearest `[data-city-name]` when available and otherwise reads the nearby `Produkcja: <city>` line used by the G30 probe.

**Offline result:** `node scratch/G31-TASK04-OP-DOM-MARKER-OBSERVER-01/test.cjs` returned:

```json
{"verdict":"PASS_OFFLINE","cases":3,"assertions":4,"hiddenCopyObservation":{"count":2,"cities":[{"id":"prod-empty-city0","city":"Ateny","hidden":false},{"id":"prod-empty-city0-copy","city":"Ateny","hidden":true}]},"twoCityObservation":{"count":2,"cities":[{"id":"prod-empty-city0","city":"Ateny"},{"id":"prod-empty-city1","city":"Sparta"}]},"hiddenCopyRefused":true,"separateCitiesRouted":true}
```

The hidden duplicate is included in the count and causes refusal with zero clicks. The two-city fixture routes the explicit Sparta selection to its own ID after reporting both cities. An unknown city also fails closed. These are fixture-level checks, not observations of a real host DOM.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `dom-marker-observer.cjs` | 2122 | `EC572280F0CABD892E1D1374D6683F8D85786A97D57FD51195547B67F90A14EB` |
| `test.cjs` | 2340 | `BC9E86AD296FC72177FCF2DABFEFE0E3894D102722A6FFC62D85B1B5CC7AEA31` |
| `README.md` | 1078 | `E69937C7E7F124C0E22F0B206A2BB59089F4AB24D567FE458D003D6FD5046536` |
