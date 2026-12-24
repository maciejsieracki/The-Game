#!/usr/bin/env python3
"""Tests of generate.py: detection of files which need their own crate root.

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


class RealTree(unittest.TestCase):
    def test_detected_files_are_not_in_groups(self):
        stems = generate.top_level_stems()
        standalone = generate.standalone_reasons(stems)
        grouped = {s for g in generate.group_stems(stems, standalone).values() for s in g}
        for stem in ("r3d_sejw_stan_3d", "save_load", "ai_turn"):
            self.assertIn("crate::", standalone[stem])
            self.assertNotIn(stem, grouped)
        self.assertEqual(grouped | set(standalone), set(stems))


if __name__ == "__main__":
    unittest.main()
