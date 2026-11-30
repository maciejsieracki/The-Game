STATUS: OPERATOR
DOMAIN: GAME
TEMAT: R-WEB-SAVE-AFTER-CAPITAL-FLAKY-Q1
GOAL: Diagnose the reported intermittent inability to save after founding the first city (earlier observation: 2/7); repeat at least ten real save writes, capture browser console, and read each save back from IndexedDB. Fix a confirmed cause or make the reproducer distinguish persistence failure from harness failure.
BAZA: `origin/main` @ `2f2b1a52bca38e976260a27bb4c1d537e4972097`.
WORKTREE: `/workspace/work/The-Game-saveflaky`, branch `codex/saveflaky`.
SCOPE: `gra/tools/save-after-capital-repeat-live-test.cjs`; this run directory. Production save code only if a real failure is observed.
PLAN: Build an isolated live bundle with the existing esbuild helper; launch one Chromium context; found the player's capital; perform ten writes through the same `persistSaveToSlot` path used by the manual-save dialog; independently check each IDB payload and metadata; collect console and page errors.
CRITERIA: >=10 attempts after capital, each returning success and producing parseable save data plus metadata in IndexedDB; console/page errors retained; any deviation reported as a failure, not silently counted as a pass.
DEPLOY/PUSH: Not in scope; no merge or deploy. WIP branch handoff requested by orchestrator.
