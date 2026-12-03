# SAVESTATEFIX qualification runner follow-up

Date: 2026-12-03 UTC
Source artifacts: commit `277482cb0564c1b43c18db22034f24aecd5a1e98` (`Secure SAVESTATEFIX observable UI callback validation`), audited in report `288327a75aa9a3cadbc113df96e0ec07d8ff08e8`.

## Changes

- The test-only runner now reads the browser performance resource list after app startup, resolves JavaScript URLs under `--dist`, hashes the exact loaded JS asset bytes plus `index.html`, and records a canonical `loadedBuild` inventory and digest in each capture. It refuses to proceed if no loaded JS asset can be identified.
- The validator requires matching control/roundtrip asset inventories and digests and checks the inventory digest against its contents.
- Validator output now classifies runs as `UNQUALIFIED_ATTEMPT`, `QUALIFIED_RESUME_REGRESSION`, or `QUALIFIED_NO_RESUME_REGRESSION`. Qualification prerequisites (pinned source, observer chain, natural attack, trusted UI callbacks, successful save/load, fixture/world digests, and build identity) are separate from resume read/dispatch outcomes. Exit codes are 2, 1, and 0 respectively.
- Updated the synthetic contract test to exercise accepted paired evidence, missing post-load resume evidence, missing build identity, and missing trusted Save callback.

## Verification

- `node --check natural-resume-runner.cjs`: PASS
- `node --check validate-repro-v2.cjs`: PASS
- `node --check test-false-pass.cjs`: PASS
- `node test-false-pass.cjs`: PASS (4/4 synthetic cases)
- Chromium/browser: NOT RUN, as instructed. No live qualification verdict or actual loaded build digest exists yet.
- No product source was changed. Work and report are in `/dev/shm/savestatefix-operator/...`.

## SHA-256

- `natural-resume-runner.cjs`: `829974c13e5d67b37667fc2642d48292042ad77c532a931ea7fa52df30fa21f7`
- `validate-repro-v2.cjs`: `d206e8edc69c1a51c0494fbe0305f904e7a3f32a1fabc998a7830c330dd5d936`
- `test-false-pass.cjs`: `149aa52bd9ce3a45876d2a1e12c0c0663605fc2445cb88e03890bdceaac7b542`
- `instrumentation-manifest.json`: `5eaddb47ce47adf2d7e1231d516145f4d9e0abc98a1652776d7f36f3671df708`
- `instrumentation.patch`: `451a77c21dabe67694b1a642f6ec2f2f06f524b2170b4406bd6768faf35ce4a8`
- `build-patch.py`: `6559e6a229d22425e5afaae6a10390acc1cd106305fa99fdaeea0c70b86af0ca`

## Limitations

The run remains unqualified until Chromium is available and paired live captures pass the updated validator. The capture chain is still unsigned and recomputable, as noted in the evaluator report; the loaded-build SHA identifies the bundle used by each run but does not independently authenticate who produced or served the bundle.
