#!/usr/bin/env python3
# Wraps the JSON answer of gen-lista-dyplomacji.rs (run directory of R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224)
# into src-tauri/frontend-v2/src/diploList.fixture.mjs.
#
# Usage (run with -I, the input is generated output but the rule for untrusted data applies):
#   the full chain (generator crate, Cargo.toml, Cargo.lock, cargo command, SHA-256 values) is in
#   manifest-fixture-kontakty.txt next to this script; it produces steps.json from the generator.
#   python3 -I opakuj-fixture-kontakty.py steps.json <worktree>/src-tauri/frontend-v2/src/diploList.fixture.mjs
#
# Every step line gets the i18n-allow marker: its names (civilizations, cities) are game data of the engine answer.
# The marker is written here, so a regeneration keeps the KOD-EN gate green without hand edits.
import json
import sys

HEADER = """// Answers of the real engine to `get_diplo_list` (R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224), written by
// `gen-lista-dyplomacji.rs` in the run directory of the topic: bridge, default new game, contacts, relations, treaties,
// cities and units added to its state. `cities` = `result.state.cities` of the same answer. Do not edit by hand.
export const DIPLO_STEPS = ["""

FOOTER = """
export const diploStep = (name) => {
  const found = DIPLO_STEPS.find((s) => s.name === name);
  if (!found) throw new Error(`no step "${name}"`);
  return structuredClone(found);
};

/** The `diploList` of a game in which the player knows nobody: for tests of the other panels. */
export const NOBODY_KNOWN = DIPLO_STEPS[0].diploList;
"""

MARKER = " // i18n-allow: game data names of an engine answer (civilizations, cities)"


def main() -> int:
    if len(sys.argv) != 3:
        print("usage: opakuj-fixture-kontakty.py <steps.json> <fixture.mjs>", file=sys.stderr)
        return 2
    with open(sys.argv[1], encoding="utf-8") as fh:
        steps = json.load(fh)
    lines = [HEADER]
    for step in steps:
        body = json.dumps(step, ensure_ascii=False, sort_keys=True, separators=(", ", ": "))
        lines.append("  " + body + "," + MARKER)
    lines.append("];")
    text = "\n".join(lines) + "\n" + FOOTER
    with open(sys.argv[2], "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
