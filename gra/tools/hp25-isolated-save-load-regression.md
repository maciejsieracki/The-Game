# F1025 #9 — HP and save/load evidence

## Historical result

The anonymized F1015 evidence at `report-anonymized.json` records four wounded
units in an authentic legacy save with missing battle pace, plus three
separate in-memory copies using ×1, ×2, and ×4. Its isolated regression reports
that the same four units' absolute HP survived the first HP sync and a
production `serializeGame` / `deserializeGame` round trip. Explicit pace cases
were mutations of in-memory clones, not separately captured campaign saves.
The source save and its per-unit values were not accessed for this review.

## F1024 read-only comparison

The historical F1015 source is `0572dd5f35c7035dfd001544c323767c46f65689`.
The current comparison target is F1024
`b0d913a563311c844318e72518103894f2538898`. All six HP/load declarations in
`gra/src/main.ts` (`unitHealth`, `activeBattleHpMultiplier`,
`effectiveRuntimeUnitMaxHp`, `syncRuntimeUnitHpState`,
`syncAllRuntimeUnitHpState`, and `newGameParamsForLoad`) have identical
transpiled declaration SHA-256 values across those commits. Both
`gra/data/units.json` files contain 75 cards, with identical card names and
identical `health` values for all 75.

## Isolated current-code regression

`hp25-isolated-save-load-regression.cjs` compares the pinned F1015/F1024
declarations, then extracts exact function declarations from the checked-out
source and runs them in a VM with a synthetic four-unit fixture. It covers
legacy missing pace (×1) and explicit ×1/×2/×4, calls the
current HP synchronization functions, then exercises the production
`serializeGame` / `deserializeGame` functions. All four synthetic units remain
wounded and preserve their current HP and recomputed max HP across the round
trip in each case.

This is a clearly isolated synthetic test. It does not open a campaign save,
create or restore a campaign, access browser storage, render the game, or prove
browser/UI behavior. Historical evidence remains scoped to its original
F1015 harness and input.

## Reproduction

From a checkout with the project TypeScript dependency available and both
pinned commits present in local Git history:

```sh
node gra/tools/hp25-isolated-save-load-regression.cjs
```

If either pinned commit is absent (for example, in a shallow clone), the
runner marks only the historical comparison `SKIP_HISTORICAL_COMPARISON` and
still runs the isolated fixture against the checked-out files.
