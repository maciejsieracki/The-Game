# G40 TASK02 OP visible settlement bridge

## Result

**OFFLINE IMPLEMENTATION PASS; PRODUCT SETTLEMENT BLOCK.** A new executable bridge now reads only rendered visible UI evidence and delegates contract validation to the existing G39 transaction-delta module. It refuses to click or claim a settlement when the visible screen cannot bind the pending modal to the offer ID and cannot show structured transfer terms plus before/after state.

## Pinned evidence

- Frozen host build `scratch/host-task14-cfbe3ae0-02/index.html`: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- The frozen build contains visible inbox and diplomacy offer-ID template markers (`sp-event ... data-id`, `da-negot incoming ... data-negot-id`). The bridge pairs those exact IDs and blocks missing or duplicate matches.
- The pending modal template renders a title, `item.detail`, and `.civ-dip-acc`; it has no offer-ID attribute binding in the rendered accept surface. The actual modal does not supply structured settlement clauses. The adapter does not look for `data-deal-terms` and does not create one.
- Visible city-panel treasury rows use `.civ-cs .psi-row`, `.psi-lbl`, and `.psi-val.gold`; the visible number alone does not bind both trade parties to IDs. City panel text has no visible city-owner ID. The trade basket uses `.civ-diplo-basket` / `.cdb-item`; these rows are editable draft items, not a settled trade ledger. The frozen template does not contain `.civ-bal`.
- Frozen template identity and selector checks run in `offline-test.cjs`. The test also checks unique/missing offer pairs, no offer-ID binding on the pending modal, treasury and city text capture without attributing unsupported identity, draft-only basket capture, and zero click calls.

## Checks

Command: `node scratch\G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01\offline-test.cjs`

Output: `VISIBLE_SETTLEMENT_BRIDGE_OFFLINE_OK: frozen build selectors/hash; paired visible IDs; duplicate/missing surface; unbound modal; no terms/balances/city ownership/settled trade; no click.`

No browser, runtime, Chrome, or product files were used or edited. No artificial settlement PASS was produced.

## Artifact pins

See `SHA256SUMS.txt` for SHA-256 and byte size of each deliverable and dependency.
