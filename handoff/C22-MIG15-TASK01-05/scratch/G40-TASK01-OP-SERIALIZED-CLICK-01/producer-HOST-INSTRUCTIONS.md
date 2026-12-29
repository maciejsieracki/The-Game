# G39 TASK01 host procedure

1. Use the already open page and a host-owned Playwright `Page`. This module never launches Chrome, connects over CDP, loads a save, or changes the page on inspection.
2. Before inspection, provide the exact visible offer ID, the host-verified current turn, and the active player label as `expected = { offerId, turn, playerLabel }`. Do not guess missing values.
3. Call `await inspect(page, expected)`. It requires one visible `.sp-event[data-id]` and one visible `.civ-diplo-aud .da-negot[data-negot-id]` with that exact ID, plus exactly one visible `.da-card.you .da-civname` matching the player label. Similar text never substitutes for the ID.
4. The `READY` pair includes separate `inboxDetail` and `diplomacyDetail` snapshots because the two UI surfaces can render different text for the same ID. Recheck these snapshots and the turn/player before any user-approved action.
5. To activate a diplomacy-row control, call `await clickFresh(page, { ...expected, inboxDetail, diplomacyDetail }, '<row-scoped selector>')`. It rechecks the offer pair and player inside one page evaluation before clicking. It blocks duplicate IDs, missing surfaces, changed player, changed text, stale encoded turn, missing/disabled/ambiguous control. Limit the selector to the matched row.
6. IDs in the `diplo-pend-<owner>-<command>-<turn>-<ordinal>` format are checked against the supplied current turn. IDs without that documented format cannot establish age and must be corroborated by the host; this module does not claim their freshness from an ID alone.
7. `BLOCK` is an inconclusive/unsafe observation. Do not retry by selecting a similar text row. Record the visible state and stop.

## Evidence boundary

The contract check is offline and reads only `scratch/host-task14-cfbe3ae0-02/index.html`, the previously pinned build. It confirms the built templates contain side-panel `data-id`, incoming diplomacy rows with `data-negot-id`, and the player's audience card. G38 seq8372 is the prior UI14 observation report pin, not runtime evidence for offer pairing. This task did not inspect a live page, click an action, or establish that a real open session contains a same-ID pair. The host must supply such a page and record its actual result. The inter-human proposal modal `.civ-ihd-item[data-id]` is not silently treated as an AI incoming negotiation row.
