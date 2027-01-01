# R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74), round 2

Read 00-dispatch.md (goal, allowlist, criteria) and 10-operator-r1.md (what exists: commit b76f85ee04).

## Orchestrator decisions
- The red perf-report date test is already fixed on wip; no allowlist change is needed.
- Merging wip into this topic branch is allowed and required; it is not integration.

## Tasks (all in this round, deliver CODE)
1. git merge --no-ff 8169b5f0f6 (tip of rust-port-wip/civ3-claude-20261220). Resolve conflicts keeping both sides; tests/suites only via tests/suites/generate.py.
2. Close gap K2: add a bridge contract test for the `report` field of the capture result in tests/bridge_contract.cjs or rust-port/engine/tests/bridge_contract.rs (whichever exercises JSON of the response).
3. Add the `collapsible` flag to capture report rows exactly as web (pin 07d2fbd72, gra/src/main.ts around 1805-1815) if it needs no gameplay change; test it.
4. Run the K4 gates of 00-dispatch.md on the merged state, including node tools/bramki-przed-push.mjs --base 8169b5f0f6.

## Rules
Code comments and test names in English. CARGO_INCREMENTAL=0, private CARGO_TARGET_DIR under the scratchpad, removed after gates; cargo -j2. No pkill/killall. No push, no deploy. Commit trailer "Co-Authored-By: Claude <noreply@anthropic.com>" without a model name.

## Orchestrator decisions (after defence r3, binding for Final Control)

1. Row labels and values in the capture report are engine texts in Polish, as stored in state before this topic. Converting them to i18n keys is moved out of this topic to D3-78 (i18n texts); record it as a named gap, it is not a finding. This replaces the "texts as keys" wording of 00-dispatch.md.
2. The `--pelne` run does not have to finish in one process: long gates already green in its log plus client tests run by hand count. CI-only workflows are recorded as not checked.
3. Model names in commit trailers are removed by the publish step: not a finding. Wip newer than 8169b5f0f6 merges cleanly and is handled at integration.
