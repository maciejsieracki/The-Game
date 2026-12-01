# R-WEB-AUTO-INFRA-ROADS-FIRST-FRONTIER-FORTS-Q1 — Final Control

Candidate: `d8fcf2455` on `codex/infra-roads-first-eval`; implementation change: `7488ebd7a`.

## Verdict

**PASS — independent control gates passed on the checked-out candidate.** The Infrastructure road-first path, mixed-profile continuation, delayed fort eligibility, and previous TypeScript issue all passed independent reruns. No integration was performed.

## Independent verification

Executed from `gra/` on this worktree:

- `node tools/auto-fort-claim-test.cjs`: **72/72 PASS**.
- `node tools/road-build-player-parity-test.cjs`: **17/17 PASS**.
- `node tools/roads-city-links-only-test.cjs`: **57/57 PASS**, including generated-map cases.
- `node tools/road-connectivity-test.cjs`: **99/99 PASS**.
- `node tools/roads-reach-city-hex-test.cjs`: **24/24 PASS**.
- `npm run typecheck -- --pretty false`: **PASS**, exit code 0.
- `git diff --check`: **PASS**.

Dependencies were reused through a temporary untracked symlink to `/workspace/The-Game/gra/node_modules`; the symlink was removed after each run. The worktree was clean before this report.

## Control notes

The tests independently confirm that planned Infrastructure road work comes before frontier forts, balanced-profile cities continue receiving their own picks during that stage, an affordable road plan waiting for Work blocks forts, and a frontier fort becomes eligible after the road plan completes.

The report in `21-evaluator-repeat.md` describes comparison against `origin/main` at `380e9de7f`. In this shallow checkout, `origin/main` is present but is not an ancestor of the candidate, so I did not rely on that ancestry claim. The gates above were run directly against the checked-out candidate. This worktree has no browser session; the changed picker behavior is covered by the focused and generated-map test gates.
