# Host instructions

Use the already-open Playwright `Page`. First call the inherited `inspect(page, { offerId, turn, playerLabel })` and require `READY`; then call `clickFresh(page, snapshot.pair, 'accept')` or `clickFresh(page, snapshot.pair, 'decline')`. The selector is internal to the action enum. Do not pass a selector override.

The frozen template renders one package-wide actionbar outside individual negotiation rows. The defense binds it only when the current player is uniquely visible, the inbox and diplomacy records uniquely match the exact snapshot and details, there is exactly one visible incoming package row and it is that offer, and exactly one visible package actionbar and intended enabled button exist. Those checks are repeated immediately before the click. If there are multiple incoming offers, missing or duplicate bars, stale content, or any mismatch, the wrapper returns `BLOCK`; stop and inspect the current public UI.

The controls are `.acc[data-negot-act="accept-package"]` for `accept` and `.rej[data-negot-act="reject-package"]` for `decline`. Offline tests use a controlled DOM double through a fresh VM context at each `Page.evaluate` call. They do not prove live UI behavior or game completion. No browser launch or attachment is performed by this module.
