# SAVESTATEFIX observer/runner evaluator report

Date: 2026-12-02
Remote branch: `codex/civ-savestate-followup`
Verified remote SHA: `d2cc389db4f60bd8a4de9dba25538c147bef5b2a`
Commit parent / source baseline: `1a2c5e1ee25a26c7da6dd485b8b7bd6f86382f09`
Dispatched `origin/main`: `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`

## Verdict

**NOT ESTABLISHED / evidence harness needs revision before it can support a pass or regression claim.** The instrumentation patch is read-only and observes the production `runAiPhase`, AI attack branch, `aiCmdResume` assignment/read, production save/load completion, and pre-battle Save DOM callback. Static inspection found no runner assignment to `aiCmdResume` or battle state: its scenario setup is limited to `__civTest.setWar` and `__civTest.addUnit`, then it invokes `__eraTestDebug.endTurn()` and production UI. This is a viable controlled fixture design if browser execution reaches the attack branch.

No Chromium capture was run (busy browser constraint); natural attack reachability and the loaded run's command trace remain unmeasured. The runner and validator should not be treated as having passed the requested reproduction.

## Findings

1. **The runner does not fabricate the resume tuple.** The only non-null assignment in the pinned source is the production attack branch instrumented at `main.ts` around line 48902. The runner contains no assignment/setter for `aiCmdResume`, and uses production `__eraTestDebug.endTurn()` after arranging only war and adjacent unit positions. The observer emits telemetry only. Static review cannot establish runtime reachability without a browser run.
2. **AI phase and visible pre-battle evidence are plausible, not yet runtime-proven.** `ai-phase-enter` is injected at `runAiPhase`; attack and tuple-write events are emitted inside the production AI attack branch; the runner waits for `.pb-overlay` with `offsetParent !== null`, then checks the Save locator's visibility. However, v2 only checks that required event names occur somewhere; it does not enforce phase → attack → tuple write → visible prompt ordering, require `resume-tuple-read.details.present === true`, or bind the attack to the matching tuple write. `manualWrites: 0` is a hardcoded observer payload, not a counter.
3. **UI click provenance is invalid as currently emitted.** The runner appends `save-control-click` with `via: 'playwright-locator'` *before* `await button.click()`. It similarly appends `production-load-click` before clicking the autosave row and before clicking the final “Wczytaj” button. V2 accepts those pre-action self-assertions. It does not require the instrumented Save DOM callback event (`via: 'dom-event-listener'`), and there is no post-action/load DOM witness. Move runner events after awaited actions and require the actual DOM/production callbacks where available.
4. **The command trace is dispatch-only and the comparison is unmeasured.** `ai-command-dispatch` is emitted before each command body executes. This is useful for comparing scheduled dispatches but does not prove completion/outcome. Control resolves via pre-battle Auto; roundtrip reloads and loads through production UI. Since `aiCmdResume` is closure state and reload starts a new page, the roundtrip's resumed commands need to be captured and verified in a live run; no such capture was made. V2 requires nonempty, exactly equal traces, so any absent/replayed commands should fail, but that has not been observed.
5. **Provenance is tamper-evident only, not source-authenticating.** Hash chaining catches accidental edits/reordering but is unsigned and trivially recomputable. V2 validates SHA formats, not expected runner/source hashes or the hash-to-file association. `sourceCommit` is caller-supplied and only regex-checked. Runner-side fallback events all claim `natural-resume-runner.cjs:1`, irrespective of their real call site. The two constants do match SHA-256 of the local instrumented source files (`main.ts.instrumented`, `preBattle.ts.instrumented`), but V2 does not enforce that mapping or ensure the loaded dist was built from those exact files.
6. **The committed bundle is not self-contained.** `checkpoint.md` lists `build-patch.py`, but SHA `d2cc389` does not include it. It also has no built dist/capture; runner requires an externally prepared `--dist` containing the instrumented app. The local `/dev/shm` copy has an uncommitted builder script, which is not evidence included in the remote commit.

## Checks

- Remote branch SHA verified with `git ls-remote`: PASS (`d2cc389...`).
- `node --check` on v1 validator, v2 validator, false-pass test, and runner: PASS.
- `test-false-pass.cjs`: PASS; v1 accepts the reported false-pass shape, v2 rejects it.
- TypeScript `transpileModule` syntax on the two instrumented source files: PASS.
- `git apply --check instrumentation.patch`: PASS; patch was not applied.
- Chromium / browser runner: NOT RUN; no runtime attack reachability, UI roundtrip, or trace comparison result.

## Required before relying on this harness

Record UI actions only after awaited clicks, require observed DOM/load callbacks and strict event ordering, verify source and runner hashes against pinned values and the actual built dist, replace hardcoded `manualWrites: 0` with a defensible static/source audit claim (or observed counter), and include the builder/reproducible build instructions in the commit. Then run paired captures when Chromium is available. Until then, verdict remains **not established**.
