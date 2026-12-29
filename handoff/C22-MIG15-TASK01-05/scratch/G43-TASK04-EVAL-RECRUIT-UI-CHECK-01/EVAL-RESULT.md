# C22/MIG15/TASK04/G43/EVAL/RECRUIT-UI-CHECK/01

**Result: BLOCK_READ_ONLY_SNAPSHOT_INTEGRITY_GAPS / UI NOT TESTED.** Exact source bindings verify, and the adapter is read-only. However, it reports `READ_ONLY_SNAPSHOT_COMPLETE` for stale public/debug values, an owner allow-list mismatch, and conflicting basket arithmetic. Treat its amounts as observations/forecasts only; they are not purchase results. Workflow remains STOP and P8 HOLD. No browser, Chrome, host, click, purchase, approval, product edit, or save mutation occurred.

## Recomputed OP package pins

All eight pins from the OP manifest match:

- `verify-bindings.cjs`: 4,985 bytes, `d1d2cda927972f6324c9a06db6a91c9ecc2e2579a33b677b237fa9b8a72b1cf0`
- `read-only-adapter.cjs`: 7,312 bytes, `a879fde22d48c638ed6f5b8d59613c5c851d2d5fbdb9555efe3ce738f8347920`
- `test.cjs`: 4,301 bytes, `2578194d4ff1df97d8dddde423895df0bdcb9667cc6b9303da298fe5e61e848d`
- `main.pinned.ts`: 3,088,749 bytes, `46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e`
- `empireRecruitPanel.pinned.ts`: 24,158 bytes, `ceb7b3d7e45241a0403929377fddede060a376a7babdac9a69c0f69dd2a313f2`
- `empire-recruit-plan.pinned.ts`: 11,044 bytes, `96ea62fc9ae9fea75eba9ca5f05d724383d45279e722c32bf50b9155697e66d3`
- `README.md`: 2,384 bytes, `568e740c6bc9c45307010222700bde0fc26b7c37c7ca1750e1b59e8d81f0bc54`
- `RESULT.json`: 4,538 bytes, `56eebe2245a4a8dc6bab3cfaeddb8c9b1d030f384ae8b23b2dc199d3f27ce162`

The external frozen build is `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`. The independent source verifier returned `SOURCE_BINDING_VERIFIED` for commit `0168941e3d084207402bd8fc4c21457764b3f703`, source tree `1e3761f488526aa36779376c6918e768eb5bc3cb`, and the main, panel, and planner Git blobs recorded in the OP pins.

## Observed forecast and partial result

With unit costs of 10 gold and 2 manpower, the consistent 12-city snapshot reports a selected remainder of 9, prior accepted count 3 of 12, 9 retry cities, and forecast basket totals of 90 gold and 18 manpower. The 42-city snapshot reports 39 remaining, prior accepted count 3 of 42, 39 retry cities, and forecast totals of 390 gold and 78 manpower. Both fixtures report 100,000 available for each resource.

In a shortfall fixture, the 9-unit forecast is 90 gold and 18 manpower against 50 gold and 10 manpower available. The adapter still reports `canQueueAny: true` and the public all-button enabled state as true; those fields reflect city/general/button state, not affordability or an order acceptance. No order callback is called. The visible basket is therefore a forecast, while the accepted-count message is an observation of a prior order attempt.

## Integrity findings

- **Stale panel:** public draft quantity 9 disagreed with its displayed selected count 8; public queued count 4 disagreed with debug queued count 3. The adapter returned `READ_ONLY_SNAPSHOT_COMPLETE` and did not block.
- **Wrong owner data:** the debug `playerCityIds` allow-list had 11 IDs while `cityInputs` had 12 and included `foreign-owner-city`. The adapter returned `READ_ONLY_SNAPSHOT_COMPLETE` and included that foreign ID in retry cities. The exact pinned `empireRecruitCityInputs` function itself filters by `c.ownerId === ME()`; an independent mixed-owner source-body check returned only the 12 owner-0 cities. The adapter does not independently cross-check `cityInputs` against `playerCityIds` when the values disagree.
- **Conflicting totals:** a public/debug unit gold-cost mismatch blocks as `BLOCK_PUBLIC_DEBUG_MISMATCH`. A basket total of 999 gold against quantity 9 and unit cost 10 is returned as `READ_ONLY_SNAPSHOT_COMPLETE`; the adapter does not validate basket arithmetic. A missing basket parses as null with `visibleBasketParsed: false`, but status remains complete.
- **Missing controls/hooks:** missing public submit controls block. When per-city debug inputs are absent, the adapter falls back to `READ_ONLY_PUBLIC_UI_ONLY` and returns retry city IDs as null without inference.
- **No actions:** the adapter source contains no click, mouse, keyboard, order, or purchase call. The fake-page read required only URL, main-frame, event-listener, and evaluate methods; the result reported read-only, click count 0, approval false, point authorization false, and commit authorization false.

These are adapter snapshot-validation gaps, not evidence that the pinned game’s owner-filtering source is wrong. A consumer must not interpret a complete snapshot or enabled button as proof that the data is fresh, owner-consistent, affordable, or successfully purchased. Exact EVAL artifact pins are in `EVAL-MANIFEST.sha256` (self-excluded).
