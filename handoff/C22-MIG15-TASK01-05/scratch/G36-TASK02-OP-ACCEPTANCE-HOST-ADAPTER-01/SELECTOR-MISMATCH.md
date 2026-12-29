# Public UI selector mismatch

Pinned source contract: `scratch/G34-TASK02-OP-ACCEPTANCE-CAPTURE-01/producer.cjs` requires the unique selector `main[data-fixture-id="g32-fixture-host-isolated-01"]` and one selector each for `gold`, `cession`, `trade`, and `read`. Each value must be visible text from the public page.

TASK14 identity: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

The host build is the game page, not the G32 isolated fixture. Search of the TASK14 build and `The-Game/gra/src` found no `data-fixture-id`, `data-measure`, or `__CFBE_ACCEPT_TRADE_CESSION_OBSERVER__` public observability contract. The source does contain diplomacy and gold implementation logic, but that does not provide four unique rendered DOM selectors or the pinned fixture text. There is therefore no evidenced actual gold/cession/trade/read selector map to supply. Do not substitute generic text matches, injected DOM, or invented game values.

The adapter accepts a future host-supplied selector map only if it names all four selectors and each resolves to exactly one rendered element. It checks the pinned producer fixture first and BLOCKs if absent. This is a separate input-contract/build mismatch, independent of adapter syntax and offline helper checks.
