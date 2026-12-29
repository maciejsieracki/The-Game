# Read-only host step

Run the offline checks from this directory:

```powershell
node .\public-expiry-input.cjs --offline-test
node .\test-public-expiry-input.cjs
```

With an already-open host Playwright `Page` showing the public diplomacy audience, read once with:

```js
const { readPublicExpiryInput } = require('./public-expiry-input.cjs');
const snapshot = await existingPage.evaluate(readPublicExpiryInput);
```

This function reads visible audience text, visible incoming offer IDs, and their visible `.da-meta` expiry labels. It does not navigate, click, wait for a turn, launch a browser, or mutate state. `BLOCK` means the public labels or turn markers do not match the frozen source contract. A `READY` snapshot is public observation only and does not establish backend state or product behavior.
