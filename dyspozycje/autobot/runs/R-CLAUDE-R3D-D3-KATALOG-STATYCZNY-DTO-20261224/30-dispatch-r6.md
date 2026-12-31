# DISPATCH R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224, round 6/10 (owner limit is now 10, wip 204a9f119)
TRIGGER: round 5 ended PASS-WITH-NOTES with open items (29-final-control-r5.md): R5-3 the full gate run was never measured end to end (src-tauri-clippy "not checked": no frontend dist), and wip moved on.
GOAL and criteria: 20-dispatch-r2.md, limits: 00-dispatch.md (same directory). Item R5-4 (scope of the wip merge) is NOT a defect: merging wip is ordered by the dispatch.

## TASKS
1. Merge current origin/rust-port-wip/civ3-claude-20261220 (git fetch first; git merge --no-ff). Only tests/suites conflicts may be resolved, by python3 rust-port/engine/tests/suites/generate.py. Any conflict in code: stop with BLOCK and list the files.
2. Build the frontend dist first (cd src-tauri/frontend-v2 && npm ci && npm run build; this is NOT the gra/ build), then run the FULL gate on the merged tree: node tools/bramki-przed-push.mjs --pelne --cel-cargo <private dir under scratchDir>. Wait for the whole run and report its exit code. Also: cargo test in src-tauri with --lib and --lib --features gpu3d, rust-port/renderer and rust-port/client cargo test, node --test of all *.test.mjs, node tests/bridge_contract.cjs.
3. Fix only what is red and belongs to this topic's allowlist. A red result outside it: report it exactly, do not hide it.

## RULES
cargo +1.100.1, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_BUILD_JOBS=2, private CARGO_TARGET_DIR under scratchDir, delete it afterwards (disk is small and shared). main.newgame-error needs NODE_OPTIONS=--max-old-space-size=4096. No npm run build/dev in gra/. No git add -A. No push, PR, deploy. Stop only your own processes by PID. Commit footer without model names: Co-Authored-By: Claude <noreply@anthropic.com>. Reports in Polish. A gate not run is "not checked", never green.
