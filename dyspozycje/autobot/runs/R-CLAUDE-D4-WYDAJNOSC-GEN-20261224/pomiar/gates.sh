cd /tmp/claude-0/s/130721666475/scratchpad/wt-wydajnosc-gen/rust-port/engine
export RUSTUP_TOOLCHAIN=1.100.1 CARGO_BUILD_JOBS=2 CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0 CARGO_TARGET_DIR=/tmp/claude-0/s/130721666475/scratchpad/wt-wydajnosc-gen/.target
L=/tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run/out/gates.log; : > $L
r(){ echo "### $*" >> $L; "$@" >> $L 2>&1; echo "rc=$?" >> $L; }
r cargo fmt --check
r cargo test --locked --test suite_guard
r cargo test --locked --test suite_g04 p6_d4_golden_maps
r cargo test --locked --test suite_g04 p6_d4_genopts_session
r cargo test --locked --test p6_d4_biome_stats
r cargo test --locked --test p6_d4_relief_seeds
r cargo clippy --locked --all-targets -- -D warnings
echo GATES_DONE >> $L
