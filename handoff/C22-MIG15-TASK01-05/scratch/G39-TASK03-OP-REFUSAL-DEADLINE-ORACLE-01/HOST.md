# G39 TASK03 host instructions

Run offline checks in the isolated task directory:

```powershell
node .\refusal-deadline-oracle.cjs --offline-test
```

The host supplies an existing Playwright `Page` with the game open; this module never launches or navigates a browser. Open the public diplomacy audience, then call:

```js
const { observeRefusal } = require('./refusal-deadline-oracle.cjs');
const result = await observeRefusal(page, {
  offerId: 'EXACT_VISIBLE_DATA_NEGOT_ID',
  counterpartyLabel: 'EXACT_VISIBLE_CIVILIZATION_LABEL',
  turn: 7
});
```

`turn` must be the current turn the operator just observed. The adapter verifies the exact recipient, exact offer ID, visible deadline text, visible public war text, and a single incoming offer before clicking the package-wide `Odrzuć` control. Because the product control rejects the whole package, the adapter blocks when more than one incoming offer is visible. It reports `OBSERVED` only if that offer disappears, the turn stays unchanged, and the visible war text stays unchanged. `OBSERVED` is a host UI observation, not a backend or product PASS.

For expiry, do not click anything with this module. Call exported `readPublicState()` through `page.evaluate` immediately before the final valid turn boundary and again after the host advances exactly one real turn through the game UI, then pass both results to `compareExpiry(before, after, expected)`. It requires the same recipient, exactly one public turn advance, unchanged war text, and disappearance of the exact offer ID. It uses the captured before-state deadline text; it does not claim expiry from a merely elapsed wall-clock timeout.

Expected refusal BLOCK cases: wrong offer ID, wrong recipient, wrong turn, no readable turn/deadline/war text, multiple incoming offers, ambiguous reject control, and any changed war/turn or offer still present after the click.

