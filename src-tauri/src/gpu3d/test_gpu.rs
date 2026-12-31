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

/// Source files of `src/gpu3d` except this one, with their text.
fn gpu3d_sources() -> Vec<(std::path::PathBuf, String)> {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src/gpu3d");
    let mut files = Vec::new();
    for entry in std::fs::read_dir(&dir).expect("read src/gpu3d") {
        let path = entry.expect("dir entry").path();
        let is_rs = path.extension().and_then(|e| e.to_str()) == Some("rs");
        if !is_rs || path.file_name().and_then(|n| n.to_str()) == Some("test_gpu.rs") {
            continue;
        }
        let text = std::fs::read_to_string(&path).expect("read source file");
        files.push((path, text));
    }
    files
}

/// True when a line asks for a GPU adapter: a headless context or a raw
/// `request_adapter` call.
fn requests_adapter(line: &str) -> bool {
    line.contains("new_headless()") || line.contains("request_adapter(")
}

/// True when a request fails loudly by itself, so it needs no skip path:
/// an ignored measurement with `expect("adapter")`, or production code that
/// returns the error (the call ends the line; the `match` is on the next).
fn fails_loudly(line: &str) -> bool {
    line.contains(".expect(\"adapter\")") || line.ends_with("(&options))")
}

/// Named exception: the siege picture helper in `siege_tests.rs` still has
/// its own skip line. That file is owned by another work item (D6) until its
/// change is merged, so the helper is left as it is on the base branch. Both
/// lines must occur exactly once (see [`unmigrated_site_occurs_once`]); when
/// the site moves, changes, or a second copy appears, that test fails.
const UNMIGRATED_SITE: [(&str, &str); 2] = [
    ("siege_tests.rs", "match GpuContext::new_headless() {"),
    (
        "siege_tests.rs",
        "eprintln!(\"SKIPPED [siege battle picture]: {err}\");",
    ),
];

/// True when `line` of the file `file_name` is one of [`UNMIGRATED_SITE`].
fn is_unmigrated_site(file_name: &str, line: &str) -> bool {
    UNMIGRATED_SITE
        .iter()
        .any(|(file, text)| *file == file_name && *text == line.trim())
}

/// File name of a source path, empty when there is none.
fn file_name(path: &std::path::Path) -> &str {
    path.file_name().and_then(|n| n.to_str()).unwrap_or("")
}

#[test]
fn unmigrated_site_occurs_once() {
    let sources = gpu3d_sources();
    for (file, text) in UNMIGRATED_SITE {
        let occurrences: usize = sources
            .iter()
            .filter(|(path, _)| file_name(path) == file)
            .map(|(_, source)| source.lines().filter(|line| line.trim() == text).count())
            .sum();
        assert_eq!(
            occurrences, 1,
            "the unmigrated site {file}: `{text}` must occur exactly once"
        );
    }
}

#[test]
fn skips_go_through_the_one_helper() {
    let mut offenders = Vec::new();
    for (path, text) in gpu3d_sources() {
        for (number, line) in text.lines().enumerate() {
            let skip = line.contains("SKIPPED [") || line.contains("var(\"REQUIRE_GPU\")");
            if skip && !is_unmigrated_site(file_name(&path), line) {
                offenders.push(format!("{}:{}", path.display(), number + 1));
            }
        }
    }
    assert!(
        offenders.is_empty(),
        "skip lines and REQUIRE_GPU checks belong in test_gpu::no_adapter: {offenders:?}"
    );
}

#[test]
fn every_adapter_request_is_a_skip_site_or_fails_loudly() {
    let (mut requests, mut helper_calls) = (0_usize, 0_usize);
    for (path, text) in gpu3d_sources() {
        for line in text.lines().map(str::trim) {
            helper_calls += line.matches("no_adapter(").count();
            let request = requests_adapter(line) && !fails_loudly(line);
            if request && !is_unmigrated_site(file_name(&path), line) {
                requests += 1;
            }
        }
    }
    assert_eq!(
        requests, helper_calls,
        "every adapter request in src/gpu3d must call test_gpu::no_adapter on its missing-adapter path, or fail loudly"
    );
}
