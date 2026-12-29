# C22/MIG15/TASK03/G32/OP/SEAT-CAPTURE/DEFENSE-01

This offline helper reads two public seat-label DOM elements at each requested stage and validates that their exact trimmed text remains associated with the same seat positions. It does not derive or invent label values.

## Use with an approved Playwright page

The caller must supply a selector that targets only the two visible public seat-label elements. The pinned source does not establish such a selector, so this module requires it explicitly.

```js
const { captureSeatLabels, validateSeatSnapshots } = require('./seat-capture.cjs');

const selector = process.env.C22_PUBLIC_SEAT_LABEL_SELECTOR;
const creator = await captureSeatLabels(page, { phase: 'creator', selector });
// Navigate through the approved UI until the Palace has been built.
const afterBuild = await captureSeatLabels(page, { phase: 'after-build', selector });
const result = validateSeatSnapshots(creator, afterBuild);
```

`captureSeatLabels` uses `page.locator(selector).allInnerTexts()` and requires exactly two nonempty, distinct strings. `validateSeatSnapshots` requires exact label order to persist. A reversed order throws `PLAYER_SWAP`; missing and identical labels throw `SEAT_COUNT` and `IDENTICAL_LABELS`.

## Offline tests

Run with Node's built-in test runner; no browser, Playwright package, network, or game runtime is used:

```powershell
node --test .\seat-capture.test.cjs
```

Tests cover stable order, player swap, missing seat, and identical labels through an offline page/locator mock.

## Provenance and limits

Reference source: `scratch/G30-host-ui-14.cjs`, 5,886 bytes, SHA-256 `847b133ad5a04f119d87fb431c46043c4900c6276af51eef4836af9c0165aa09`. The reference captures general page text and button captions; it does not specify a public seat-label DOM selector or capture both hotseat labels. This module has not been run against the game UI. Host integration must provide the real public selector and call both stages at the correct moments. Palace creation itself is outside this helper.
