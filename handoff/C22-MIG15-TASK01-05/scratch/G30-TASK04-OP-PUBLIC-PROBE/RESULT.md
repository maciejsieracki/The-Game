# C22/MIG15/TASK04/G30/OP/PUBLIC-COUNTER-PROBE/01

- Result: `BLOCK` for live product observation; `PASS` for local adapter contract checks.
- UTC: 2026-12-28 18:49:34 UTC.
- Scope: standalone rendered-DOM callback and oracle contract for partial retry at N=12 and N=42.
- Public source: existing pinned TASK04 runner identifies the visible accepted counter as `[data-erp-queued]`, the visible quote as `[data-erp-summary]` / `Koszyk:`, and draft quantity as `[data-erp="qty"]`. The new callback returns these rendered values and `assessCase` derives retry unit gold from the visible one-unit quote.
- Offline tests: `node --check public-probe.cjs` PASS; `node public-probe.cjs` PASS for synthetic N=12 (11→12, quote 37) and N=42 (41→42, quote 37), missing counter → BLOCK, missing quote → BLOCK, and isolated callback serialization without captured outer variables.
- Runtime: BLOCK. No authorized host Chrome/CDP endpoint or prepared live 12/42 partial-retry page was supplied. Existing diagnostic reports the global identity observer undefined. No Chrome session was opened and no navigation was replayed.
- Limits: offline VM and synthetic records do not establish a rendered game counter, actual price, queue behavior, or purchase debit. The adapter callback is ready for a host-side `page.evaluate` invocation; live evidence remains absent.

## Artifact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `public-probe.cjs` | 6077 | `d4a9bd9406046b0095c4d04303c168175921e1bdbe1b4f699c62fcca93daef68` |
| `README.md` | 2124 | `0749dcf964ed6cdf148a357419bf56ce529358a1062f906cbad22ab4c3c0976d` |
| `RESULT.md` | see `SHA256SUMS` | see `SHA256SUMS` |

## Keyed result

`C22/MIG15/TASK04/G30/OP/PUBLIC-COUNTER-PROBE/01 RESULT/BLOCK 2026-12-28 18:49:34 UTC; public-probe.cjs 6077 B SHA-256 d4a9bd9406046b0095c4d04303c168175921e1bdbe1b4f699c62fcca93daef68; README.md 2124 B SHA-256 0749dcf964ed6cdf148a357419bf56ce529358a1062f906cbad22ab4c3c0976d; RESULT.md and all artifact pins in SHA256SUMS; tests: syntax PASS, N=12/42 offline contracts PASS, missing-counter BLOCK PASS, missing-quote BLOCK PASS, closure-free callback VM serialization PASS; runtime BLOCK; limits: no host Chrome/CDP/live prepared case, synthetic quote only, no product navigation.`
