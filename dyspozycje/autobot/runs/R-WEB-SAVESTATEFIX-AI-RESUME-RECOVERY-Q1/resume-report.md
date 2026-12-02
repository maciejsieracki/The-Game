# SAVESTATEFIX resumed operator report

Date: 2026-12-03 UTC  
Evaluation point: `c90908b6d1ef4b5832cd270ce58ae85bf91c4c60`  
Dispatched main: `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`  
Pinned instrumentation source: `1a2c5e1ee25a26c7da6dd485b8b7bd6f86382f09`

## Verdict

**Harness evidence checks improved; runtime reproduction not established.** Existing files in `/dev/shm/savestatefix-rebuild` were preserved and revised in place. No product files, Chromium, or push were used.

## Changes

- `natural-resume-runner.cjs` records delegated DOM click callbacks after actual trusted clicks for pre-battle Save, opening the load UI, autosave selection, and load confirmation. Playwright completion events follow awaited actions. The production Save listener and production save/load completion hooks remain required.
- `validate-repro-v2.cjs` requires ordered phase → production attack → tuple write → visible pre-battle evidence; ties the tuple write to the same attack; and requires a matching present resume read and next dispatch. The roundtrip must read after production load completion.
- `instrumentation-manifest.json` pins the source commit, base source SHA-256 values, instrumented source SHA-256 values, patch SHA-256, and runner SHA-256. The validator pins the manifest SHA.
- `test-false-pass.cjs` accepts a complete synthetic pair, then removes the trusted Save callback, rebuilds its chain, and verifies the validator rejects it.

## Checks

- `node --check` on runner, validator, and negative test: PASS.
- Negative callback test: PASS — complete synthetic pair accepted; missing Save DOM callback rejected.
- TypeScript `transpileModule` checks for both instrumented source files: PASS.
- `git apply --check instrumentation.patch` against the available checkout: PASS.
- Chromium/browser run: NOT RUN per instruction. No natural attack reachability, real DOM callback, save/load roundtrip, or resumed command trace was observed. The synthetic self-test validates the validator only.

The capture chain and hashes are unsigned. They make the configured source/runner artifacts and accidental changes traceable, but do not cryptographically prevent fabrication of an entire capture. Final runtime verdict remains **not established** until paired browser captures run.
