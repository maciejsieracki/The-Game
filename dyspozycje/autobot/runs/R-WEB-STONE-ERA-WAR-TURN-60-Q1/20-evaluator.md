# Independent evaluator — R-WEB-STONE-ERA-WAR-TURN-60-Q1

Baseline: `b6e86da1de42c81195bbaddede6d403653ea1f42` (`origin/main`, freshly fetched). Evaluated operator commit: `c72d2a3f7ca6d7f2c0172c0e26798461785736ac`.

## Result: OBJECTION — scope spillover to Bronze/Iron player pool

The focused Stone change is internally consistent for Stone AI and AI targets: the JSON threshold is 60; Stone eligibility and candidate delay read it; the turn-59/60 boundary is inclusive at 60. Ordinary inter-civilization R1 remains 40, and Bronze/Iron AI era-delay values remain 0. The product diff is limited to the Stone parameter/comment and tests; no unrelated gameplay source was edited.

However, `main.ts` also passes the Stone constant as `poolStartTurn` to `isPlayerEligibleForEraWarPool` for every player era. That helper checks `currentTurn < poolStartTurn` before branching on Stone/Bronze/Iron. Raising the Stone constant therefore keeps a Bronze- or Iron-era player out of the forced-war pool until global turn 60, even if they entered Bronze/Iron earlier and have no active forced war. I bundled and called the real `isPlayerEligibleForEraWarPool` from the pinned source: at turn 40, a Bronze player whose entry turn is 40 and an Iron player whose entry turn is 40 both return `false` with `poolStartTurn=60`; the same source's AI candidate helper permits a Bronze candidate at its turn-40 entry. Before this change, that shared player-pool floor was 40.

The JSON description says Bronze and Iron forced era wars start at the owner's era-entry turn with threshold 0, while ordinary declarations keep existing rules. The player-pool coupling makes the actual player behavior differ from that description and changes non-Stone player behavior as a side effect of a Stone-only threshold edit. A tracked legacy player-pool test, `gra/tools/wojna-wymuszona-prog-tury-gracz-test.cjs`, still pins the shared constant at 40. Replayed from a temporary copy of the Git file against this commit, it reports **8 passed / 1 failed**; the failed assertion is specifically `WOJNA_KAMIEN_WYMUSZONA_START_TURY === 40`, and the simulated first player-pool entry is now turn 60. This test is stale if changing player participation was intended, but otherwise exposes the spillover. The intended player timing for non-Stone eras needs to be explicit before this is treated as a clean Stone-only change.

## Focused tests

- `node tools/stone-war-turn-60-test.cjs`: **17 passed / 0 failed**.
- `node tools/era-war-delays-test.cjs`: **56 passed / 0 failed**. The unchanged R1 checks still block ordinary/Stone declarations before turn 40.
- `node tools/era-war-start-at-entry-test.cjs`: **35 passed / 0 failed**. Its Bronze player case passes `poolStartTurn: 40` directly, so it does not catch the production wiring that now passes 60.
- `node tools/forced-war-stone-test.cjs`: could not bundle in this sparse checkout; esbuild cannot resolve `gra/src/game/ai`, though the file exists in the Git tree.
- `node tools/forced-war-reguly-multi-turn-simulation-test.cjs`: could not bundle in this sparse checkout; eight source imports are absent locally (including `src/types/hex`, `src/game/city-hex-movement`, `src/game/siegeDefenders`, and `src/units/setup`).
- The targeted helper probe above used actual pinned TypeScript via esbuild. No dependencies were installed and no browser was used.

## UI and save/load audit

The new-game UI exposes the option “Wojna epoki z udziałem gracza” (whether the player participates), but I found no player-facing UI text that promises a specific Stone/Bronze/Iron turn threshold. The 60-turn copy is in the JSON parameter description, not a live UI label. One source comment in `war-rules-multiwar.ts` still describes the era delay as from each owner's entry in `Stone/Bronze/Iron`; Stone is the starting era, so its entry is turn 0, but that wording should be understood as distinct from the separate global player-pool floor.

Stone pending/cycle/rest/active state continues to serialize under the existing save metadata keys and restores through `restoreStoneForcedWarState`. Legacy saves without those keys restore empty state; a saved pending owner remains pending and is gated by the new 60 threshold; saved active wars remain active, with the existing missing-`startTurn` backfill on load. The threshold itself is not serialized, so current code/data governs old saves. No save schema break was found. The player-pool spillover applies on resumed saves too because the pool gate is recomputed from the changed constant.

## Scope and next decision

No product edits were made. To accept this as Stone-only, decouple the player pool's earliest turn from the Stone AI/target delay (while retaining R1 for player participation) and update/retain the legacy player test accordingly. If the owner intended to postpone player participation in all eras until turn 60 as well, document that scope, update the contradictory parameter description and legacy test, and add an explicit Bronze/Iron player-boundary assertion. No push performed.
