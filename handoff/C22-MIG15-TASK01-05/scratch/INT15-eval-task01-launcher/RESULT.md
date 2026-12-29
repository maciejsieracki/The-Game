# INT15 TASK01–03 UI/IDB launcher static evaluation

Key: C22/MIG15/TASK01-03/INT15/EVAL/UI-IDB-LAUNCHER/01

RESULT: BLOCK

Evaluation UTC: 2026-12-28 17:47:06 UTC

## Verdict

Do not run this launcher on the stated host. Its configured browser mode violates C22-SCOPE-STOP15, and its OS gate rejects the supplied Windows `node.exe` host (`process.platform === 'win32'`) even while an outer WSL `flock` is held. No launcher or Chrome was invoked in this evaluation.

## Pinned bytes

- `scratch/INT15-task01-launcher/RESULT.md`: 3,741 bytes; SHA-256 `8764D103C34FD73978BAFABDE7EE3138FC13F593FCC795274EF89CE44C553A12` (requested pin matches).
- `launcher.cjs`: 9,684 bytes; SHA-256 `C3239610B2983858B96D3B7F809C1746308429CCD9ED4B8A751B203588CB227F` (requested pin matches).
- `ui-prepare.cjs`: 23,311 bytes; `B5B6F9BF04BB487A3F9E36A6A0A3F361C3FF1E6B98810089472F7E17847ECF9A`.
- `launcher.test.cjs`: 2,497 bytes; `63EFD12FA4DF5E3250666803A50A292F19712F46122AA4C96B38EBBF59D499E0`.
- `C22-SCOPE-STOP15.md` sets the Chrome constraint to headless, muted, loopback and under flock.

## Static findings

1. `openIsolatedBrowser()` passes `headless: false` to `launchPersistentContext` and its args contain no `--mute-audio`. This is a direct conflict with C22-SCOPE-STOP15's headless+mute requirements. Loopback serving and a flock-presence gate do not cure these two failures.
2. `hostRun()` rejects every platform other than `'linux'`. Under the specified Windows `node.exe`, `process.platform` is `'win32'`; an outer WSL `flock` only supplies an environment/lock context and does not change the child Node process platform. It therefore fails at the platform guard before pin verification or browser launch. The documented Linux Node path describes a different runtime than the host supplied for this evaluation.
3. The four recorded offline tests cover helper/build pin verification and profile refusal/path checks. They do not call `hostRun()` or assert platform, flock, TTY, headless, or mute behavior; they cannot establish host compatibility or policy compliance. The recorded 4/4 offline result was not rerun per instruction.
4. Positive controls in the launcher are useful but insufficient to waive BLOCK: a fresh per-attempt profile, refusal of `CFBE_PROFILE_DIR`, loopback allowlist, and `ui-prepare.cjs`'s existing-database check plus readonly `kv.get` support the narrow read-only design. They do not establish an actual IDB read or host run.

## Concrete notes for the original OP

- Keep host execution BLOCK until the host/runtime target is reconciled with the actual `win32` Node environment.
- Configure the launch for `headless: true` and explicitly mute audio in launch args, then add offline assertions for those exact options.
- Add `hostRun()` tests for platform and flock gates using injected dependencies; assert no browser factory call on disallowed platform or missing lock. A WSL flock held by a wrapper must not be represented as proof that a Windows child inherited/participates in the same lock without explicit coordination evidence.
- Keep the currently useful profile-isolation and read-only IndexedDB behavior scoped as offline contract only. Do not convert it to host READY until compliant host execution and owner-observed slot input are actually evidenced.

## Scope and limitations

This is a static code/policy review only. No tests were run, and neither launcher nor Chrome was launched. Findings concern host-launch eligibility under the stated STOP15 and Windows-host constraints; they do not assess a real save slot, IDB contents, game UI behavior, or P8. No OP or shared source was changed. No session or turn is inferred.

