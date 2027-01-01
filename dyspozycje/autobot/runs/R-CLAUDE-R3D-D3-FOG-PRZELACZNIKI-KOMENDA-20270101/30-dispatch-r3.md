# R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101 (D3-83), round 3 (merge round)

Goal and allowlist: as in 00-dispatch.md. Round 2 passed final control; the branch now conflicts with newer wip.

## Tasks
1. git merge --no-ff 1648002572 (wip after batch 20). Merging wip into this topic branch is allowed and required.
2. Expected conflicts: rust-port/engine/src/bridge.rs, rust-port/engine/tests/bridge_contract.rs, src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts. Keep both sides (fog toggles and all new wip commands); keep command indices unique and counts correct; add missing BridgeResponse fields. tests/suites only via tests/suites/generate.py.
3. Gates on the merged state: engine fmt, clippy -D warnings (1.100.1), check 1.88.0, --lib, bridge_contract; view-model and src-tauri tests; src-tauri clippy; front tsc, npm run typecheck, npm run check, controller tests; node tests/bridge_contract.cjs; node tools/bramki-przed-push.mjs --base 1648002572.

## Rules
Comments and test names in English. CARGO_INCREMENTAL=0, private CARGO_TARGET_DIR under the scratchpad, removed after gates; cargo -j2. No pkill/killall. No push, no deploy. Trailing whitespace in other topics' files coming from wip is not a finding. Commit trailer "Co-Authored-By: Claude <noreply@anthropic.com>" without a model name.
