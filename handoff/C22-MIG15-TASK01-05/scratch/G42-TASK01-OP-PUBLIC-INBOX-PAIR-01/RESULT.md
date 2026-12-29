# C22/MIG15/TASK01/G42/OP/PUBLIC-INBOX-PAIR/01

## Verdict

**BLOCK for actual inbox-to-negotiation identity and player-bound package action; offline contract PASS.** The observer is read-only. No approved-host run or product action was performed.

## Frozen input

| File | Bytes | SHA-256 | Basis |
|---|---:|---|---|
| `scratch/host-task14-cfbe3ae0-02/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` | Event 8907 frozen index |

No event 8906 artifact or event 8906 hash/report was used.

## Static trace

The frozen `$Tt(n)` inbox template emits `data-inbox-id` and `data-inbox-open` from `pendingInboxOffers` entry `n.id`. It renders that entry's visible `civName` and `detail`. The `qTt(n)` negotiation template emits `data-negot-id` from a `pendingNegotiations` entry `n.id` and renders negotiation-specific fields. `evt(n)` places both row types in the same visible column.

The `_Tt(n)` package bar derives only from `pendingNegotiations`. It exposes `accept-package` and `reject-package`; it carries no offer ID and does not reference `pendingInboxOffers`. The shared column does not establish that the inbox ID and negotiation ID refer to one offer. The public row markup also contains no explicit active-player key connecting either row to the active player. An active-player label alone is insufficient.

Accordingly, the observer records IDs, content, row direction/link attributes, inbox open-button IDs, visible player labels, and package bar actions/scope. It classifies ambiguous/missing identity evidence as BLOCK. It does not infer a pair from one row, co-location, text similarity, or IDs alone.

## Offline validation

- `node --check observer.cjs` — passed.
- `node --check runner.cjs` — passed.
- `node runner.cjs --contract-check` — `OFFLINE_CONTRACT_OK`.
- Five source-shaped cases passed expected BLOCK classifications: distinct IDs, equal IDs without player linkage, duplicate inbox ID, missing/ambiguous active player label, and same-ID faithful-template shape without an explicit player key. No `.sp-event`, click, dispatch, or handler was added.

The recorded output is `offline-check.json`. Hashes of implementation and check output:

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `observer.cjs` | 3,630 | `6658cd94fec910459d842871d4f5c7913e9015ef895a52018bd81337b4682503` |
| `runner.cjs` | 9,214 | `167d47368ea94d8448839b55bc06edd03ae6d69d3776bbedca673c920bd5f80c` |
| `offline-check.json` | 6,076 | `f193e669bde106a955c6e65df8027ad46c34de70d7a590083cdbf87fb459557f` |

## Host status and gate

Host runtime: **NOT RUN**. The host runner is documented in `README.md`; it attaches only to one already-open page selected by exact URL through the approved host wrapper, reads public DOM, and never navigates, clicks, dispatches, or writes state. It cannot attest the serving page's frozen-build provenance from DOM content alone.

Product verdict remains BLOCK. STOP and P8 HOLD remain unchanged.
