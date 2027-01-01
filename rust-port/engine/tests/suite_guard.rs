//! Registration guard for the engine tests (D5 TESTY-ENGINE-BINARKI, K6; D5 TESTY-GRUPY-STABILNE).
//!
//! Each `tests/*.rs` file must belong to exactly one CI step:
//! - main: a standalone `[[test]]` target (without `test = false`), or a module of one
//!   of the groups `tests/suites/gNN.rs` (`#[path = "../<file>.rs"]`);
//! - slow: a module of the group `tests/suites/slow.rs` (target `suite_slow`, `test = false`),
//!   or a standalone `[[test]]` target with `test = false` (the exception: a file with its own
//!   crate root). Both are entries in SLOW_TESTS in generate.py. rust-engine.yml runs them in
//!   their own step (`cargo test --test suite_slow` / `--test <file>`) and lints them in their
//!   own step (`cargo clippy ...`), on Linux and Windows.
//!
//! Each OS job also runs `cargo test --all-targets` in exactly one main step: that line is what
//! puts every main target into CI (a narrowed command such as `--lib` would leave the main
//! targets out without any other check noticing), and it must not appear in a slow step.
//!
//! A file without registration, a registration pointing at a missing file, a group without
//! a Cargo target, a file in two steps at once, a main target in the slow CI step, a slow
//! target in a main CI step, a slow target missing from its step on one of the two OSes, or
//! a missing or narrowed `--all-targets` line fails this test. Fix: `python3 tests/suites/generate.py`
//! from rust-port/engine; a slow target also needs its step lines in rust-engine.yml.

use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::Path;

/// Fix for registration problems: the generator writes groups, README and the Cargo.toml block.
const FIX_GENERATOR: &str = "fix: python3 tests/suites/generate.py (from rust-port/engine)";

/// Fix for CI problems: the generator does not write CI steps, so rust-engine.yml is edited by hand.
const FIX_CI: &str = "fix: edit the cargo lines and step conditions of .github/workflows/rust-engine.yml (generate.py does not write CI steps)";

/// Jobs of rust-engine.yml on which every slow target must run (Linux and Windows parity).
const SLOW_OSES: [&str; 2] = ["linux", "windows"];

/// Jobs of rust-engine.yml that run the slow targets: own jobs, parallel to the main job of the
/// same OS (`SLOW_OSES[i]` -> `SLOW_JOBS[i]`). The main `--all-targets` steps stay in `SLOW_OSES`.
const SLOW_JOBS: [&str; 2] = ["linux-slow", "windows-slow"];

/// A step whose name contains this marker (case-insensitive) runs slow targets only:
/// "Slow engine targets" and "Clippy (slow targets)" in rust-engine.yml.
const SLOW_STEP_MARK: &str = "slow";

/// The `if:` conditions accepted on a slow step, compared literally. Each one still runs the step
/// after a failed earlier step and skips it on a cancelled job:
/// `always() && !cancelled()`, `success() || failure()`, and
/// `(success() || failure()) && steps.rust.outcome == 'success'`, which also skips the step when
/// the Rust install (step id `rust`) did not pass. The last one is what rust-engine.yml uses,
/// because tools/rust-testy-po-lint.mjs requires it and forbids `always()`. A plain `success()`
/// (also implied by `steps.rust.outcome == 'success'` alone) would skip the slow step after a
/// failed build, so it is rejected.
const RUN_UNLESS_CANCELLED: [&str; 3] = [
    "always() && !cancelled()",
    "success() || failure()",
    "(success() || failure()) && steps.rust.outcome == 'success'",
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum CiTool {
    Test,
    Clippy,
}

/// One `cargo test` or `cargo clippy` line of rust-engine.yml: its job, its step name, the
/// step's `if:` condition (empty when absent), the stems given with `--test` and whether the
/// line has `--all-targets`.
#[derive(Debug, Clone, PartialEq, Eq)]
struct CiRun {
    job: String,
    step: String,
    condition: String,
    tool: CiTool,
    stems: Vec<String>,
    all_targets: bool,
}

impl CiRun {
    fn new(job: &str, step: &str, tool: CiTool, stems: &[&str]) -> Self {
        Self {
            job: job.to_owned(),
            step: step.to_owned(),
            condition: String::new(),
            tool,
            stems: stems.iter().map(|s| (*s).to_owned()).collect(),
            all_targets: false,
        }
    }

    fn with_condition(mut self, condition: &str) -> Self {
        self.condition = condition.to_owned();
        self
    }

    fn with_all_targets(mut self) -> Self {
        self.all_targets = true;
        self
    }
}

/// The main `cargo test --all-targets` step of each OS job, as rust-engine.yml has it.
fn main_ci_runs() -> Vec<CiRun> {
    SLOW_OSES
        .iter()
        .map(|os| CiRun::new(os, "All engine targets", CiTool::Test, &[]).with_all_targets())
        .collect()
}

/// Registration state read from the file tree, Cargo.toml and rust-engine.yml.
#[derive(Debug, Default, Clone)]
struct Layout {
    /// Stemy plików `tests/*.rs` (bez podkatalogów).
    top_level: BTreeSet<String>,
    /// Ścieżki z sekcji `[[test]]`, np. `tests/ai_turn.rs`, `tests/suites/g01.rs`.
    cargo_paths: BTreeSet<String>,
    /// Subset of `cargo_paths` with `test = false` (slow targets, own CI step).
    slow_paths: BTreeSet<String>,
    /// Ścieżka grupy (`tests/suites/g01.rs`) -> stemy jej modułów.
    group_members: BTreeMap<String, BTreeSet<String>>,
    /// Every `cargo test` / `cargo clippy` line with `--test` in rust-engine.yml, per job and step.
    ci_runs: Vec<CiRun>,
    /// Stems listed in SLOW_TESTS of tests/suites/generate.py (the source of truth for slow targets).
    slow_listed: BTreeSet<String>,
}

/// Stems of the top-level `tests/<stem>.rs` paths of a Cargo path set (subdirectories excluded).
fn stems_of(paths: &BTreeSet<String>) -> BTreeSet<String> {
    paths
        .iter()
        .filter_map(|p| p.strip_prefix("tests/")?.strip_suffix(".rs"))
        .filter(|s| !s.contains('/'))
        .map(str::to_owned)
        .collect()
}

/// Cargo target name of a group file, as rust-engine.yml passes it to `--test`:
/// `tests/suites/slow.rs` -> `suite_slow`.
fn group_target(group: &str) -> Option<String> {
    let name = group.strip_prefix("tests/suites/")?.strip_suffix(".rs")?;
    Some(format!("suite_{name}"))
}

/// Occurrences of `stem` after `--test` in the `tool` lines of `job`, across all its steps.
fn ci_count(runs: &[CiRun], job: &str, tool: CiTool, stem: &str) -> usize {
    runs.iter()
        .filter(|r| r.job == job && r.tool == tool)
        .flat_map(|r| r.stems.iter())
        .filter(|s| s.as_str() == stem)
        .count()
}

fn check(layout: &Layout) -> Result<(), String> {
    // `problems`: registration, fixed by the generator. `ci_problems`: rust-engine.yml, fixed by hand.
    let mut problems: Vec<String> = Vec::new();
    let mut ci_problems: Vec<String> = Vec::new();

    let all_standalone: BTreeSet<String> = stems_of(&layout.cargo_paths);
    let slow_standalone: BTreeSet<String> = stems_of(&layout.slow_paths);
    let standalone: BTreeSet<String> = all_standalone
        .difference(&slow_standalone)
        .cloned()
        .collect();

    // A group whose Cargo target has `test = false` is the slow group (tests/suites/slow.rs);
    // every other group is a main group.
    let slow_group_files: BTreeSet<String> = layout
        .group_members
        .keys()
        .filter(|g| layout.slow_paths.contains(*g))
        .cloned()
        .collect();
    let slow_grouped: BTreeSet<String> = slow_group_files
        .iter()
        .filter_map(|g| layout.group_members.get(g))
        .flatten()
        .cloned()
        .collect();
    let main_grouped: BTreeSet<String> = layout
        .group_members
        .iter()
        .filter(|(g, _)| !slow_group_files.contains(*g))
        .flat_map(|(_, members)| members.iter().cloned())
        .collect();
    let grouped: BTreeSet<String> = layout.group_members.values().flatten().cloned().collect();
    // Slow CI targets as rust-engine.yml names them: standalone slow stems and `suite_<name>` per slow group.
    let slow: BTreeSet<String> = slow_standalone
        .iter()
        .cloned()
        .chain(slow_group_files.iter().filter_map(|g| group_target(g)))
        .collect();

    for stem in &layout.top_level {
        let in_main = standalone.contains(stem) || main_grouped.contains(stem);
        let in_slow = slow_standalone.contains(stem) || slow_grouped.contains(stem);
        if !in_main && !in_slow {
            problems.push(format!(
                "tests/{stem}.rs nie ma rejestracji (ani [[test]], ani w grupie tests/suites)"
            ));
        }
        if in_main && in_slow {
            problems.push(format!(
                "tests/{stem}.rs belongs to both the main and the slow CI step"
            ));
        }
        if all_standalone.contains(stem) && grouped.contains(stem) {
            problems.push(format!("tests/{stem}.rs zarejestrowany dwa razy"));
        }
    }
    for stem in all_standalone
        .iter()
        .filter(|s| !layout.top_level.contains(*s))
    {
        problems.push(format!("[[test]] wskazuje brakujący tests/{stem}.rs"));
    }
    for stem in grouped.iter().filter(|s| !layout.top_level.contains(*s)) {
        problems.push(format!("grupa wskazuje brakujący tests/{stem}.rs"));
    }
    for group in layout.group_members.keys() {
        if !layout.cargo_paths.contains(group) {
            problems.push(format!("{group} nie ma celu [[test]] w Cargo.toml"));
        }
    }

    // generate.py's SLOW_TESTS is the source of truth: the slow files (modules of the slow group
    // plus standalone slow targets) must match it exactly.
    let slow_files: BTreeSet<String> = slow_standalone
        .iter()
        .chain(slow_grouped.iter())
        .cloned()
        .collect();
    if layout.slow_listed != slow_files {
        problems.push(format!(
            "SLOW_TESTS in generate.py {:?} differs from test = false targets in Cargo.toml and the slow group {:?}",
            layout.slow_listed, slow_files
        ));
    }
    // A file in two groups is registered twice (the generator never writes this; a hand edit can).
    let mut group_count: BTreeMap<&str, usize> = BTreeMap::new();
    for member in layout.group_members.values().flatten() {
        *group_count.entry(member.as_str()).or_default() += 1;
    }
    for (stem, count) in group_count.iter().filter(|(_, n)| **n > 1) {
        problems.push(format!(
            "tests/{stem}.rs zarejestrowany dwa razy (w {count} grupach)"
        ));
    }

    // A slow step runs slow targets only, and a slow target runs in no other step: otherwise a
    // main target added to the slow step runs twice in CI, or a slow target runs in the main step.
    for run in &layout.ci_runs {
        let slow_step = run.step.to_lowercase().contains(SLOW_STEP_MARK);
        // A slow step must still run after a failed build, otherwise the slow targets silently
        // stop running in CI. Checked per cargo line, so every slow step is covered.
        if slow_step && !RUN_UNLESS_CANCELLED.contains(&run.condition.as_str()) {
            ci_problems.push(format!(
                "slow step '{}' (job {}) must run unless cancelled: `if: (success() || failure()) && steps.rust.outcome == 'success'` (found: '{}')",
                run.step, run.job, run.condition
            ));
        }
        if slow_step && run.all_targets {
            ci_problems.push(format!(
                "slow step '{}' (job {}) runs `--all-targets`; the main step already runs every main target, so this line repeats it",
                run.step, run.job
            ));
        }
        for stem in &run.stems {
            let is_slow = slow.contains(stem);
            if slow_step && !is_slow {
                ci_problems.push(format!(
                    "slow step '{}' (job {}) runs {stem}, which is not a slow target (no test = false, no SLOW_TESTS entry)",
                    run.step, run.job
                ));
            }
            if !slow_step && is_slow {
                ci_problems.push(format!(
                    "slow target {stem} in main step '{}' (job {}); slow targets run only in the slow step",
                    run.step, run.job
                ));
            }
        }
        // A slow step (by name) belongs to a slow job only. A copy in a main job (same name, same
        // targets) runs the slow targets twice on that OS, and the stem check above does not see it
        // when the copy has no stems of its own.
        if slow_step && !SLOW_JOBS.contains(&run.job.as_str()) {
            ci_problems.push(format!(
                "slow step '{}' in main job {}; slow steps run only in the slow jobs {:?}",
                run.step, run.job, SLOW_JOBS
            ));
        }
    }

    // `cargo test --all-targets` in a main step is what runs every main target in CI. A narrowed
    // command (`--lib`) passes every other check, so each OS needs exactly one such line.
    for os in SLOW_OSES {
        let main_all_targets = layout
            .ci_runs
            .iter()
            .filter(|r| {
                r.job == os
                    && r.tool == CiTool::Test
                    && r.all_targets
                    && !r.step.to_lowercase().contains(SLOW_STEP_MARK)
            })
            .count();
        if main_all_targets != 1 {
            ci_problems.push(format!(
                "job {os}: needs exactly one `cargo test --all-targets` in a main step (found {main_all_targets})"
            ));
        }
    }

    // Slow targets are skipped by `cargo test --all-targets` and `cargo clippy --all-targets`,
    // so each one needs exactly one explicit test and one clippy run per OS in rust-engine.yml.
    for stem in &slow {
        for job in SLOW_JOBS {
            let tests = ci_count(&layout.ci_runs, job, CiTool::Test, stem);
            if tests != 1 {
                ci_problems.push(format!(
                    "slow target {stem}: needs `cargo test --test {stem}` in its own CI step on {job} (found {tests})"
                ));
            }
            let clippy = ci_count(&layout.ci_runs, job, CiTool::Clippy, stem);
            if clippy != 1 {
                ci_problems.push(format!(
                    "slow target {stem}: needs `cargo clippy --test {stem}` on {job} (found {clippy})"
                ));
            }
        }
    }

    // Each kind of problem comes with the fix that applies to it.
    let mut report = Vec::new();
    if !problems.is_empty() {
        report.push(format!("{}\n{FIX_GENERATOR}", problems.join("\n")));
    }
    if !ci_problems.is_empty() {
        report.push(format!("{}\n{FIX_CI}", ci_problems.join("\n")));
    }
    if report.is_empty() {
        Ok(())
    } else {
        Err(report.join("\n"))
    }
}

/// Reads the `cargo test` and `cargo clippy` lines of rust-engine.yml with their job and step.
/// Jobs are the keys at two spaces under `jobs:`; steps are the `- name:` lines.
fn parse_ci_runs(workflow: &str) -> Vec<CiRun> {
    let mut runs = Vec::new();
    let mut in_jobs = false;
    let mut job = String::new();
    let mut step = String::new();
    let mut condition = String::new();
    for line in workflow.lines() {
        let trimmed = line.trim_start();
        if trimmed.starts_with('#') {
            continue;
        }
        if line == "jobs:" {
            in_jobs = true;
            continue;
        }
        if let Some(key) = line.strip_suffix(':').and_then(|l| l.strip_prefix("  ")) {
            if in_jobs && !key.is_empty() && !key.starts_with(' ') {
                job = key.to_owned();
                continue;
            }
        }
        if let Some(name) = trimmed.strip_prefix("- name:") {
            step = name.trim().to_owned();
            condition = String::new();
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("if:") {
            condition = value.trim().to_owned();
            continue;
        }
        let tool = if line.contains("cargo test") {
            CiTool::Test
        } else if line.contains("cargo clippy") {
            CiTool::Clippy
        } else {
            continue;
        };
        let words: Vec<&str> = line.split_whitespace().collect();
        let stems = words
            .windows(2)
            .filter(|pair| pair[0] == "--test")
            .map(|pair| pair[1].to_owned())
            .collect();
        runs.push(CiRun {
            job: job.clone(),
            step: step.clone(),
            condition: condition.clone(),
            tool,
            stems,
            all_targets: line.contains("--all-targets"),
        });
    }
    runs
}

fn read_layout(root: &Path) -> Layout {
    let mut layout = Layout::default();

    for entry in fs::read_dir(root.join("tests")).expect("tests/ czytelne") {
        let path = entry.expect("wpis katalogu").path();
        if path.is_file() && path.extension().is_some_and(|e| e == "rs") {
            if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
                layout.top_level.insert(stem.to_owned());
            }
        }
    }

    // Entries of [[test]] tables: (path, is_slow), where is_slow means `test = false`.
    let cargo = fs::read_to_string(root.join("Cargo.toml")).expect("Cargo.toml czytelny");
    let mut in_test_table = false;
    let mut entries: Vec<(String, bool)> = Vec::new();
    for line in cargo.lines() {
        let t = line.trim();
        if t.starts_with('[') {
            in_test_table = t == "[[test]]";
            if in_test_table {
                entries.push((String::new(), false));
            }
            continue;
        }
        if in_test_table {
            if t.starts_with("path") {
                if let Some(value) = t.split('"').nth(1) {
                    entries.last_mut().expect("wpis [[test]]").0 = value.to_owned();
                }
            } else if t == "test = false" {
                entries.last_mut().expect("wpis [[test]]").1 = true;
            }
        }
    }
    for (path, slow) in entries.into_iter().filter(|(p, _)| !p.is_empty()) {
        if slow {
            layout.slow_paths.insert(path.clone());
        }
        layout.cargo_paths.insert(path);
    }

    for entry in fs::read_dir(root.join("tests/suites")).expect("tests/suites czytelne") {
        let path = entry.expect("wpis katalogu").path();
        if !path.extension().is_some_and(|e| e == "rs") {
            continue;
        }
        let name = path
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or_default();
        let key = format!("tests/suites/{name}");
        let text = fs::read_to_string(&path).expect("grupa czytelna");
        let members = layout.group_members.entry(key).or_default();
        for line in text.lines() {
            if let Some(start) = line.find("\"../") {
                let rest = &line[start + 4..];
                if let Some(file) = rest.split('"').next() {
                    if let Some(stem) = file.strip_suffix(".rs") {
                        if !stem.contains('/') {
                            members.insert(stem.to_owned());
                        }
                    }
                }
            }
        }
    }

    let generator =
        fs::read_to_string(root.join("tests/suites/generate.py")).expect("generate.py czytelny");
    let mut in_slow_block = false;
    for line in generator.lines() {
        let t = line.trim();
        if t.starts_with("SLOW_TESTS = {") {
            in_slow_block = true;
        } else if in_slow_block && t.starts_with('}') {
            in_slow_block = false;
        } else if in_slow_block && t.starts_with('"') {
            if let Some(stem) = t.split('"').nth(1) {
                layout.slow_listed.insert(stem.to_owned());
            }
        }
    }

    // rust-engine.yml sits two levels above the engine crate (repository root/.github).
    let workflow = fs::read_to_string(root.join("../../.github/workflows/rust-engine.yml"))
        .expect("rust-engine.yml czytelny");
    layout.ci_runs = parse_ci_runs(&workflow);
    layout
}

fn set(items: &[&str]) -> BTreeSet<String> {
    items.iter().map(|s| (*s).to_owned()).collect()
}

fn consistent() -> Layout {
    let mut group_members = BTreeMap::new();
    group_members.insert("tests/suites/g01.rs".to_owned(), set(&["a", "b"]));
    Layout {
        top_level: set(&["a", "b", "solo"]),
        cargo_paths: set(&["tests/solo.rs", "tests/suites/g01.rs"]),
        group_members,
        ci_runs: main_ci_runs(),
        ..Layout::default()
    }
}

/// The CI steps of a slow target: one test step and one clippy step on each OS, with the
/// conditions rust-engine.yml uses for them.
fn slow_ci_runs(stem: &str) -> Vec<CiRun> {
    SLOW_JOBS
        .iter()
        .copied()
        .flat_map(|job| {
            [
                CiRun::new(job, "Slow engine targets", CiTool::Test, &[stem])
                    .with_condition("always() && !cancelled()"),
                CiRun::new(job, "Clippy (slow targets)", CiTool::Clippy, &[stem])
                    .with_condition("success() || failure()"),
            ]
        })
        .collect()
}

/// `consistent()` plus the slow group `suite_slow` (tests/suites/slow.rs, `test = false`) with one
/// module `slow_a`; CI runs the group in its own steps on both systems.
fn with_slow_group() -> Layout {
    let mut layout = consistent();
    layout.top_level.insert("slow_a".to_owned());
    layout.cargo_paths.insert("tests/suites/slow.rs".to_owned());
    layout.slow_paths.insert("tests/suites/slow.rs".to_owned());
    layout
        .group_members
        .insert("tests/suites/slow.rs".to_owned(), set(&["slow_a"]));
    layout.slow_listed.insert("slow_a".to_owned());
    layout.ci_runs.extend(slow_ci_runs("suite_slow"));
    layout
}

/// `consistent()` plus one slow target `slow_one`, registered in its own CI steps.
fn with_slow_target() -> Layout {
    let mut layout = consistent();
    layout.top_level.insert("slow_one".to_owned());
    layout.cargo_paths.insert("tests/slow_one.rs".to_owned());
    layout.slow_paths.insert("tests/slow_one.rs".to_owned());
    layout.slow_listed.insert("slow_one".to_owned());
    layout.ci_runs.extend(slow_ci_runs("slow_one"));
    layout
}

#[test]
fn guard_accepts_consistent_layout() {
    assert_eq!(check(&consistent()), Ok(()));
}

#[test]
fn guard_accepts_slow_target_run_by_ci_on_both_systems() {
    assert_eq!(check(&with_slow_target()), Ok(()));
}

#[test]
fn parse_ci_runs_reads_job_and_step_of_each_line() {
    let yml = "on:\n  push:\njobs:\n  linux:\n    steps:\n      - name: Slow engine targets\n        if: always() && !cancelled()\n        run: cargo test --locked --test a --test b\n  windows:\n    steps:\n      - name: Clippy\n        run: cargo clippy --locked --test a\n";
    assert_eq!(
        parse_ci_runs(yml),
        vec![
            CiRun::new("linux", "Slow engine targets", CiTool::Test, &["a", "b"])
                .with_condition("always() && !cancelled()"),
            CiRun::new("windows", "Clippy", CiTool::Clippy, &["a"]),
        ]
    );
}

#[test]
fn parse_ci_runs_does_not_carry_a_condition_into_the_next_step() {
    let yml = "jobs:\n  linux:\n    steps:\n      - name: Slow engine targets\n        if: always() && !cancelled()\n        run: cargo test --test a\n      - name: All engine targets\n        run: cargo test --test b\n";
    let runs = parse_ci_runs(yml);
    assert_eq!(runs.len(), 2);
    assert_eq!(runs[0].condition, "always() && !cancelled()");
    assert_eq!(runs[1].condition, "");
}

#[test]
fn guard_rejects_unregistered_new_file() {
    let mut layout = consistent();
    layout.top_level.insert("nowy".to_owned());
    let err = check(&layout).expect_err("plik bez rejestracji musi czerwienić");
    assert!(err.contains("tests/nowy.rs nie ma rejestracji"), "{err}");
    assert!(err.contains("tests/suites/generate.py"), "{err}");
}

#[test]
fn guard_rejects_stale_standalone_registration() {
    let mut layout = consistent();
    layout.cargo_paths.insert("tests/usuniety.rs".to_owned());
    let err = check(&layout).expect_err("wpis do nieistniejącego pliku musi czerwienić");
    assert!(err.contains("brakujący tests/usuniety.rs"), "{err}");
}

#[test]
fn guard_rejects_stale_group_member() {
    let mut layout = consistent();
    layout
        .group_members
        .get_mut("tests/suites/g01.rs")
        .expect("grupa g01")
        .insert("zniknal".to_owned());
    let err = check(&layout).expect_err("moduł grupy bez pliku musi czerwienić");
    assert!(err.contains("brakujący tests/zniknal.rs"), "{err}");
}

#[test]
fn guard_rejects_group_without_cargo_target() {
    let mut layout = consistent();
    layout.cargo_paths.remove("tests/suites/g01.rs");
    let err = check(&layout).expect_err("grupa bez celu [[test]] musi czerwienić");
    assert!(err.contains("tests/suites/g01.rs nie ma celu"), "{err}");
}

#[test]
fn guard_rejects_double_registration() {
    let mut layout = consistent();
    layout
        .group_members
        .get_mut("tests/suites/g01.rs")
        .expect("grupa g01")
        .insert("solo".to_owned());
    let err = check(&layout).expect_err("podwójna rejestracja musi czerwienić");
    assert!(
        err.contains("tests/solo.rs zarejestrowany dwa razy"),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_target_without_any_ci_step() {
    let mut layout = with_slow_target();
    layout.ci_runs.clear();
    let err = check(&layout).expect_err("a slow target without a CI step must fail");
    assert!(
        err.contains("slow target slow_one: needs `cargo test --test slow_one`"),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_target_without_clippy_step() {
    let mut layout = with_slow_target();
    layout
        .ci_runs
        .retain(|r| !(r.tool == CiTool::Clippy && r.job == "windows-slow"));
    let err = check(&layout).expect_err("a slow target without clippy on both systems must fail");
    assert!(err.contains("cargo clippy --test slow_one"), "{err}");
    assert!(err.contains("on windows-slow (found 0)"), "{err}");
}

#[test]
fn guard_rejects_slow_target_missing_on_one_os() {
    let mut layout = with_slow_target();
    layout
        .ci_runs
        .retain(|r| !(r.tool == CiTool::Test && r.job == "windows-slow"));
    let err = check(&layout).expect_err("a slow target run on one OS only must fail");
    assert!(
        err.contains("slow target slow_one: needs `cargo test --test slow_one` in its own CI step on windows-slow (found 0)"),
        "{err}"
    );
    assert!(!err.contains("on linux-slow"), "{err}");
}

#[test]
fn guard_rejects_slow_target_duplicated_within_one_os() {
    let mut layout = with_slow_target();
    layout.ci_runs.push(
        CiRun::new(
            "linux-slow",
            "Slow engine targets",
            CiTool::Test,
            &["slow_one"],
        )
        .with_condition("always() && !cancelled()"),
    );
    let err = check(&layout).expect_err("a slow target run twice on one OS must fail");
    assert!(
        err.contains("slow target slow_one: needs `cargo test --test slow_one` in its own CI step on linux-slow (found 2)"),
        "{err}"
    );
}

#[test]
fn guard_rejects_main_target_in_slow_step() {
    let mut layout = with_slow_target();
    layout.ci_runs.push(
        CiRun::new(
            "linux-slow",
            "Slow engine targets",
            CiTool::Test,
            &["parity_suite"],
        )
        .with_condition("always() && !cancelled()"),
    );
    let err = check(&layout).expect_err("a main target in the slow step must fail");
    assert!(
        err.contains("runs parity_suite, which is not a slow target"),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_target_in_main_step() {
    let mut layout = with_slow_target();
    layout.ci_runs.push(CiRun::new(
        "linux",
        "All engine targets",
        CiTool::Test,
        &["slow_one"],
    ));
    let err = check(&layout).expect_err("a slow target in a main step must fail");
    assert!(
        err.contains("slow target slow_one in main step 'All engine targets' (job linux)"),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_target_also_in_main_group() {
    let mut layout = with_slow_target();
    layout
        .group_members
        .get_mut("tests/suites/g01.rs")
        .expect("grupa g01")
        .insert("slow_one".to_owned());
    let err = check(&layout).expect_err("a slow target also in a main group must fail");
    assert!(
        err.contains("tests/slow_one.rs belongs to both the main and the slow CI step"),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_target_missing_from_slow_list() {
    let mut layout = with_slow_target();
    layout.slow_listed.remove("slow_one");
    let err = check(&layout).expect_err("test = false without a SLOW_TESTS entry must fail");
    assert!(err.contains("differs from test = false targets"), "{err}");
}

/// Sets the `if:` condition of every run in the step `step` (on both OSes).
fn set_condition(layout: &mut Layout, step: &str, condition: &str) {
    for run in layout.ci_runs.iter_mut().filter(|r| r.step == step) {
        run.condition = condition.to_owned();
    }
}

#[test]
fn guard_rejects_slow_step_that_is_skipped_after_a_failed_build() {
    // Mutation of rust-engine.yml: the accepted condition of the slow step -> `if: success()`.
    let mut layout = with_slow_target();
    set_condition(&mut layout, "Slow engine targets", "success()");
    let err = check(&layout).expect_err("a slow step with `if: success()` must fail");
    assert!(
        err.contains(
            "slow step 'Slow engine targets' (job linux-slow) must run unless cancelled: `if: (success() || failure()) && steps.rust.outcome == 'success'` (found: 'success()')"
        ),
        "{err}"
    );
    assert!(err.contains("(job windows-slow)"), "{err}");
    assert!(err.contains("rust-engine.yml"), "{err}");
}

#[test]
fn guard_accepts_slow_step_gated_on_the_rust_install_only_with_status_check() {
    let mut layout = with_slow_target();
    set_condition(
        &mut layout,
        "Slow engine targets",
        "(success() || failure()) && steps.rust.outcome == 'success'",
    );
    assert_eq!(check(&layout), Ok(()));
    // Without a status check function GitHub implies `success()`, so a failed build skips the step.
    set_condition(
        &mut layout,
        "Slow engine targets",
        "steps.rust.outcome == 'success'",
    );
    let err = check(&layout).expect_err("the outcome check alone must fail");
    assert!(
        err.contains("(found: 'steps.rust.outcome == 'success'')"),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_step_without_any_condition() {
    // Mutation: the `if:` line is removed, so GitHub applies the default `success()`.
    let mut layout = with_slow_target();
    set_condition(&mut layout, "Slow engine targets", "");
    let err = check(&layout).expect_err("a slow step without an `if:` must fail");
    assert!(err.contains("(found: '')"), "{err}");
}

#[test]
fn guard_rejects_clippy_slow_step_with_plain_success() {
    // The guard covers every step with "slow" in its name, not only the test step.
    let mut layout = with_slow_target();
    set_condition(&mut layout, "Clippy (slow targets)", "success()");
    let err = check(&layout).expect_err("a slow clippy step with `if: success()` must fail");
    assert!(
        err.contains(
            "slow step 'Clippy (slow targets)' (job linux-slow) must run unless cancelled"
        ),
        "{err}"
    );
}

#[test]
fn guard_ci_problem_points_to_workflow_not_generator() {
    let mut layout = with_slow_target();
    layout.ci_runs.clear();
    let err = check(&layout).expect_err("a slow target without CI steps must fail");
    assert!(err.contains("rust-engine.yml"), "{err}");
    assert!(!err.contains("python3 tests/suites/generate.py"), "{err}");
}

#[test]
fn guard_registration_problem_points_to_generator_not_workflow() {
    let mut layout = consistent();
    layout.top_level.insert("nowy".to_owned());
    let err = check(&layout).expect_err("an unregistered file must fail");
    assert!(err.contains("python3 tests/suites/generate.py"), "{err}");
    assert!(!err.contains("rust-engine.yml"), "{err}");
}

#[test]
fn guard_accepts_slow_group_run_by_ci_on_both_systems() {
    assert_eq!(check(&with_slow_group()), Ok(()));
}

#[test]
fn guard_rejects_slow_group_without_ci_step() {
    let mut layout = with_slow_group();
    layout.ci_runs.clear();
    let err = check(&layout).expect_err("the slow group without a CI step must fail");
    assert!(
        err.contains("slow target suite_slow: needs `cargo test --test suite_slow` in its own CI step on linux-slow (found 0)"),
        "{err}"
    );
    assert!(err.contains("rust-engine.yml"), "{err}");
}

#[test]
fn guard_rejects_slow_group_in_main_step() {
    let mut layout = with_slow_group();
    layout.ci_runs.push(CiRun::new(
        "linux",
        "All engine targets",
        CiTool::Test,
        &["suite_slow"],
    ));
    let err = check(&layout).expect_err("the slow group in a main step must fail");
    assert!(
        err.contains("slow target suite_slow in main step 'All engine targets' (job linux)"),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_module_run_by_its_own_name() {
    // Mutation of rust-engine.yml: `--test slow_a` added to the slow step next to `--test suite_slow`
    // (a module of the group is not a Cargo target, and running it twice would repeat its tests).
    let mut layout = with_slow_group();
    layout.ci_runs.push(
        CiRun::new(
            "linux-slow",
            "Slow engine targets",
            CiTool::Test,
            &["slow_a"],
        )
        .with_condition("always() && !cancelled()"),
    );
    let err = check(&layout).expect_err("a slow module named as a target must fail");
    assert!(
        err.contains(
            "slow step 'Slow engine targets' (job linux-slow) runs slow_a, which is not a slow target"
        ),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_module_also_in_main_group() {
    let mut layout = with_slow_group();
    layout
        .group_members
        .get_mut("tests/suites/g01.rs")
        .expect("grupa g01")
        .insert("slow_a".to_owned());
    let err = check(&layout).expect_err("a slow module also in a main group must fail");
    assert!(
        err.contains("tests/slow_a.rs belongs to both the main and the slow CI step"),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_module_missing_from_slow_list() {
    let mut layout = with_slow_group();
    layout.slow_listed.remove("slow_a");
    let err = check(&layout).expect_err("a slow module without a SLOW_TESTS entry must fail");
    assert!(err.contains("differs from test = false targets"), "{err}");
}

#[test]
fn parse_ci_runs_marks_lines_with_all_targets() {
    let yml = "jobs:\n  linux:\n    steps:\n      - name: All engine targets\n        run: cargo test --locked --all-targets --no-fail-fast\n      - name: Public parity\n        run: cargo test --locked --test parity_suite\n";
    let runs = parse_ci_runs(yml);
    assert_eq!(runs.len(), 2);
    assert!(runs[0].all_targets);
    assert!(!runs[1].all_targets);
}

#[test]
fn guard_rejects_main_step_without_all_targets() {
    // Mutation: `cargo test --all-targets` -> `cargo test --lib` in the main step on Linux.
    let mut layout = consistent();
    for run in layout.ci_runs.iter_mut().filter(|r| r.job == "linux") {
        run.all_targets = false;
    }
    let err = check(&layout).expect_err("a main step without --all-targets must fail");
    assert!(
        err.contains(
            "job linux: needs exactly one `cargo test --all-targets` in a main step (found 0)"
        ),
        "{err}"
    );
    assert!(!err.contains("job windows"), "{err}");
    assert!(err.contains("rust-engine.yml"), "{err}");
}

#[test]
fn guard_rejects_two_all_targets_lines_in_main_steps() {
    let mut layout = consistent();
    layout.ci_runs.push(
        CiRun::new("windows", "All engine targets (again)", CiTool::Test, &[]).with_all_targets(),
    );
    let err = check(&layout).expect_err("two --all-targets lines in main steps must fail");
    assert!(
        err.contains(
            "job windows: needs exactly one `cargo test --all-targets` in a main step (found 2)"
        ),
        "{err}"
    );
}

#[test]
fn guard_rejects_all_targets_in_slow_step() {
    let mut layout = with_slow_target();
    layout.ci_runs.push(
        CiRun::new("linux-slow", "Slow engine targets", CiTool::Test, &[])
            .with_condition("always() && !cancelled()")
            .with_all_targets(),
    );
    let err = check(&layout).expect_err("--all-targets in the slow step must fail");
    assert!(
        err.contains("slow step 'Slow engine targets' (job linux-slow) runs `--all-targets`"),
        "{err}"
    );
}

#[test]
fn guard_rejects_real_main_step_narrowed_to_lib() {
    // Mutation of the real rust-engine.yml, applied in memory (the file is not changed): the
    // main step `cargo test --locked --all-targets` becomes `--lib` on both OSes.
    let root = Path::new(env!("CARGO_MANIFEST_DIR"));
    let mut layout = read_layout(root);
    let workflow = fs::read_to_string(root.join("../../.github/workflows/rust-engine.yml"))
        .expect("rust-engine.yml czytelny");
    let mutant = workflow.replace(
        "cargo test --locked --all-targets --no-fail-fast",
        "cargo test --locked --lib --no-fail-fast",
    );
    assert_ne!(mutant, workflow, "the mutation must change the file");
    layout.ci_runs = parse_ci_runs(&mutant);
    let err = check(&layout).expect_err("a main step narrowed to --lib must fail");
    assert!(
        err.contains("job linux: needs exactly one `cargo test --all-targets`"),
        "{err}"
    );
    assert!(
        err.contains("job windows: needs exactly one `cargo test --all-targets`"),
        "{err}"
    );
}

#[test]
fn guard_rejects_file_in_two_groups() {
    // Hand edit: `a` (member of g01 in consistent()) is listed in g02 as well (the generator writes one group per file).
    let mut layout = consistent();
    layout.cargo_paths.insert("tests/suites/g02.rs".to_owned());
    layout
        .group_members
        .insert("tests/suites/g02.rs".to_owned(), set(&["a"]));
    let err = check(&layout).expect_err("a file in two groups must fail");
    assert!(
        err.contains("tests/a.rs zarejestrowany dwa razy (w 2 grupach)"),
        "{err}"
    );
}

#[test]
fn guard_rejects_slow_step_copy_in_main_jobs() {
    // Duplicate of the slow steps in the main jobs (the state of 0cef9e834f): same step names and
    // targets as in the slow jobs, on both OSes.
    let mut layout = with_slow_target();
    for os in SLOW_OSES {
        layout.ci_runs.push(
            CiRun::new(os, "Slow engine targets", CiTool::Test, &["slow_one"])
                .with_condition(RUN_UNLESS_CANCELLED[2]),
        );
        layout.ci_runs.push(
            CiRun::new(os, "Clippy (slow targets)", CiTool::Clippy, &["slow_one"])
                .with_condition("success() || failure()"),
        );
    }
    let err = check(&layout).expect_err("a slow step in a main job must fail");
    for os in SLOW_OSES {
        assert!(
            err.contains(&format!("slow step 'Slow engine targets' in main job {os}")),
            "{err}"
        );
    }
}

#[test]
fn real_tree_is_fully_registered() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR"));
    let layout = read_layout(root);
    assert!(
        !layout.group_members.is_empty(),
        "brak grup tests/suites/*.rs"
    );
    if let Err(err) = check(&layout) {
        panic!("rejestracja testów niekompletna:\n{err}");
    }
}

#[test]
fn real_tree_runs_slow_steps_only_in_slow_jobs() {
    // Real rust-engine.yml: every slow step (name contains "slow") is in a SLOW_JOBS job.
    let root = Path::new(env!("CARGO_MANIFEST_DIR"));
    let layout = read_layout(root);
    let outside: Vec<&CiRun> = layout
        .ci_runs
        .iter()
        .filter(|r| {
            r.step.to_lowercase().contains(SLOW_STEP_MARK) && !SLOW_JOBS.contains(&r.job.as_str())
        })
        .collect();
    assert!(outside.is_empty(), "slow steps in main jobs: {outside:?}");
}
