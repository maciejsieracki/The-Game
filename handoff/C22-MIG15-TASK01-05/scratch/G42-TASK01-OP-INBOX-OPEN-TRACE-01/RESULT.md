# C22/MIG15/TASK01/G42/OP/INBOX-OPEN-TRACE/01

## Verdict

**BLOCK for real-page before/after observation and any inbox-to-package-bar binding claim. Offline source trace PASS; runtime NOT RUN.** The source path shows that opening a pending inbox item opens a decision dialog and registers later accept/reject callbacks. It does not directly resolve the item or create a `pendingNegotiations` entry.

## Exact input pins

| Input | Bytes | SHA-256 | Meaning |
|---|---:|---|---|
| `scratch/host-task14-cfbe3ae0-02/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` | Frozen event 8907 index |
| `scratch/G42-TASK01-OP-PUBLIC-INBOX-PAIR-01/RESULT.md` | 2,982 | `abe56174bfe455515eda7edb28b32a0451d25bf4997274d8a2acbd15b183d924` | Completed prior public-inbox-pair finding |

No event 8906 artifact, hash, or report was used.

## Handler and identity trace

- `$Tt` emits the row `data-inbox-id` and its `data-inbox-open` button from the inbox item’s same `n.id`.
- The DOM handler reads that button ID and calls `sa.onOpenPendingInbox(id)`. The audience callback binds to `MV(id)`.
- The inbox view is built from `yo` entries for the viewed opponent `d`; it filters for `diplo-truce-end-` IDs and valid offers. It includes an item only when truce metadata’s `inboxId` equals the queue ID, `fromOwnerId` equals the queue owner, and `toOwnerId` equals `oe()` (the active player). The item keeps that inbox ID, sender name, and reason/command detail.
- `MV(id)` looks up the same ID in `yo`, checks offer visibility and, for the truce-end case, checks `_Y(y).inboxId === id`. It stores selected inbox state and opens a modal containing the row ID/sender/title/detail. Accept and reject are passed as separate callbacks to `JDn`; they are not invoked by the open handler itself.
- Negotiations are separately built by `gQt(d, He)` from `XDn(d)`, validated against the current pair, and assigned direction from `awaitingOwnerId`. The rendered negotiation gets `x.id`. `MV` does not call `gQt`, insert a negotiation, or join an inbox ID to a negotiation ID. The package bar remains based on `pendingNegotiations` and has no inbox offer ID.

So the source confirms an active-player recipient binding for the special truce inbox item and a separate negotiation path. It does not supply an inbox-to-negotiation or inbox-to-package-bar link.

## Validation and artifact pins

- `node --check runner.cjs` — passed.
- `node runner.cjs --contract-check` — `OFFLINE_TRACE_OK`.
- Five source substitutions passed: original source, broken callback, broken active-recipient filter, broken inbox metadata ID join, and a direct resolver call inserted into the open path. Four negative variants correctly failed the source contract.
- No browser/page/host action occurred; no DOM attributes were synthesized.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `runner.cjs` | 7,260 | `165a00ca897a474c43af057b206b855784d85cf65fc61cffd373d4421d3fb265` |
| `offline-check.json` | 6,730 | `4fdb1a8cb36b601d567b1202e73a8b9531cdf9c529fe7c79690bd28eac3ad157` |
| `README.md` | 3,362 | `d76c76592fbe29a147edca2e5edb3163f35b29d4744d25a3749d41b10d2017b8` |

## Runtime observation limit

Because this child is read-only/offline, no existing page was inspected and no item was opened. The requested visible before/after record for exactly one real item is therefore missing. Static source indicates opening alone presents a decision modal; it does not demonstrate actual rendered state before/after on the pinned build.

STOP and P8 HOLD remain unchanged.
