# C22/MIG15/TASK01/G43/OP/PUBLIC-OFFER-SETUP/01

Read-only adapter for a caller-provided, already-open game page. It makes one DOM snapshot through `existingPage.evaluate`, reads URL and visible public DOM only, and never opens an audience or clicks/fills/submits. It does not inspect app globals, storage, state objects, or hidden page data.

The adapter needs the expected exact URL. To use it in a separately authorized host context:

```js
const { observeExistingPage } = require('./public-offer-setup-reader.cjs');
const result = await observeExistingPage(existingPage, {
  pageUrl: 'the exact URL supplied by the caller',
  activeOwnerId: callerKnownPublicOwnerId, // from caller's public hotseat context; never inferred from private state
});
```

This call is useful only when the page is already at a public diplomacy audience or basket. A positive pre-send report means visible public fields only; it is not an offer submission, authentic inbox ID, or patched modal validation.

Offline checks:

```powershell
node scratch/G43-TASK01-OP-PUBLIC-OFFER-SETUP-01/negative-tests.cjs
node scratch/G43-TASK01-OP-PUBLIC-OFFER-SETUP-01/source-contract.cjs
```

The included build receipt is build-only and explicitly has `runtimeQualified:false`. No browser was opened and no runtime/page claim is made.
