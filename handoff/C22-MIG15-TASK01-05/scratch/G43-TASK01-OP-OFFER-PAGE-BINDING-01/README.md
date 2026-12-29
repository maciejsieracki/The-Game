# C22/MIG15/TASK01/G43/OP/OFFER-PAGE-BINDING/01

## Scope and use

`offer-page-reader.cjs` exports `observeCallerPage(page, options)`, a read-only adapter for a Playwright `Page` object supplied by its caller. The caller must pass the already-open page, an independently trusted exact `expectedPageUrl`, the authentic inbox ID from the selected visible offer row, a selector for visible current-turn evidence, and `action: 'accept'` or `'reject'`. Example:

```js
const { observeCallerPage } = require('./offer-page-reader.cjs');
const result = await observeCallerPage(existingPage, {
  expectedPageUrl: trustedExpectedUrl,
  selectedInboxId: authenticVisibleRowId,
  currentTurnSelector: '[data-current-turn]',
  action: 'accept',
});
```

The adapter inspects the page URL/title and visible public DOM only. It never navigates, clicks, dispatches events, writes page state, reads private globals, or connects to a browser. It validates that the unique visible inbox row, modal identity, active player, current turn, freshness fields, party/amount data, and requested visible enabled button agree. It returns an observation or a concrete BLOCK code; it never resolves a decision.

## Result

**BLOCK_REAL_PAGE_BINDING_UNAVAILABLE_ON_UNMODIFIED_BUILD.** The pinned frozen public UI has authentic row IDs and an open-row button, but its modal has no shared inbox ID. The view also exposes no active-owner ID, no current-turn key, and no typed party/price/turn tuple. The proposed isolated 9403 modal patch adds identity fields to the modal, but the frozen view still lacks the public active-owner key required to bind the modal to the actual active player. Do not treat visible buttons as evidence of a safe binding.

Offline negative cases passed for a substituted caller page URL, two similar offers with no authentic selected ID, and the unmodified frozen UI shape. Static checks confirm the no-navigation/no-click/no-dispatch/no-private-global boundary. No real player page was supplied in this offline environment, so no page-level result is claimed.

## Source overlap

The 9403 patch changes `gra/src/main.ts` and `gra/src/ui/diplomacyPendingHud.ts`; this adapter inspects the public diplomacy UI boundary and uses the frozen `diplomacyAudience.ts` contract. The source overlap is documented here; all work and copied inputs for this task remain in this task's scratch folder. Neither the patch nor adapter was applied to the product.

## Inputs

The exact patch and frozen/proposed UI copies are pinned in `SHA256SUMS.txt`. The frozen build index is pinned by `offer-page-reader.cjs` and recorded in `offline-check.json`. The independent EVAL source/result pins are also recorded there.
