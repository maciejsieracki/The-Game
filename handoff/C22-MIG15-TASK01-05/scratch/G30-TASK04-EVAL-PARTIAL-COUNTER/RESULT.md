# C22/MIG15/TASK04/G30/EVAL/PARTIAL-PURCHASE-COUNTER/01

- Evaluation time: 2026-12-28 18:45:30 UTC.
- Evaluated inputs: `scratch/G30-TASK04-OP-PARTIAL-COUNTER/` as read-only bytes; assignment identifies these as seq7610.
- Verdict: `BLOCK` for product behavior. `PASS` is limited to parsing and deterministic arithmetic output from the local oracle.

## Independent checks

- `node --check oracle.cjs`: PASS.
- `node oracle.cjs`: PASS for its synthetic math only: N=12 gives 11→12, retry debit 37, total 444; N=42 gives 41→42, retry debit 37, total 1554. It prints `PRODUCT_RUNTIME NOT_RUN`.
- Compared scenario and procedure: the requested first accepted counts (11 and 41), retry addition (1), expected final public counters (12 and 42), and live balance equations are internally consistent.
- Checked against existing `scratch/MIG15-CFBE/TASK04/runner.cjs`: its 12/42 cases are full purchases; its partial retry is a five-unit request in a three-city fixture, accepting three then retrying two. Therefore the specific partial retry at 12 and 42 is a genuine uncovered case in that runner.
- Negative double-charge coverage: NOT TESTED by this oracle. The oracle constructs balances from the expected debit and queue IDs from the expected accepted count, then asserts those constructed values. It cannot catch a product retry that double-charges or duplicates a queue item. There is also no second-submit/no-op negative case at 12 or 42.
- Runtime: BLOCK. No approved Chrome/CDP endpoint, host lock, or product session was supplied or used; rendered counter, live balances, queue identities, and retained/cleared draft were not observed.

## Byte pins

| Input | Bytes | SHA-256 |
|---|---:|---|
| `ORACLE-RESULT.txt` | 198 | `D2EEC9422CD148D3F1B5525631BBD7D3102FF47F987EEB9CF89221BA9F326127` |
| `oracle.cjs` | 1647 | `FD30C512BBB205860B8A614CC39E46CCFCC7E525BA2B5F265FD66A79615BAC51` |
| `README.md` | 1711 | `AB154A04D99887935D4CE6EEAAAB381B20F9FF0CD0F63D2CE4EF43E22C43DBDA` |
| `RESULT.md` | 1604 | `E7C24A70FDDCD0D02C575A928DF5FCF1454BFEFFFCC86CF51BC0AC4C807FAA59` |
| `scenario.json` | 2093 | `866184F48C6EFDD53802B0EBDE5D4E950AC9F10990188E8E95CEF5090100CBD8` |

Limitations: assignment provides the seq7610 label, but the inspected files do not themselves contain a sequence identifier or provenance manifest. This evaluation only establishes the contents and behavior of the above local files; it does not establish a game result.

## Keyed result

`C22/MIG15/TASK04/G30/EVAL/PARTIAL-PURCHASE-COUNTER/01 RESULT/BLOCK 2026-12-28 18:45:30 UTC; input SHA-256 listed above; checks: syntax PASS, synthetic oracle math PASS (12/42), baseline coverage gap confirmed, double-charge negative absent, product runtime BLOCK; limits: no Chrome/host/CDP/product observation, no sequence provenance in input bytes.`
