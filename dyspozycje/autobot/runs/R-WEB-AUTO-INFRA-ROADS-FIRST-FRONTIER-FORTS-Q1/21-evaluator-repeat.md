# R-WEB-AUTO-INFRA-ROADS-FIRST-FRONTIER-FORTS-Q1 — repeated Evaluator readback

Candidate: `7488ebd7a` (`codex/infra-roads-first-eval`), evaluated against latest main `380e9de7f` (`origin/main`).

## Verdict

**PASS — ready for the next control/integration stage.** The previous blocking TypeScript error is fixed. The roads-first ordering works for Infrastructure cities, preserves progress in mixed-profile empires, and leaves non-Infrastructure behavior on its existing path. All five prior test gates and the TypeScript typecheck pass on the candidate.

## Independent verification

Executed from `gra/` on the candidate:

- `node tools/auto-fort-claim-test.cjs`: **72/72 PASS**. Section R confirms Infrastructure road picks precede forts, balanced-profile cities still receive picks during that road stage, a planned road waiting for Work blocks forts, and a fort becomes eligible after the road plan completes.
- `node tools/road-build-player-parity-test.cjs`: **17/17 PASS**.
- `node tools/roads-city-links-only-test.cjs`: **57/57 PASS** across network-planning and 100-turn generated-map cases.
- `node tools/road-connectivity-test.cjs`: **99/99 PASS**.
- `node tools/roads-reach-city-hex-test.cjs`: **24/24 PASS** across generated-map city-link cases.
- `npm run typecheck -- --pretty false`: **PASS**, exit code 0. The previous `number | undefined` error in the territory lookup no longer occurs.
- `git diff --check 380e9de7f 7488ebd7a`: **PASS**.

The test worktree had no installed dependencies; tests were run with a temporary, untracked symlink to the existing shared `gra/node_modules`, then the symlink was removed. The candidate worktree is clean apart from this report before commit.

## Code review and scope

- Against `380e9de7f`, the candidate delta is limited to `auto-improvements.ts`, the two-line player picker wiring in `main.ts`, the extended fort-claim test, and evaluator records. No intervening main change overlaps these hunks; the current main source retains the same staged picker, city-limit gate, and fort-claim selector that this change calls.
- `playerInfrastructureRoadsFirst` is only set by the human-owner end-turn picker. The branch filters those cities by their effective focus, runs the existing planned-road pass, and calls the existing fort selector only after no planned road remains and the city limit is exhausted.
- Remaining empire cities are evaluated recursively with the flag off and the shared Work budget reduced by road spending. This prevents the Infrastructure order from freezing balanced/resource/food cities. The new mixed-profile test exercises this path.
- The fort comparison counts free land hexes under each existing candidate and returns one best claim. Existing fort qualification, ownership, overlap, technology/civilization and budget gates remain in force.
- AI callers do not set the new option; their strategy path is unchanged.

No browser session was used: this change affects picker ordering, and its test seam covers both generated road plans and the mixed-profile case. No visual behavior changed.
