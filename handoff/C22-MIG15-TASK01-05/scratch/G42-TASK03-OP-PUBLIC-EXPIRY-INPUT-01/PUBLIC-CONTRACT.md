# Public deadline label contract

## Frozen evidence

Baseline is the `cfbe3ae0` source tree, tree object `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. The local static build pin is `scratch/host-task14-cfbe3ae0-02/index.html`, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

Frozen source blob IDs: `gra/src/ui/diplomacyAudience.ts` `2540f504c5a5aad8932304eab1b8a08dd3610014`; `gra/src/main.ts` `f12b03f9613eb4487666a18c196b63fa9589b14c`; `gra/src/game/diplomacy-proposals.ts` `8f249e3a65088ef6854f07b88eacdf62e12ecbda`.

In `gra/src/ui/diplomacyAudience.ts`, `pendingNegotiationMetaHtml` emits one of these exact public labels:

- `wygasa w tej turze` when `expiresInTurns <= 0`;
- `wygasa za 1 turę` when it is one turn;
- `wygasa za N tur` when `N > 1`.

When round is greater than one, the same source prefixes the label with `runda R/M · `. The incoming row template renders the metadata inside `.da-meta`; the row itself has a public `data-negot-id`. No absolute “wygasa z końcem Tn” text is emitted by this template.

`gra/src/main.ts` sets `expiresInTurns` to `Math.max(0, entry.expiresTurn - turn)`. It first filters entries through `negotiationStillValid`. In `gra/src/game/diplomacy-proposals.ts`, that validity check removes an entry when `world.turn > entry.expiresTurn`. Together these source rules mean a visible `wygasa w tej turze` row is due on the displayed current turn; a positive countdown maps to `currentTurn + N`. An expired row is omitted after the boundary.

The parser accepts only the rendered forms above, requires one distinct public `Tura N` marker, and blocks unsupported wording, contradictory units, repeated expiry labels, and duplicate offer IDs. It uses no hidden game state.

## Limits

The static HTML build does not contain a live offer instance, so it cannot establish a rendered runtime example. This artifact validates the exact dynamic strings and their source data flow offline. The read-only host call remains unrun. No live, browser, or product result is claimed.
