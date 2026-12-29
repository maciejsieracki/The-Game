# G41 TASK02 independent settlement bridge EVAL

## Verdict

**BLOCK for settlement qualification.** The frozen public templates render useful offer context, including deal details in the diplomacy row, but they do not expose a structured settlement record or a public before/after state reader. The G40 bridge reports `BLOCK` for gold, city cession, and trade; it makes zero clicks. Its wrong-recipient case also blocks, but the bridge does not itself compare recipient identity.

## Available observations and limits

- The public inbox and diplomacy rows expose an offer ID. The diplomacy row marks the linked side as `they`, displays a counterparty name and rendered deal details. The emitted row has no stable player or recipient ID attributes and no `data-deal-terms` contract.
- Gold, city, and resource-trade terms can be rendered as visible text in the diplomacy offer row. That is offer content, not evidence that the transaction settled.
- The generic pending-decision modal displays title and detail plus an accept button. It has no visible offer-ID binding. The G40 bridge therefore cannot bind this accept control to the expected offer and does not click it.
- The city panel and treasury display text/numbers; these observations do not bind both parties to stable identities or prove ownership/balance deltas. The trade basket shows editable draft items, not a settled ledger.
- An unchanged state is rejected by the source transaction-delta validator because it does not match the requested transfer. The bridge has no public state reader to obtain this before/after comparison itself.
- With a deliberately wrong expected recipient ID, the bridge still returns `BLOCK` because transfer proof is missing; the bridge does not identify that recipient mismatch. The public row may display a name, but it does not expose a stable recipient ID for this comparison.

The EVAL uses static checks against the frozen compiled template and offline DOM-shaped fixtures. It does not establish a live DOM, game accounting, host integration, actual recipient routing, or settlement behavior.

## Test

Command: `node scratch\G41-TASK02-EVAL-SETTLEMENT-BRIDGE-CHECK-01\eval.cjs`

Output: `G41_SETTLEMENT_BRIDGE_EVAL_OK`; gold, cession, trade, unchanged state, and wrong-recipient assertions passed. The script checks the frozen build hash and actual emitted template markers, calls the pinned bridge in local fixtures, and confirms zero clicks.

## Input pins

All listed input artifact bytes match their SQLite event pins. Source context `8459` and duplicate source input `8520` are the same transaction-delta file.

| Event | Artifact | Bytes | SHA-256 |
|---:|---|---:|---|
| 8459 | `scratch/G39-TASK02-OP-TRANSACTION-DELTA-01/transaction-delta.cjs` | 9693 | `384C92812041FE72283C66133766A07627881D7C9A24F61EDBF874EA6639F6E7` |
| 8518 | `scratch/G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01/visible-settlement-bridge.cjs` | 6041 | `32CD933E302063DE4EF591EEB20B411EA4A2B6333195DC20FED747CABAA13E8E` |
| 8519 | `scratch/G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01/offline-test.cjs` | 5554 | `A35592545861468F92C7EC54BDD543E333BF85DDA6A10AE62ED57243858DCD96` |
| 8520 | `scratch/G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01/transaction-delta.cjs` | 9693 | `384C92812041FE72283C66133766A07627881D7C9A24F61EDBF874EA6639F6E7` |
| 8521 | `scratch/G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01/HOST-INSTRUCTIONS.md` | 1489 | `22FD0DD0244E0E02A33DD24240643CF00A19C678E973AC29BC6326AE619EFA9F` |
| 8522 | `scratch/G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01/RESULT.md` | 2299 | `C0ECA0135E0F1EB1A58C56EB5A50D7870B95E2BB39F73C9F87F48C031F3AC655` |
| 8523 | `scratch/G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01/SHA256SUMS.txt` | 661 | `660A176981082FD7F0E64833EE3C20B819B90080B1CB4688810C118F1AB08F7F` |
| — | Frozen compiled template `scratch/host-task14-cfbe3ae0-02/index.html` | 21656369 | `6D5853D1CA02C34CE524687D13D26909B6AAF8500458E10E8D58FC0186E76C26` |

## EVAL artifacts

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G41-TASK02-EVAL-SETTLEMENT-BRIDGE-CHECK-01/eval.cjs` | 6917 | `49E92DBC7D75CCBBF3394687E8247F3CF7E42C4AD6E3B1BB27A98094FF430E25` |
| `scratch/G41-TASK02-EVAL-SETTLEMENT-BRIDGE-CHECK-01/RESULT.md` | pending final hash | pending final hash |
