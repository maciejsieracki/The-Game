# TASK01 inbox-open source trace

Key: `C22/MIG15/TASK01/G42/OP/INBOX-OPEN-TRACE/01`.

This child performs static tracing against the frozen `index.html` from event 8907 and the completed `PUBLIC-INBOX-PAIR` report. It does not open Chrome, access a game page, synthesize DOM attributes, click controls, dispatch events, or mutate product/game state.

## Offline validation

From the migration root:

```powershell
node --check scratch\G42-TASK01-OP-INBOX-OPEN-TRACE-01\runner.cjs
node scratch\G42-TASK01-OP-INBOX-OPEN-TRACE-01\runner.cjs --contract-check
```

The contract check verifies the exact frozen index and dependency report pins, checks source links from renderer to UI callback to game handler and inbox data construction, then tests four string substitutions that break one source link at a time. These substitutions run in memory over source text only; they do not add page attributes.

## Static source path traced

1. `$Tt(n)` renders `data-inbox-id` and button `data-inbox-open` from the same inbox item `n.id`.
2. The rendered button handler reads `data-inbox-open` and passes its ID to `sa.onOpenPendingInbox`; the audience object binds that callback to `MV(f)`.
3. `MV(d)` looks for `yo.find(S => S.id === d)`, checks offer visibility with `vO`, and for the truce end case verifies `_Y(y).inboxId === d`. The truce metadata lookup carries `fromOwnerId` and `toOwnerId`.
4. The inbox view for opponent `d` is built from `yo` entries whose `ownerId === d`, `id` begins `diplo-truce-end-`, and `vO` permits display. It retains only records whose truce metadata has matching `inboxId`, matching `fromOwnerId`, and `toOwnerId === oe()` (the active player ID). The rendered entry keeps the inbox ID, `civName`, and `reason`/command detail.
5. On opening, `MV` stores the selected ID/version and opens `t8t` with the row ID, sender, title, and detail. It passes `JDn(..., true, ...)` and `JDn(..., false, ...)` as later accept/reject callbacks. The open path itself does not directly invoke either resolver.
6. Negotiation rows are built separately by `gQt(d, He)` from `XDn(d)`. It validates proposal state against `oe()` and `d`, sets incoming/own direction from `awaitingOwnerId`, and emits the proposal's own `x.id`. No `pendingNegotiations` entry is created or looked up by `MV`; opening the inbox item is not a conversion into a negotiation row.

The source establishes the active recipient binding for the special truce inbox item and a separate negotiation pipeline. It does not bind that item to the global package negotiation action bar. `MV` opens a decision dialog but does not resolve the offer until one of its decision callbacks is invoked.

## Runtime observation limit

The source shows that opening alone reaches a decision modal, not a resolution. The requested visible before/after DOM capture for exactly one real item was not performed: this child is offline only and cannot inspect or open an existing page. Runtime before/after evidence and serving-page provenance therefore remain NOT RUN. The source trace does not qualify behavior on a running game.

Verdict: **BLOCK** for runtime before/after observation and any broader offer/bar binding claim. Concrete link limitation: there is no `pendingNegotiations` creation/join in `MV`, and the global package action bar has no inbox offer ID. STOP and P8 HOLD remain unchanged.
