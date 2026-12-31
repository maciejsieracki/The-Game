#!/usr/bin/env python3
"""Tests of generate.py: crate-root detection, group assignment and slow targets.

Run from rust-port/engine: python3 -m unittest discover -s tests/suites -p 'test_*.py'
"""

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
import generate  # noqa: E402


class CrateRootDetection(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.root = Path(self.dir.name).resolve()
        (self.root / "tests" / "common").mkdir(parents=True)
        self.saved = generate.TESTS
        generate.TESTS = self.root / "tests"

    def tearDown(self):
        generate.TESTS = self.saved
        self.dir.cleanup()

    def write(self, rel, text):
        (self.root / rel).write_text(text, encoding="utf-8")

    def source(self, stem="a"):
        found = generate.crate_root_source(stem)
        return None if found is None else found.relative_to(self.root).as_posix()

    def test_direct_use(self):
        self.write("tests/a.rs", "use crate::data::X;\n")
        self.assertEqual(self.source(), "tests/a.rs")

    def test_path_module_with_attribute_between(self):
        self.write("tests/a.rs", '#[path = "common/r.rs"]\n#[allow(dead_code)]\nmod r;\n')
        self.write("tests/common/r.rs", "use crate::bridge::Y;\n")
        self.assertEqual(self.source(), "tests/common/r.rs")

    def test_plain_module_two_levels(self):
        self.write("tests/a.rs", "mod common;\n")
        self.write("tests/common/mod.rs", "pub mod deep;\n")
        self.write("tests/common/deep.rs", "fn f() { crate::g(); }\n")
        self.assertEqual(self.source(), "tests/common/deep.rs")

    def test_text_comments_and_macro_crate_do_not_count(self):
        self.write("tests/a.rs", (
            "// use crate::x\n/* crate::y */\npub(crate) fn f<'a>(s: &'a str) -> char { '\"' }\n"
            'const S: &str = "crate::z";\nconst R: &str = r#"a " crate::q"#;\n'
            "macro_rules! m { () => { $crate::h() }; }\n"))
        self.assertIsNone(self.source())

    def test_code_after_a_string_with_a_comment_marker_counts(self):
        self.write("tests/a.rs", 'const U: &str = "http://x"; use crate::k;\n')
        self.assertEqual(self.source(), "tests/a.rs")

    def test_commented_module_is_not_followed(self):
        self.write("tests/a.rs", '// #[path = "common/r.rs"] mod r;\nfn f() {}\n')
        self.write("tests/common/r.rs", "use crate::bridge::Y;\n")
        self.assertIsNone(self.source())


class GroupAssignment(unittest.TestCase):
    STEMS = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta"]

    def test_group_depends_only_on_the_file_name(self):
        before = generate.group_stems(self.STEMS, {})
        after = generate.group_stems(self.STEMS + ["nowy_test"], {})
        where_before = {s: g for g, m in before.items() for s in m}
        where_after = {s: g for g, m in after.items() for s in m}
        self.assertEqual(where_after["nowy_test"], f"g{generate.group_of('nowy_test') + 1:02d}")
        for stem in self.STEMS:
            self.assertEqual(where_before[stem], where_after[stem], stem)

    def test_every_file_lands_in_exactly_one_group(self):
        groups = generate.group_stems(self.STEMS, {"beta": "standalone"})
        placed = [s for members in groups.values() for s in members]
        self.assertEqual(sorted(placed), sorted(s for s in self.STEMS if s != "beta"))
        self.assertEqual(len(groups), generate.GROUP_COUNT)


class SlowTargets(unittest.TestCase):
    def test_slow_files_are_in_suite_slow_or_standalone_with_test_false(self):
        stems = generate.top_level_stems()
        standalone = generate.standalone_reasons(stems)
        slow = generate.slow_stems(standalone)
        block = generate.render_cargo_block(generate.group_stems(stems, standalone), standalone, slow)
        self.assertIn(
            f'name = "suite_{generate.SLOW_GROUP}"\npath = "tests/suites/{generate.SLOW_GROUP}.rs"\ntest = false\n',
            block)
        for name in generate.SLOW_TESTS:
            if name in standalone:
                # Standalone slow target: only when detected or listed as an exception, with test = false.
                self.assertIn(f'name = "{name}"\npath = "tests/{name}.rs"\ntest = false\n', block)
                self.assertNotIn(name, slow)
            else:
                self.assertIn(name, slow)
                self.assertNotIn(f'name = "{name}"', block)

    def test_slow_group_holds_every_slow_file_without_crate_root(self):
        stems = generate.top_level_stems()
        standalone = generate.standalone_reasons(stems)
        slow = generate.slow_stems(standalone)
        self.assertEqual(sorted(set(slow) | (set(standalone) & set(generate.SLOW_TESTS))), sorted(generate.SLOW_TESTS))
        self.assertEqual(set(slow) & set(standalone), set())
        for stem in slow:
            self.assertIsNone(generate.crate_root_source(stem), stem)

    def test_slow_tests_keys_are_in_alphabetical_order(self):
        # Merge rule (README, "Wolne testy"): the order keeps two added slow files apart in git.
        keys = list(generate.SLOW_TESTS)
        self.assertEqual(keys, sorted(keys))

    def test_slow_group_renders_path_modules_of_each_slow_file(self):
        text = generate.render_group(generate.SLOW_GROUP, ["alpha", "beta"])
        self.assertIn('#[path = "../alpha.rs"]\nmod alpha;', text)
        self.assertIn('#[path = "../beta.rs"]\nmod beta;', text)
        self.assertIn("suite_slow", text)

    def test_slow_threshold_is_enforced(self):
        saved = dict(generate.SLOW_TESTS)
        try:
            generate.SLOW_TESTS.clear()
            generate.SLOW_TESTS["p6_d4_relief_seeds"] = (generate.SLOW_THRESHOLD_S - 1, "too fast")
            with self.assertRaises(SystemExit):
                generate.standalone_reasons(generate.top_level_stems())
        finally:
            generate.SLOW_TESTS.clear()
            generate.SLOW_TESTS.update(saved)


class RealTree(unittest.TestCase):
    def test_detected_files_are_not_in_groups(self):
        stems = generate.top_level_stems()
        standalone = generate.standalone_reasons(stems)
        slow = generate.slow_stems(standalone)
        grouped = {s for g in generate.group_stems(stems, {**standalone, **{s: "slow" for s in slow}}).values() for s in g}
        for stem in ("r3d_sejw_stan_3d", "save_load", "ai_turn"):
            self.assertIn("crate::", standalone[stem])
            self.assertNotIn(stem, grouped)
        self.assertEqual(grouped | set(slow) | set(standalone), set(stems))
        self.assertFalse(grouped & set(generate.SLOW_TESTS))
        self.assertFalse(set(slow) & set(standalone))


if __name__ == "__main__":
    unittest.main()
