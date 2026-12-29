# C22/MIG15/TASK01/G40/EVAL/INBOX-PAIR-CHECK/01

## Verdict

**FAIL — producer's serialized click path cannot substitute the target selector.** This is a bounded evaluation of the exact G39 bytes and pinned build template, not runtime evidence. Runtime/Chrome was not opened or used.

## Exact first failing condition

The helper's click wrapper calls `page.evaluate(clickFreshOfferButton, expected, buttonSelector)` (module line 92). Playwright `Page.evaluate` accepts one callback argument after the callback. Therefore the serialized callback receives `expected` only; `buttonSelector` is ignored. Once all freshness checks pass, `clickFreshOfferButton` calls `rows[0].querySelectorAll(buttonSelector)` with `undefined` at line 82. In the independent DOM double, no target matches and the callback returns `BLOCK: target button missing, ambiguous, or disabled` with `count: 0`; no click occurs. In a real page, the missing selector can never target the requested row control. Thus the first failure is at the user's action call, after a valid snapshot and pair revalidation, at target lookup. The standalone callback serializes without closure references, but the target parameter is not serialized as callback data.

The producer's offline test invokes `clickFreshOfferButton(expected, '.approve')` directly. It does not exercise `clickFresh(page, expected, '.approve')` through `Page.evaluate`, so it misses this argument-boundary failure.

## Independent checks

- Recomputed producer module hash/size and test hash/size; both match the coordinator's seq8436–8439 pins.
- Recomputed pinned template `index.html` identity: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Re-ran copied producer test offline: `OFFLINE_NEGATIVE_TESTS_OK` for exact-ID pairing, duplicate-ID collision, missing counterpart, wrong active player, old-turn offer, and direct callback stale-player/old-turn guards.
- Independently exercised `clickFresh` through a `Page.evaluate`-shaped boundary with a valid pair and current player. The wrapper receives three call-site arguments, but callback data is only the expected object; target is not forwarded; result is BLOCK and click count remains zero.
- `inspectVisiblePair` and `clickFreshOfferButton` are self-contained function bodies and can be serialized. No browser/runtime was started.

## Limitations and notes

This does not establish a live inbox/diplomacy pair or successful product action. `inspectVisiblePair` assigns the expected player label to each row record instead of reading a row-specific counterparty field, so its player association check is the visible active player card plus exact row ID, not independent row ownership. IDs lacking the documented turn encoding cannot establish age and rely on host-supplied current-turn corroboration, as producer instructions acknowledge.

## Artifact pins

Source producer: `scratch/G39-TASK01-OP-INBOX-DIPLOMACY-PAIR-01/inbox-diplomacy-pair.cjs`, 8,033 bytes, SHA-256 `8940ed94ce2810b87a94b3471ea145a1b5bbcc741904863040a2157fee15b001`.

Producer test: `scratch/G39-TASK01-OP-INBOX-DIPLOMACY-PAIR-01/offline-test.cjs`, 4,807 bytes, SHA-256 `7d4d3c3fb1dfde4f40796fab0ee483616cacc559e5f64c0fe9a9306381285ed6`.

Frozen build template: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

Independent evidence: `independent-check.cjs` and this report in `scratch/G40-TASK01-EVAL-INBOX-PAIR-CHECK-01/`. The isolated copies of producer module, producer test, and template have the same size/SHA as the pins above.
