# Public war transition proof reader

Key: `C22/MIG15/TASK03/G43/OP/WAR-TRANSITION-PROOF/01`.

This is a read-only offline classifier over two results from the pinned G43 turn snapshot reader. Its input format is the frozen UI contract: `.civ-diplo-aud`, one `.da-card.them` with `.da-civname`, incoming `.da-negot.incoming[data-negot-id]` rows with `.da-meta`, the visible `Tura N` marker, and the formal status text (`Stan: WOJNA` / `Stan: POKÓJ`). The pinned turn reader blocks missing or contradictory turns and malformed offer deadlines.

`proveWarTransition(before, after, offerId)` requires the same unambiguous counterparty, a strictly later after-turn, one exact offer in the before snapshot, and a public war status in the after snapshot. It proves `cause: expiry` only when the exact offer disappeared and the after-turn is strictly greater than its public expiry turn. Offer disappearance by itself never supplies a cause. An explicit refusal tied to this offer is not exposed by the frozen public UI contract; such a case returns `BLOCK` rather than being inferred. An unchanged war state also returns `BLOCK`.

Run the offline contract checks from the repository root:

```powershell
node .\scratch\G43-TASK03-OP-WAR-TRANSITION-PROOF-01\test-war-transition-proof.cjs
```

Tests construct DOM-shaped snapshots using the actual frozen UI selectors and visible Polish labels. No Chrome, host, runtime, browser connection, action, send/commit, or product qualification is performed. `readPublicSnapshot()` only returns the pinned reader function for a caller that already has an authorized read-only page context.
