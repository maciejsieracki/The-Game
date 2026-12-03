# SAVESTATEFIX follow-up evaluation

Date: 2026-12-03 UTC  
Requested readback: `277482cb0564c1b43c18db22034f24aecd5a1e98` (`Secure SAVESTATEFIX observable UI callback validation`)  
Parent: `c90908b6d1ef4b5832cd270ce58ae85bf91c4c60`  
Dispatched main recorded by the run: `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`  
Readback source for artifacts: `/dev/shm/civ-savestate.git`; artifact checkout is under `/dev/shm/savestatefix-eval-277/`.

## Verdict

**Report22's harness gaps are substantially addressed; no runtime result is established. A paired browser attempt can be made after the slot frees, but this bundle is not yet sufficient to label a live result independently qualified.** The current validator checks the capture sequence and emits resume-specific errors, but it reports only `qualified: true/false`; it does not declare an explicit `qualified regression` versus `unqualified attempt`. There is no real capture showing a resume failure. Do not treat the synthetic negative as a game failure.

## Round chronology

1. **Round 10:** recovered diagnosis; old forced save/load evidence does not show natural non-null `aiCmdResume`, and live Chromium was blocked.
2. **Round 11:** proposed a deterministic natural incoming-attack/UI-save/production-load experiment and a paired no-save control; no qualifying fixture or live capture yet.
3. **Round 20:** confirmed from the production path that a natural AI attack can set the resume tuple before a visible pre-battle UI with a player-facing save control.
4. **Round 21:** rejected the original validator as trusting asserted JSON fields without event provenance.
5. **Round 22:** found weak event ordering, pre-action click claims, missing production DOM callback checks, unpinned hashes, and missing committed builder; still no browser capture.
6. **Commit 277482:** adds a committed patch builder/manifest, pinned source and runner hashes, trusted delegated-click witnesses after actions, ordered event validation, matching attack/write/read/dispatch tuple checks, and a synthetic missing-Save-callback negative.

## Report22 objections

- **Action ordering / missing callback:** fixed materially. The runner emits Playwright completion records after awaited clicks; the page observer records trusted DOM click callbacks for Save, opening the load UI, autosave selection, and confirmation. The production Save listener and production save/load result hooks are also required. Validator enforces ordered Save/load events and callback targets.
- **Attack-to-tuple and resume checks:** fixed materially. It enforces phase → attack → tuple write → visible prompt; ties the tuple write to the production attack; and requires a matching present read plus next dispatch after load completion for the roundtrip. It also compares paired fixtures and command traces.
- **Hash/source pins:** improved. Manifest pins source base/instrumented hashes, patch, and runner. Validator pins manifest SHA, expected source hashes, source commit, and runner bytes. Event chains remain unsigned and recomputable; event source locations are not authenticated independently.
- **Builder/self-contained bundle:** partly fixed. `build-patch.py` is now committed and reproduces the patch from pinned source, but it depends on `/workspace/The-Game` and does not pin/verify the final built `dist` bundle. The runner checks the manifest but not the actual JS assets loaded from `--dist`. This is the main obstacle to calling resulting live evidence independently qualified.
- **Manual resume claim:** not fully fixed. Validator still requires a flat `aiCmdResumeWasManuallySet === false` value supplied by runner. Static inspection of pinned source finds one non-null assignment at the production attack branch, and the runner does not write resume state, but the capture does not independently attest to this as an observed counter.
- **Command outcomes:** still dispatch-level telemetry, not completion/outcome telemetry. Exact matching non-empty paired dispatch traces can show omission/replay in this scenario, but cannot prove each command body completed.

## Callback and failure-mode checks

Ran the committed `test-false-pass.cjs`: a complete handcrafted synthetic pair passes; removing the trusted Save DOM callback makes the validator reject it. I also ran a temporary `/dev/shm` negative built from that test: removing the post-load resume read and subsequent dispatch is rejected with specific errors (`resume read did not follow write/load`, `resume read does not match written tuple`, `resumed command dispatch does not match tuple`). The temporary test was removed and no repository files were edited.

Those error diagnostics can be distinguished from missing UI/save/load prerequisites by inspecting the validator errors, but the validator does not expose an explicit classification field. A **real resume failure** would require an otherwise complete, qualified pair with the natural attack, tuple write, trusted Save, production save/load success, matching fixture/world digest, and a missing or mismatched post-load tuple read/dispatch. If attack reachability or save/load fails, that is an unqualified attempt, not a regression. No such real failure capture exists.

## Checks and blockers

- `node --check` on committed runner, validator, and synthetic test: PASS.
- Committed synthetic callback negative test: PASS.
- Temporary synthetic missing-resume negative: PASS; resume-specific diagnostics emitted.
- Chromium/browser run: **NOT RUN**, per instruction. Natural attack, UI callbacks, save/load roundtrip, and trace comparison are unobserved.
- Qualified live: **not yet**. After slot release, paired captures are a useful next attempt, but attach a hash of the actual dist assets to the manifest/capture and make validator output distinguish qualification failure from a qualified resume regression before claiming qualification.

## Artifact SHA-256

- `natural-resume-runner.cjs`: `36dc200e04a8506d6565bda93f2523e077e49d518c1a196df258f2c9e22d5b8b`
- `validate-repro-v2.cjs`: `e337d57a62d54d64db397820241e88bb16bea23fc3a44961d72c25c375f1632f`
- `test-false-pass.cjs`: `93063e933ffb608218c13a01810409a690c4c077fec324c9b77906de4062771e`
- `instrumentation-manifest.json`: `129bd54f43b5f50ba3fa7fcbf809a6f1ec54575b6c98bcb834ad067551fc6a13`
- `instrumentation.patch`: `451a77c21dabe67694b1a642f6ec2f2f06f524b2170b4406bd6768faf35ce4a8`
- `build-patch.py`: `6559e6a229d22425e5afaae6a10390acc1cd106305fa99fdaeea0c70b86af0ca`
