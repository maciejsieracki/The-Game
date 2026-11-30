# R-WEB-STARVATION-IMPL-Q44A — Final Control supplement: gold-only blockers

STATUS: PASS

SCOPE: Supplemental FC for the follow-up that hides food levers when only the treasury blocks the player's turn. This report covers only the delta at candidate `1910dd712ad62b114e602cec633755c16000188a` (parent `2f2b1a52bca38e976260a27bb4c1d537e4972097`, current `origin/main`). No UI review was requested or performed.

CHANGE REVIEW:
- `gra/src/game/no-negative-stocks.ts`: eligible levers are filtered to stocks that remain deficient after the player's ignored-food policy. This keeps food levers off a treasury-only blocker while retaining food levers for food-only and combined blockers.
- `gra/tools/no-negative-stocks-end-turn-gate-levers-test.cjs`: assertions cover treasury-only, food-only, and combined deficits.
- `gra/tools/starvation-no-food-gate-test.cjs`: asserts that a treasury-only blocker exposes no food lever or food-lever wording.
- Candidate diff is limited to those three files. AI logic is untouched.

GATES (run at candidate SHA):
- `npm run typecheck` (`tsc --noEmit`): exit 0.
- `end-turn-block-event-test.cjs`: 36 passed, 0 failed; exit 0.
- `starvation-no-food-gate-test.cjs`: 33 passed, 0 failed; exit 0.
- `no-negative-stocks-ai-test.cjs`: 8 passed, 0 failed; exit 0.
- `no-negative-stocks-end-turn-gate-levers-test.cjs`: 36 passed, 0 failed; exit 0.
- `end-turn-gate-projection-only-test.cjs`: 49 passed, 0 failed; exit 0.
- `git diff --check`: clean.

REFERENCE CHECK: Remote refs checked on 2026-11-30. The latest `STARVEIMPL-wip/eval` ref is `90da4bb70611503dfe1e3e0754d60698980c7993` (2026-11-28, evaluator FAIL); no newer Q44A Final Control ref was found. The current candidate is based on the latest `origin/main` and is the Nov 30 gold-only follow-up.

VERDICT: PASS for this follow-up delta. The displayed corrective levers now match the resources that actually block the turn, including when only gold is deficient. No integration or deployment performed.
