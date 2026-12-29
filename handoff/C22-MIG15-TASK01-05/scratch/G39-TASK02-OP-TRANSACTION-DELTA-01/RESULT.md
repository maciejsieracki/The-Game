# C22/MIG15/TASK02/G39/OP/TRANSACTION-DELTA/01 — RESULT

## Scope and verdict

**OFFLINE IMPLEMENTATION AND SYNTHETIC REGRESSION PASS; LIVE/PRODUCT QUALIFICATION BLOCK.** This is an independent OP WIP replacement for G38 seq 8386–8387, based on the findings and regression evidence at SQLite seq 8417–8419. It does not amend the earlier G39 EVAL BLOCK. No game source, G38 artifact, prior G39 evidence, browser, WSL, game runtime, LIVE session, or Codex-in-sandbox operation was used.

The module requires a nonempty explicit recipient identity and distinct player identity; exact offer ID and incoming/party binding; structured direction and deal terms; positive integer gold amount; unique city ID plus city name; complete trade resource/quantity/schedule; and rejects duplicate terms and multiple gold clauses as ambiguous. Acceptance evidence requires validated pre-state, exact expected post-state changes for gold/city/trade, and a third identical state read. An offer row disappearing without a verified transaction delta returns BLOCK.

## Verification

Ran from the repository root:

- `node --check scratch/G39-TASK02-OP-TRANSACTION-DELTA-01/transaction-delta.cjs` — exit 0.
- `node scratch/G39-TASK02-OP-TRANSACTION-DELTA-01/transaction-delta-test.cjs` — `TRANSACTION_DELTA_REGRESSION_OK`.

The synthetic cases cover a valid structured transaction, missing/wrong recipient, direction mismatch, duplicate gold and terms, missing city identity, malformed/ambiguous trade, unchanged state, partial gold/city/trade effects, missing structured DOM evidence, and row disappearance with unchanged state.

## Product limitation

The pinned build used for G38's original test is 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`. Direct byte search confirms it has none of the structured row attributes this replacement requires (`data-negot-direction`, `data-player-id`, `data-player-label`, `data-recipient-id`, `data-recipient-label`, `data-deal-terms`). The visible HTML has deal display labels, but those do not supply a complete structured payload or a public before/after gold/city/trade ledger. The adapter therefore blocks before clicking against this build. No real DOM transaction, actual settlement, or live integration is qualified.

## Artifact pins

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `transaction-delta.cjs` | 9,693 | `384c92812041fe72283c66133766a07627881d7c9a24f61edbf874ea6639f6e7` |
| `transaction-delta-test.cjs` | 4,275 | `9784d7818c52f978bf6819fc4cc234d5c4feafee5c1f6cb1b5490d15245700f8` |
| `HOST.md` | 2,555 | `a8168700b46035b574083c684b55ec28a1aca418b140cf1aac86f4478cdfeabd` |

`RESULT.md` is pinned in the keyed RESULT message after final file writes. These are new files only under `scratch/G39-TASK02-OP-TRANSACTION-DELTA-01`.


