# Final Control — R-WEB-STONE-ERA-WAR-TURN-60-Q1

STATUS: PASS-WITH-NOTES for the Stone threshold change and the Bronze/Iron player-pool regression fix. No remaining behavioral blocker found in the focused coverage; two broader legacy harnesses could not bundle in this sparse checkout.
BASE: `b6e86da1de42c81195bbaddede6d403653ea1f42` (`origin/main`, freshly fetched).
REVIEWED: operator change `c72d2a3f7ca6d7f2c0172c0e26798461785736ac`; evaluator objection `01f3dcdb80161c5a4862c4d1abe4be5c1f2a8de7`; defense fix `46641b46e2dfe25e289b323f5917c9be27c94939`.

## Independent checks

- Fresh `git fetch origin --prune`: completed; `origin/main` is still `b6e86da1d`.
- `git diff --check c72d2a3f7..46641b46e`: pass. Defense changes only the player-pool wiring and two focused test files.
- `gra/data/war-rules-params.json` parses as JSON and contains `stone: 60`, `bronze: 0`, `iron: 0`, with ordinary inter-civilization R1 at 40.
- Source readback confirms `main.ts` selects the Stone threshold only while the player is in Stone; Bronze/Iron and other eras use `delayInterCivWarsUntilTurn` (40). The helper still enforces the inclusive global floor before player pool membership. Thus the evaluator's t60 Bronze/Iron spillover is corrected while Stone's t59/t60 boundary remains t59 blocked, t60 eligible.
- The player-pool regression test calls the real `isPlayerEligibleForEraWarPool` with Bronze and Iron cases at t39/t40; both stay out at t39, enter at t40, and remain excluded while an active forced war exists.
- The focused Stone test restores a legacy shaped state with pending and active Stone war data, checks pending survives at t59 and is eligible at t60, then serializes/restores again and checks both active and pending state survive.

## Tests run

- `node tools/stone-war-turn-60-test.cjs` — **17 passed / 0 failed**.
- `node tools/era-war-delays-test.cjs` — **56 passed / 0 failed**.
- `node tools/era-war-start-at-entry-test.cjs` — **35 passed / 0 failed**.
- `node tools/wojna-wymuszona-prog-tury-gracz-test.cjs` — **15 passed / 0 failed**.
- `node tools/era-war-bronze-player-target-test.cjs` — **45 passed / 0 failed**.
- `node tools/forced-war-stone-test.cjs` — could not bundle because this sparse worktree lacks `gra/src/game/ai`.
- `node tools/forced-war-reguly-multi-turn-simulation-test.cjs` — could not bundle because eight imported source files are absent locally (including `src/types/hex`, `src/game/city-hex-movement`, `src/game/siegeDefenders`, and `src/units/setup`).

No dependency installation, browser run, or source/test edit was needed for this control.

## Wording notes

The JSON description states the Stone 60-turn delay, Bronze/Iron entry threshold 0, and unchanged ordinary rules. `main.ts` now explicitly states the separate player-pool floor: Stone t60; other player eras R1 t40. The focused player test locks that distinction. The JSON description does not spell out this separate player-pool floor, so interpret its Bronze/Iron threshold as the per-era forced-war delay; player participation retains global R1=40.

One stale test comment remains in `gra/tools/forced-war-reguly-multi-turn-simulation-test.cjs`: the K5 prose still says Bronze waits 25 turns after entry, while the same test's assertions and current JSON require threshold 0 and fire at entry (t10/t40). The harness could not bundle here due to missing local sources; this wording mismatch does not alter the passing focused tests, but should be corrected before treating that test file's prose as authoritative.

## Verdict

The evaluator's blocking behavior finding is resolved: the production player pool no longer inherits Stone's 60-turn floor in Bronze or Iron, and Stone's 59/60 boundary plus legacy pending/active state pass focused checks. No gameplay-rule change beyond the defense fix is indicated. Remaining notes are documentation/test-comment clarity and unavailable broader bundled harnesses.

DEPLOY/PUSH: NOT PERFORMED.
