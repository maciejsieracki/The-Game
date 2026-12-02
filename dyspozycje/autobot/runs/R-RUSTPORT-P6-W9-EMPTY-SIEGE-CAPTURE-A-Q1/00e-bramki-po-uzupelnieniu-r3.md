# W9 A r3/5 checkpoint (before full retry)

Date: 2026-12-02
Candidate: `eb038e48ca78d9882454f73165bdce1ac6c2f2ea` (detached, clean)
Dispatch: `94f5b6d4a19f87b83dc9bc93502835af774282d6`
Dispatch GOAL: qualify no-defender city capture on production siege start when siege machinery is ready or already among attacker roster.

## Toolchain and paths

- cargo 1.97.0 (`c980f4866`); rustc 1.97.0 (`2d8144b78`, commit `2d8144b7880597b6e6d3dfd63a9a9efae3f533d3`)
- PATH prepends `/workspace/scratch/62ccd77a6698/rust-1.97-bootstrap/prefix/bin`
- `CARGO_HOME=/workspace/scratch/62ccd77a6698/w9-a-r3-artifacts/cargo-home`
- `CARGO_TARGET_DIR=/workspace/scratch/62ccd77a6698/w9-a-r3-artifacts/target`
- `CARGO_BUILD_JOBS=2`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_INCREMENTAL=0`, `CARGO_HTTP_MULTIPLEXING=false`
- generated local `rust-port/engine/Cargo.lock`, SHA-256 `1f1ba9f71c20bc55ac7ebbfc76224251cc7ed7bf43df536f7171858fc5191564`; ignored via repository-local exclude; not committed.

## Gate results

| Gate | Command | Exit | Result | Log SHA-256 |
|---|---|---:|---|---|
| fmt | `cargo fmt --all -- --check` | 0 | pass | `ae83a3ae13d7b3bd00ee127bc7bdb3a9fa0a2ca71b3490011b0c284069ed243f` |
| targeted bridge | `cargo test --offline --locked --test p6_k5loop_wiring_b puste_miasto_kwalifikuje_machiny_z_faktycznego_rosteru_przez_most -- --exact` | 0 | 1 passed | `13e49e933a920684190a973434435e688188670ec844682a63d3d1e06bb59f58` |
| first full suite | `cargo test --offline --locked --all-targets --no-fail-fast` | 101 | 4,434 passed, 6 failed, 1 ignored across 563 target summaries; all 6 failures are absent sparse files (below) | `034d93ad18f12617f3a2308c88152adf838fc79be16b2639e8879e8a21df99d0` |
| repaired M00 binary | `cargo test --offline --locked --test p6_m00_skeleton` | 0 | 5 passed | `3ec96761dead456884404b9d10fcdbd23bef545c39b56535108f14bce248df59` |
| repaired M16 binary | `cargo test --offline --locked --test p6_m16_doc` | 0 | 1 passed | `de03c4179347d35207543c5274915dc28e8bd607a87c059cb90d0abd9bc5fdfd` |
| Clippy | `cargo clippy --offline --locked --all-targets -- -D warnings` | 0 | pass | `3c8d8fd1b477553cf10e71ed31dbc6a2f50f39833be5411bd5becc7286eb4d24` |

## Sparse preflight diagnosis and repair

The first full run failed only because these three tracked inputs had `skip-worktree` set and were not materialized in this sparse worktree:

- `dyspozycje/autobot/runs/R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1/p6-25-sec6-m00-row.txt` (index blob `f3947301fdc66c524926b9d84231ad2cfd8c0ea8`)
- `dyspozycje/autobot/runs/R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1/p6-25-sec6-rows-m00-m18.txt` (index blob `af9e101010e4dbf8948b23e438cf5c6b132e6f72`)
- `dyspozycje/rust-port/p6/P6-M16-ULEPSZENIA-BUDOWA-REGULY.md` (index blob `79f66dc8cd6206b9f1c3131bb90734e2a82677df`)

Restored the exact indexed files with `git checkout-index --ignore-skip-worktree-bits`; source and test code were not edited. Both previously failing test binaries now pass. Narrow external-file-read review covered engine tests and Rust renderer references. The engine gate’s renderer inputs (`rust-port/renderer/src/battle/field.rs` and `rust-port/renderer/tests/territory_ranges_f2_vectors/vectors.json`) are materialized and their reading test(s) passed in the full run. Other dynamic fixture readers passed; the only missing paths found in the complete run are the three files above. `rust-port/renderer/src/` is present; renderer crate tests are outside the assigned `rust-port/engine` Cargo gate.

Candidate worktree remains detached at the requested SHA with no source diff. The next step is the full offline locked all-targets no-fail-fast retry after this checkpoint.
