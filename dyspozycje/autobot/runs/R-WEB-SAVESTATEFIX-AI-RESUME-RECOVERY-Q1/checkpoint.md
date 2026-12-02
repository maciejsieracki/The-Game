# SAVESTATEFIX isolated observer checkpoint

Date: 2026-12-02
Source branch commit: `1a2c5e1ee25a26c7da6dd485b8b7bd6f86382f09`
Baseline main from the dispatch: `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`
Evaluator report: `dyspozycje/autobot/runs/R-WEB-SAVESTATEFIX-AI-RESUME-RECOVERY-Q1/21-evaluator-natural-reproduction.md`

## Artifacts

- `validate-repro-v1.cjs`: original evaluator validator from the pinned source commit.
- `validate-repro-v2.cjs`: requires ordered event-chain provenance, source file/line/hash references, deterministic fixture inputs, production AI phase/attack/resume witnesses, and pre-battle UI save plus production UI load events.
- `test-false-pass.cjs`: creates the same synthetic claim shape from report 21 (`aiPhaseExecuted=false`, `aiCmdResumeWasManuallySet=true`); proves v1 passes and v2 fails closed.
- `instrumentation.patch`: test-only, read-only hooks for AI phase entry/command dispatch/attack/resume read/write, production save/load result, and the pre-battle Save DOM callback.
- `natural-resume-runner.cjs`: paired seeded browser runner. Its only scenario setup is `__civTest.setWar` plus `__civTest.addUnit` to place an AI unit beside a player unit; it invokes the production AI phase, clicks visible pre-battle Save, and uses the visible production load UI. It never writes resume state or battle state.
- `build-patch.py`: recreates the patch and instrumented source files from commit `1a2c5e1...`.

## Verification

- `node --check validate-repro-v2.cjs`: PASS.
- `node --check test-false-pass.cjs`: PASS.
- `test-false-pass.cjs`: PASS; v1 false-pass reproduced (exit 0), v2 rejects missing provenance (exit 1).
- `node --check natural-resume-runner.cjs`: PASS.
- TypeScript `transpileModule` syntax check for instrumented `main.ts` and `preBattle.ts`: PASS.
- `git apply --check instrumentation.patch`: PASS against the local checkout; no patch was applied.
- Chromium was not launched. Runner behavior and natural attack reachability remain unmeasured.

The provenance hash chain detects edits/reordering and binds events to the runner and pinned source references. Captures are unsigned, so this is not cryptographic proof against someone fabricating an entire capture and recomputing its chain. The observed `resume-tuple-write` is tied to the only non-null production assignment in the pinned source; the runner itself only calls the existing setup hooks for war/positions.
