# W9 A r3/5 — final operator report

Date: 2026-12-02
Candidate SHA: `eb038e48ca78d9882454f73165bdce1ac6c2f2ea` (detached worktree)
Dispatch SHA: `94f5b6d4a19f87b83dc9bc93502835af774282d6`
Dispatch GOAL: qualify no-defender city capture on production siege start when siege machinery is ready or present in the attackers’ roster.

## Final status

The candidate is qualified on the requested gates. No source was changed, no commit was made, and nothing was published. The worktree remains detached at the requested SHA with a clean tracked tree.

| Gate | Exit | Result | Log SHA-256 |
|---|---:|---|---|
| `cargo fmt --all -- --check` | 0 | pass | `ae83a3ae13d7b3bd00ee127bc7bdb3a9fa0a2ca71b3490011b0c284069ed243f` |
| Targeted siege bridge test | 0 | 1 passed | `13e49e933a920684190a973434435e688188670ec844682a63d3d1e06bb59f58` |
| Full `cargo test --offline --locked --all-targets --no-fail-fast` retry | 0 | 563 target summaries; 4,440 passed, 0 failed, 1 ignored | `b0dbd093d8f093a1a2d99b92eaa3eb65edb7a42782aceef4191d8366a0e4277b` |
| `cargo clippy --offline --locked --all-targets -- -D warnings` | 0 | pass | `3c8d8fd1b477553cf10e71ed31dbc6a2f50f39833be5411bd5becc7286eb4d24` |

## Sparse-worktree preflight repair

The first full run returned 101 because three tracked documentation inputs had been omitted by sparse checkout. This accounted for all six failing tests (5 in `p6_m00_skeleton`, 1 in `p6_m16_doc`). Restored exact candidate-index blobs with `git checkout-index --ignore-skip-worktree-bits`. The isolated M00 and M16 test binaries then passed (5/5 and 1/1); Clippy also passed before the required full retry. The full retry passed with those files available. No game code or tests were edited.

The Rust engine tests’ references to renderer inputs were also checked: `rust-port/renderer/src/battle/field.rs` and `rust-port/renderer/tests/territory_ranges_f2_vectors/vectors.json` are present and their consumer tests passed. `rust-port/renderer/src/` is present; standalone renderer crate tests are outside the assigned engine Cargo gate.

## Candidate evidence reviewed

- Historical real-bridge red readback: `w9-a-red-readback.log`, SHA-256 `a7a0d19969d9dde14152338c9643d15e09a04a02eb12f45da5dd43a5a3193960`; before the fix, actual bridge output was `NoDefendersWallIntact` instead of `NoDefendersCaptureRequested`.
- Historical mutation red: `w9-a-mutation-category-filter-r2.log`, SHA-256 `f711d0fd7a0a650ef8e3d0247519045e1f4877b51348bf7d5e9461a882ee1c8e`; changing the category filter makes the targeted bridge test fail.
- Pinned WEB qualification probe: `pin-w9-siege-qualification.log`, SHA-256 `2000d82127558ac87fe02cd9ae00005792eb5e7b5543d3fdd870cb45556a8b97`; Taran is classified as siege and qualifies, Wojownik does not, and an off-roster machine does not qualify.
- Full current retry log: `logs/07-full-test-retry.log`, SHA-256 `b0dbd093d8f093a1a2d99b92eaa3eb65edb7a42782aceef4191d8366a0e4277b`.

## Toolchain and artifacts

- cargo 1.97.0 (`c980f4866`); rustc 1.97.0 (`2d8144b78`, commit `2d8144b7880597b6e6d3dfd63a9a9efae3f533d3`)
- PATH prepends `/workspace/scratch/62ccd77a6698/rust-1.97-bootstrap/prefix/bin`
- `CARGO_HOME=/workspace/scratch/62ccd77a6698/w9-a-r3-artifacts/cargo-home`
- `CARGO_TARGET_DIR=/workspace/scratch/62ccd77a6698/w9-a-r3-artifacts/target`
- `CARGO_BUILD_JOBS=2`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_INCREMENTAL=0`, `CARGO_HTTP_MULTIPLEXING=false`
- One local `rust-port/engine/Cargo.lock`, SHA-256 `1f1ba9f71c20bc55ac7ebbfc76224251cc7ed7bf43df536f7171858fc5191564`; excluded locally and not committed.
- Candidate blobs unchanged: `siege_battle_apply.rs` `b832cd36113f004689717e2bb379412b046ff134`; `p6_k5loop_wiring_b.rs` `dd5d287dab72e997b7cdcad63d3a234885092465`.

Logs and checkpoint are under `/workspace/scratch/62ccd77a6698/w9-a-r3-artifacts/`. The first incomplete-sparse full run is retained as `logs/03-full-test.log`; the corrected successful full run is `logs/07-full-test-retry.log`.
