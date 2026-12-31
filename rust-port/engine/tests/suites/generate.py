#!/usr/bin/env python3
"""Generator of the engine test groups (D5 TESTY-ENGINE-BINARKI; D5 TESTY-GRUPY-STABILNE).

Files tests/*.rs STAY in place, with unchanged content. Files that do not depend on
process state and do not use paths relative to the crate root are included as modules
(`#[path]`) in several groups tests/suites/gNN.rs, i.e. several binaries instead of
hundreds. Unsafe files stay standalone targets: detected ones (`crate::`, also in files
loaded through `mod`) or those listed in MANUAL_STANDALONE.
Slow files (SLOW_TESTS) are all modules of ONE slow binary `suite_slow`
(tests/suites/slow.rs, `test = false`): the main CI step (`cargo test --all-targets`)
neither builds nor runs it, and a separate step in rust-engine.yml always runs it
(with the exceptions below). A slow file that cannot be a module (detected `crate::`)
stays a standalone target with `test = false` and gets its own step lines in
rust-engine.yml; that is the only exception (p6_d4_relief_seeds, `crate::` in canon.rs).

The group of a main file depends only on its name (sha256 hash with a salt, modulo
GROUP_COUNT). Adding, removing or renaming a file therefore changes at most one group
(two for a rename), and README and Cargo.toml only when the list of standalone
targets changes. A new slow file changes SLOW_TESTS (a manual, measured entry) and
tests/suites/slow.rs only.

Usage (from rust-port/engine):
    python3 tests/suites/generate.py          # write: groups, README, block in Cargo.toml
    python3 tests/suites/generate.py --check  # no write; exit code 1 when files are stale

The guard tests/suite_guard.rs fails when a file has no registration or belongs to
two CI steps at once.
"""

import hashlib
import re
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[2]
TESTS = ENGINE / "tests"
SUITES = TESTS / "suites"
CARGO = ENGINE / "Cargo.toml"

BEGIN = "# BEGIN GENERATED TEST TARGETS (tests/suites/generate.py; nie edytować ręcznie)"
END = "# END GENERATED TEST TARGETS"

GROUP_COUNT = 12

# Salt of the group hash, chosen by measuring the largest/smallest group ratio over several
# candidate salts (criterion G6 of the topic; measurements in 10-operator-r1.md, sections G1/G6).
# The measurement is a one-off choice; the group sizes are not kept in this file or in the README.
GROUP_SALT = "d5-grupy-stabilne-2"

# stem -> powód pozostawienia samodzielnego targetu. Tylko przypadki, których generator nie wykrywa sam:
# stan procesu, wywołanie po nazwie (`--test <stem>`). Pliki z `crate::` wykrywa crate_root_reasons().
MANUAL_STANDALONE = {
    "parity_suite": "CI uruchamia `cargo test --test parity_suite`; nazwa targetu bez zmian",
    "suite_guard": "strażnik rejestracji (K6); nie może być modułem grupy, która sprawdza",
    "p6_m07a_grow": "ustawia env CIV_RIVER_PROFILE i czyta/zeruje globalny profil rzek (stan procesu)",
    "p6_repin_wojna_d_nav": "ustawia globalne nadpisanie war_all_in_capital (stan procesu)",
    "p4_417a_manual_body_vectors": "zależy od liczby wątków (available_parallelism, thread::scope)",
    "bridge_contract": "CI i tests/bridge_contract.cjs uruchamiają `cargo test --test bridge_contract` (D5-38); nazwa targetu bez zmian",
    "p6_combat_harness": "wywoływany przez skrypt mutacji (`cargo test --test p6_combat_harness`); nazwa targetu zachowana",
    "p6_combat_nan_inf": "wywoływany przez skrypt mutacji (`cargo test --test p6_combat_nan_inf`); nazwa targetu zachowana",
    "p6_m07b2_coast": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b2_coast`); nazwa targetu zachowana",
    "p6_m07b2_edges": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b2_edges`); nazwa targetu zachowana",
    "p6_m07b2_q2r4": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b2_q2r4`); nazwa targetu zachowana",
    "p6_m07b_turn": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b_turn`); nazwa targetu zachowana",
    "p6_m07b3_q3": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b3_q3`, mutate_m07b3_q3.py); nazwa targetu zachowana",
    "p6_m07b4_q4": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b4_q4`, mutate_m07b4_q4.py); nazwa targetu zachowana",
}

# Slow files: stem -> (solo run time in seconds, reason). Measured locally on 2026-12-24 with
# `--test-threads=1` on a shared 4-core machine: the sum of the case times of each file (see the
# README). Each one is a module of the slow binary `suite_slow` (tests/suites/slow.rs, `test = false`),
# unless it is detected as needing its own crate root (`crate::`): then it stays a standalone
# target with `test = false`. `cargo test --all-targets` skips both, and a separate CI step runs
# them. Tests are not changed (no #[ignore]).
# Measured 2026-12-24 (1 thread, solo sum of cases per file): 11 files >= 60 s, the next one 54.4 s.
# Keys are in ALPHABETICAL order (keep it so when adding). Two branches that add slow files conflict
# in this block only when the new names are neighbours in that order. Resolve such a conflict by hand:
# keep BOTH lines, sorted, then run `python3 tests/suites/generate.py`. Dropping a line in a resolution
# is silent: that file then becomes a main-group module (the guard still passes), so check the list.
SLOW_GROUP = "slow"  # tests/suites/slow.rs -> binary suite_slow (test = false)
SLOW_THRESHOLD_S = 60
SLOW_TESTS = {
    "p4_1i6_dlugi": (211.2, "suma przypadkow solo, pomiar lokalny"),
    "p4_407_fq_speed_bridge": (110.5, "suma przypadkow solo, pomiar lokalny"),
    "p6_d4_golden_maps_168x120": (176.3, "suma przypadkow solo, pomiar lokalny"),
    # Source: 10-operator-r1.md (R1 local measurement, 2026-12-24): sum of the 24 cases, 1 thread,
    # 230,0 s; the wall time of the whole binary with 4 threads was 101 s. The 279 s in the dispatch
    # of round 3 was not reproduced locally (Evaluator r1 and Operator r1 both failed to reproduce it).
    "p6_d4_relief_seeds": (230.0, "24 przypadki, suma solo, pomiar lokalny; wczesniej w glownym kroku"),
    "p6_d4_start_city_names": (119.7, "suma przypadkow solo, pomiar lokalny"),
    "p6_k5loop_wiring_a_pin": (147.6, "suma przypadkow solo, pomiar lokalny"),
    "p6_sesja_ai_b": (124.6, "suma przypadkow solo, pomiar lokalny"),
    "p6_sesja_ai_c_players": (78.0, "suma przypadkow solo, pomiar lokalny"),
    "p6_ustaw_adv_a": (125.8, "suma przypadkow solo, pomiar lokalny"),
    "p6_ustaw_trudnosc_a": (83.2, "suma przypadkow solo, pomiar lokalny"),
    "r3d_bitwa_dto_kontrakt": (65.8, "suma przypadkow solo, pomiar lokalny"),
}


# Raw strings, strings, char literals, comments: removed before scanning, so text never counts as code.
NOISE = re.compile(
    r'b?r(#*)".*?"\1|b?"(?:\\.|[^"\\])*"|\'(?:\\.[^\']*|[^\'\\])\'|//[^\n]*|/\*.*?\*/', re.S)
CRATE_PATH = re.compile(r"(?<![\w$])crate\s*::")
PATH_MOD = re.compile(r'#\[path\s*=\s*"([^"]+)"\]\s*(?:#\[[^\]]*\]\s*)*(?:pub(?:\([^)]*\))?\s+)?mod\s+\w+\s*;')
PLAIN_MOD = re.compile(r"^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+(\w+)\s*;", re.M)
LINE_COMMENT = re.compile(r"^\s*//[^\n]*", re.M)


def child_modules(path, text):
    """Files loaded by `mod x;` in `path`: with `#[path]`, or by the default lookup."""
    text = LINE_COMMENT.sub("", text)
    found = []
    for rel in PATH_MOD.findall(text):
        found.append((path.parent / rel).resolve())
    for name in PLAIN_MOD.findall(PATH_MOD.sub("", text)):
        for base in (path.parent, path.parent / path.stem):
            for cand in (base / f"{name}.rs", base / name / "mod.rs"):
                if cand.is_file():
                    found.append(cand.resolve())
    return found


def crate_root_source(stem):
    """First file reachable from tests/<stem>.rs through `mod` which uses `crate::`, or None.

    Inside a group `crate` is the group, not the test file, so such a path stops resolving (E0432).
    """
    todo, seen = [(TESTS / f"{stem}.rs").resolve()], set()
    while todo:
        path = todo.pop(0)
        if path in seen or not path.is_file():
            continue
        seen.add(path)
        text = path.read_text(encoding="utf-8")
        if CRATE_PATH.search(NOISE.sub(" ", text)):
            return path
        todo.extend(child_modules(path, text))
    return None


def standalone_reasons(stems):
    """stem -> reason: the manual list, detected files which need their own crate root, and slow
    files which need one (`test = false` standalone). Other slow files are in suite_slow, see slow_stems()."""
    for stem, (secs, _) in SLOW_TESTS.items():
        if secs < SLOW_THRESHOLD_S:
            raise SystemExit(f"SLOW_TESTS: {stem} takes {secs} s, below the entry threshold of {SLOW_THRESHOLD_S} s")
    missing = sorted((set(MANUAL_STANDALONE) | set(SLOW_TESTS)) - set(stems))
    if missing:
        raise SystemExit(f"MANUAL_STANDALONE/SLOW_TESTS: no tests/*.rs file for: {', '.join(missing)}")
    reasons = {}
    for stem in stems:
        source = crate_root_source(stem)
        if source is not None:
            reasons[stem] = f"wykryte: `crate::` w {source.relative_to(ENGINE).as_posix()} wymaga korzenia crate'a tego pliku"
    slow = {
        s: f"wolny, {secs} s solo; `test = false`, osobny krok CI (wyjątek od suite_slow): {reasons[s]}"
        for s, (secs, _) in SLOW_TESTS.items() if s in reasons
    }
    return {**reasons, **MANUAL_STANDALONE, **slow}


def slow_stems(standalone):
    """Slow files that are modules of suite_slow: SLOW_TESTS minus the standalone slow targets."""
    return sorted(s for s in SLOW_TESTS if s not in standalone)


def top_level_stems():
    return sorted(p.stem for p in TESTS.glob("*.rs"))


def group_of(stem):
    """Group index (0-based) of a file: a function of its name only, never of other files."""
    digest = hashlib.sha256(f"{GROUP_SALT}:{stem}".encode("utf-8")).digest()
    return int.from_bytes(digest[:4], "big") % GROUP_COUNT


def group_stems(stems, standalone):
    groups = {f"g{i + 1:02d}": [] for i in range(GROUP_COUNT)}
    for stem in stems:
        if stem not in standalone:
            groups[f"g{group_of(stem) + 1:02d}"].append(stem)
    return {g: sorted(members) for g, members in groups.items()}


def render_group(name, stems):
    lines = [
        "// Generated by tests/suites/generate.py. Do not edit by hand.",
        f"// Binary suite_{name}: every file below is a former target of its own, now a",
        "// module with the same name. To run one of them:",
        f"//   cargo test --locked --test suite_{name} <file_stem>::",
        "// Clippy: a file belongs to exactly one group (the generator assigns it) and may",
        "// hold a module named like the file; both lints are about this layout, not the tests.",
        "#![allow(clippy::duplicate_mod, clippy::module_inception)]",
        "",
    ]
    for s in stems:
        lines.append(f'#[path = "../{s}.rs"]')
        lines.append(f"mod {s};")
    return "\n".join(lines) + "\n"


def render_readme(groups, standalone):
    where = {s: g for g, members in groups.items() for s in members}
    combat_group = where.get("combat", "g01")
    out = [
        "# Grupy testów silnika (D5 TESTY-ENGINE-BINARKI)",
        "",
        "Plik `tests/<stem>.rs` jest albo samodzielnym targetem o nazwie `<stem>`,",
        "albo modułem grupy `suite_gNN`. Mapa: `python3 tests/suites/generate.py`.",
        "",
        "Przydział do grupy zależy tylko od nazwy pliku (skrót sha256 z solą `GROUP_SALT`",
        "modulo liczba grup). Gdzie leży plik:",
        "",
        "    grep -l '\"../<stem>.rs\"' tests/suites/g*.rs",
        "",
        "README nie wypisuje listy plików: zmieniałaby się przy każdym dodaniu testu.",
        "",
        "Jeden dawny plik testowy:",
        "",
        "    cargo test --locked --test suite_gNN <stem>::",
        "",
        f"Wyjątek `combat` (grupa `suite_{combat_group}`): filtr to podciąg nazwy testu, więc `combat::` łapie też testy",
        "`X_combat::` z tej samej binarki. Sprawdź `cargo test --locked --test suite_gNN combat:: -- --list`",
        "i w razie potrzeby dopisz `-- --skip <nazwa>::`.",
        "",
        "Cała grupa: `cargo test --locked --test suite_gNN`. Samodzielne targety: `cargo test --locked --test <stem>`.",
        "",
        "Stare nazwy: przed zgrupowaniem każdy plik był osobnym targetem `<stem>`. Logi w `dyspozycje/rust-port/**` są historyczne i nie były edytowane; wywołanie `--test <stem>` z nich odpowiada dziś `--test suite_gNN <stem>::` (grupa: grep z wyżej) albo samodzielnemu `--test <stem>` z tabeli poniżej.",
        "",
        "## Wolne testy (osobny krok CI)",
        "",
        "Wpisy `SLOW_TESTS` w generate.py. Wolne pliki bez `crate::` są modułami JEDNEGO targetu",
        f"`suite_{SLOW_GROUP}` (`tests/suites/{SLOW_GROUP}.rs`, `test = false`). Wyjątek: wolny plik z `crate::`",
        "zostaje samodzielnym targetem `test = false` (tabela „Samodzielne targety” poniżej).",
        "`cargo test --all-targets` (krok „All engine targets”) nie buduje ani nie uruchamia żadnego z nich.",
        "Krok „Slow engine targets” w rust-engine.yml (Linux i Windows) uruchamia `suite_slow` i wyjątki także po",
        "nieudanym wcześniejszym kroku (`if: (success() || failure()) && steps.rust.outcome == 'success'`); pomija go",
        "tylko anulowany job albo instalacja Rust, która nie przeszła. Krok „Clippy (slow targets)” lintuje te targety",
        "osobnym wywołaniem `--test`.",
        f"Dodanie wolnego pliku: wpis w SLOW_TESTS (zmierzony czas), plik w `tests/suites/{SLOW_GROUP}.rs`; Cargo.toml,",
        "kroki CI i mapa bramek bez zmian (wołają `--test suite_slow`), chyba że plik jest wyjątkiem z `crate::`.",
        "`SLOW_TESTS` jest w porządku alfabetycznym. Konflikt git w tym bloku (dwie gałęzie dodały wolne pliki w "
        "sąsiednich miejscach) rozwiązuje się RĘCZNIE: zostawić obie linie, posortowane, potem "
        "`python3 tests/suites/generate.py`. Linia usunięta przy rozwiązaniu po cichu przenosi plik do grupy "
        "głównej, a strażnik tego nie widzi, więc po scaleniu sprawdź listę.",
        "Strażnik suite_guard czerwieni, gdy wolny target nie ma dokładnie jednego kroku testów i jednego clippy "
        "na Linuksie i na Windows, gdy w kroku wolnym stoi nie-wolny target, gdy wolny stoi w kroku głównym, "
        "albo gdy wolny target należy też do grupy. Osobno sprawdza, że każdy OS ma dokładnie jedną linię "
        "`cargo test --all-targets` w kroku niewolnym (bez niej główne targety nie biegną w CI).",
        f"Próg wejścia: {SLOW_THRESHOLD_S} s solo (pomiar lokalny).",
        "",
        "## Koszt przebudowy",
        "",
        "Pomiary lokalne (operator R1, 10-operator-r1.md; ta sama współdzielona maszyna, czasy wall obciążone):",
        "",
        "- Build od zera (przed zmianą układu, commit 9ab6cf777): real 7m13s, user 22m30s.",
        "- Build przyrostowy po zmianie układu (deps już skompilowane): real 4m00s, user 11m47s. Nie jest porównywalny z buildem od zera.",
        "- Czas przebudowy po edycji jednego pliku testu nie był mierzony w R1.",
        "- Dodanie jednego pliku testu (probe na kopii, R1): przydział po kolejności alfabetycznej (przed zmianą) zmieniał 13 plików (12 × g*.rs + README) dla nazwy na początku lub w środku alfabetu i 2 dla nazwy na końcu. Przydział po skrócie nazwy (sha256 z solą GROUP_SALT): dodanie zmienia 1 plik g*.rs; zmiana nazwy 2 pliki g*.rs; README i Cargo.toml bez zmian (R1, sekcja G1).",
        "",
        "Pomiary CI (branch rust-port-wip/civ3-claude-20261220, stan przed zmianą tematu, krok „All engine targets”; w obu jobach silnika ten krok zakończony failure; cytowane w 10-operator-r1.md):",
        "",
        "- run 51536482487 (push 07:30): Linux 2135 s, Windows 2123 s; konkluzja jobów: cancelled.",
        "- run 51524394030 (push 06:12): Linux 1459 s, Windows 2760 s; konkluzja jobów: failure.",
        "",
        "Pomiar CI układu po zmianie: NIE WYKONANO (wymaga push; poza tą rundą).",
        "",
        "## Samodzielne targety",
        "",
        "| target | powód |",
        "| --- | --- |",
    ]
    for s, why in sorted(standalone.items()):
        out.append(f"| `{s}` | {why} |")
    return "\n".join(out) + "\n"


def render_cargo_block(groups, standalone, slow):
    out = [BEGIN, "# Testy: autotests wyłączone; każdy target jawnie. Lista generowana."]
    for s in sorted(standalone):
        if s in SLOW_TESTS:
            out.append("# slow target: test = false, so `cargo test --all-targets` skips it; own CI step")
        out += ["[[test]]", f'name = "{s}"', f'path = "tests/{s}.rs"']
        if s in SLOW_TESTS:
            out.append("test = false")
        out.append("")
    for g in groups:
        out += ["[[test]]", f'name = "suite_{g}"', f'path = "tests/suites/{g}.rs"', ""]
    if slow:
        out += [
            "# slow group: test = false, so `cargo test --all-targets` skips it; own CI step (suite_slow)",
            "[[test]]", f'name = "suite_{SLOW_GROUP}"', f'path = "tests/suites/{SLOW_GROUP}.rs"', "test = false", "",
        ]
    out.append(END)
    return "\n".join(out) + "\n"


def splice_cargo(text, block):
    if BEGIN in text:
        pre, rest = text.split(BEGIN, 1)
        _, post = rest.split(END, 1)
        return pre + block + post.lstrip("\n")
    return text.rstrip("\n") + "\n\n" + block


def build():
    stems = top_level_stems()
    standalone = standalone_reasons(stems)
    slow = slow_stems(standalone)
    # Slow modules are excluded from the main groups; main files keep their groups (hash of the name).
    groups = group_stems(stems, {**standalone, **{s: SLOW_GROUP for s in slow}})
    files = {}
    for g, gs in groups.items():
        files[SUITES / f"{g}.rs"] = render_group(g, gs)
    files[SUITES / f"{SLOW_GROUP}.rs"] = render_group(SLOW_GROUP, slow)
    files[SUITES / "README.md"] = render_readme(groups, standalone)
    cargo_text = CARGO.read_text(encoding="utf-8")
    files[CARGO] = splice_cargo(cargo_text, render_cargo_block(groups, standalone, slow))
    return files


def main():
    check = "--check" in sys.argv
    files = build()
    stale = []
    for path, text in files.items():
        cur = path.read_text(encoding="utf-8") if path.exists() else None
        if cur != text:
            stale.append(path)
            if not check:
                path.write_text(text, encoding="utf-8")
    if check:
        if stale:
            print("NIEAKTUALNE (uruchom: python3 tests/suites/generate.py):")
            for p in stale:
                print("  " + str(p.relative_to(ENGINE)))
            return 1
        print("OK: grupy i Cargo.toml zgodne z generatorem")
        return 0
    print(f"zapisano {len(stale)} plik(ów); grup: {GROUP_COUNT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
