# SAVESTATEFIX follow-up probes

Status: PASS-WITH-NOTES. No production game code changed. This follow-up adds counter assertions to the existing six-turn continuity runner and records a live probe of the pending AI-resume save window.

## References and bundle

- Measured source: current `main` `b6e86da1de42c81195bbaddede6d403653ea1f42`.
- SAVESTATEFIX candidate: `c6e5ea55fae7461162705263755486abc3535c65`, ancestor of both current main and release source snapshot `8dffb5d799227a2f16d497d3700244a198837556`.
- Bundle: established ROBOCZA FALA 948 `Gra-ROBOCZA.html`, 15,058,970 bytes; SHA256 `2902f1734c142dc4c952a1111368fd54bdb8e98d0e166b0f23a7d9f6486aeb1c`, matching the release manifest.
- No build or dependency installation was run. The verified single-file release bundle was copied to a temporary directory as `index.html` for the live probes.

## Active wonder-counter continuity

`gra/tools/save-load-continuity-live.cjs` now captures the saved `meta.aiWonderStuckTurnsByOwner` map, optionally requires a positive entry with `--require-wonder-counter 1`, records the map immediately after production pause-load, and fails if the map differs. The existing per-turn unit/city comparison still runs for all six turns.

Configuration: maximum setup (Trudny, 9 rivals, 14 civilization types), seed 4242, save at turn 3, six turns after load.

At t3, 12 AI owners had a positive counter of 2; owner 121 had 0. Production pause-load restored the exact full map. B matched the continuous A run at turns 4–9, with zero unit/city diffs and no page errors.

```sh
PW_PATH=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright \
CHROME_PATH=/tmp/chromium node tools/save-load-continuity-live.cjs \
  --mode A --dist /tmp/savestatefix-probe --cfg max --seed 4242 \
  --saves 3 --k 6 --state /tmp/savestatefix-probe/state.json \
  --out /tmp/savestatefix-probe/A.json --require-wonder-counter 1

PW_PATH=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright \
CHROME_PATH=/tmp/chromium node tools/save-load-continuity-live.cjs \
  --mode B --dist /tmp/savestatefix-probe --cfg max --seed 4242 \
  --saves 3 --k 6 --state /tmp/savestatefix-probe/state.json \
  --out /tmp/savestatefix-probe/B.json --require-wonder-counter 1
```

Result: A PASS; B PASS; `wonderRestored=true`; six of six turn comparisons equal.

## Pending AI-resume save window

New `gra/tools/save-state-battle-resume-window-live-test.cjs` uses the established release bundle and existing `?civTest=1` fixture. It founds the player's capital, sets the same `aiTurnAwaitingBattle` and `battleUiResolving` flags guarded by the pending-resume path, then invokes `__settingsLive.saveRoundTrip()` (production `persistSaveToSlot` and `loadGameFromSlot`).

Observed: `canEnd=true` before the forced state; `canEnd=false` with the pending flags and no battle UI; production save succeeded; production load returned to `canEnd=true` on turn 1; zero page errors. This demonstrates that the current save path accepts the forced pending-resume state and that loading clears the session blockers.

```sh
PW_PATH=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright \
CHROME_PATH=/tmp/chromium node tools/save-state-battle-resume-window-live-test.cjs \
  --dist /tmp/savestatefix-probe
```

Limitation: this fixture forces `aiTurnAwaitingBattle` and `battleUiResolving`; it does not open and close a real battle or install a non-null `aiCmdResume` callback. Natural battle-to-resume timing remains unmeasured. The probe is evidence about the reachable flag state and production save/load behavior, not proof of the complete battle handoff sequence.

## Checks

- `node --check tools/save-load-continuity-live.cjs` — PASS.
- `node tools/save-load-ai-state-fields-test.cjs` — 29 PASS / 0 FAIL.
- `node --check tools/save-state-battle-resume-window-live-test.cjs` — PASS.
- Active wonder-counter A/B live continuity — PASS.
- Forced pending-resume save-window live probe — PASS, with limitation above.

Compact machine-readable results: `evidence-followup/live-probes.json`.
