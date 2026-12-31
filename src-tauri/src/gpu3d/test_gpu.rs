//! The one rule for a GPU test that finds no adapter (test code only).
//!
//! Without `REQUIRE_GPU=1` such a test is skipped: one `SKIPPED [...]` line
//! goes to the real stderr and the test passes. With `REQUIRE_GPU=1` (CI sets
//! it) the missing adapter is a failure, so a GPU test never passes silently.
//! Every skip goes through [`no_adapter`]; [`skips_go_through_the_one_helper`]
//! fails if a test writes its own skip line or reads the variable.

use std::fmt::Display;
use std::io::Write as _;

/// The skip line for `what`, or a panic when the adapter is required.
fn no_adapter_line(what: &str, err: &dyn Display, require: bool) -> String {
    if require {
        panic!(
            "GPU adapter required [{what}]: no GPU adapter ({err}); \
             install Mesa lavapipe (mesa-vulkan-drivers) or unset REQUIRE_GPU"
        );
    }
    format!("SKIPPED [{what}]: no GPU adapter ({err})")
}

/// Call where a test finds no adapter, then return from the test.
pub(crate) fn no_adapter(what: &str, err: &dyn Display) {
    let require = std::env::var("REQUIRE_GPU").as_deref() == Ok("1");
    let line = no_adapter_line(what, err, require);
    // The real stderr, not `eprintln!`: libtest hides the output of a passing
    // test, and CI reads this line from the log.
    let mut stderr = std::io::stderr().lock();
    writeln!(stderr, "{line}").expect("write skip line to stderr");
}

#[test]
#[should_panic(expected = "GPU adapter required [probe]")]
fn require_gpu_turns_a_missing_adapter_into_a_failure() {
    no_adapter_line("probe", &"no adapter", true);
}

#[test]
fn without_require_gpu_a_missing_adapter_is_a_skip_line() {
    assert_eq!(
        no_adapter_line("probe", &"no adapter", false),
        "SKIPPED [probe]: no GPU adapter (no adapter)"
    );
}

#[test]
fn skips_go_through_the_one_helper() {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src/gpu3d");
    let mut offenders = Vec::new();
    for entry in std::fs::read_dir(&dir).expect("read src/gpu3d") {
        let path = entry.expect("dir entry").path();
        let is_rs = path.extension().and_then(|e| e.to_str()) == Some("rs");
        if !is_rs || path.file_name().and_then(|n| n.to_str()) == Some("test_gpu.rs") {
            continue;
        }
        let text = std::fs::read_to_string(&path).expect("read source file");
        for (number, line) in text.lines().enumerate() {
            if line.contains("SKIPPED [") || line.contains("var(\"REQUIRE_GPU\")") {
                offenders.push(format!("{}:{}", path.display(), number + 1));
            }
        }
    }
    assert!(
        offenders.is_empty(),
        "skip lines and REQUIRE_GPU checks belong in test_gpu::no_adapter: {offenders:?}"
    );
}
